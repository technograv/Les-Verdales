const axios = require('axios');
const cron = require('node-cron');
const pool = require('../config/database');

class SynchronizationService {
  constructor() {
    this.platforms = {
      airbnb: {
        baseUrl: 'https://api.airbnb.com/v2', // URL fictive - à adapter selon l'API réelle
        headers: {
          'Authorization': `Bearer ${process.env.AIRBNB_API_KEY}`,
          'Content-Type': 'application/json'
        }
      },
      booking: {
        baseUrl: 'https://partners.booking.com/api/v1',
        headers: {
          'Authorization': `Bearer ${process.env.BOOKING_API_KEY}`,
          'Content-Type': 'application/json'
        }
      },
      vrbo: {
        baseUrl: 'https://api.vrbo.com/v1',
        headers: {
          'Authorization': `Bearer ${process.env.VRBO_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    };

    this.initializeCronJobs();
  }

  // Initialisation des tâches automatiques de synchronisation
  initializeCronJobs() {
    // Synchronisation toutes les 15 minutes
    cron.schedule('*/15 * * * *', () => {
      console.log('🔄 Synchronisation automatique démarrée...');
      this.syncAllProperties().catch(console.error);
    });

    // Synchronisation complète une fois par jour à 2h du matin
    cron.schedule('0 2 * * *', () => {
      console.log('🔄 Synchronisation complète quotidienne...');
      this.fullSync().catch(console.error);
    });
  }

  // Synchroniser toutes les propriétés
  async syncAllProperties() {
    try {
      const properties = await this.getAllProperties();
      
      for (const property of properties) {
        await this.syncPropertyCalendar(property.id);
        await this.syncPropertyReservations(property.id);
      }
      
      console.log(`✅ Synchronisation terminée pour ${properties.length} propriétés`);
    } catch (error) {
      console.error('❌ Erreur lors de la synchronisation:', error);
    }
  }

  // Synchroniser le calendrier d'une propriété
  async syncPropertyCalendar(propertyId) {
    try {
      const property = await this.getPropertyById(propertyId);
      if (!property) return;

      // Synchronisation avec chaque plateforme
      for (const platform of ['airbnb', 'booking', 'vrbo']) {
        const listingId = property[`${platform}_listing_id`];
        if (!listingId) continue;

        try {
          await this.syncPlatformCalendar(propertyId, platform, listingId);
        } catch (error) {
          await this.logSyncError(propertyId, platform, 'calendar_sync', error.message);
        }
      }
    } catch (error) {
      console.error(`Erreur sync calendrier propriété ${propertyId}:`, error);
    }
  }

  // Synchroniser avec une plateforme spécifique
  async syncPlatformCalendar(propertyId, platform, listingId) {
    const platformConfig = this.platforms[platform];
    if (!platformConfig) return;

    // Récupération du calendrier local
    const localCalendar = await this.getLocalCalendar(propertyId);
    
    // Récupération du calendrier de la plateforme
    const remoteCalendar = await this.getRemoteCalendar(platform, listingId);
    
    // Comparaison et mise à jour
    await this.reconcileCalendars(propertyId, platform, localCalendar, remoteCalendar);
    
    // Envoi des mises à jour vers la plateforme
    await this.pushCalendarToPlatform(platform, listingId, localCalendar);
  }

  // Récupérer le calendrier local
  async getLocalCalendar(propertyId, daysAhead = 365) {
    const query = `
      SELECT date, is_available, price_override, minimum_stay_override
      FROM availability_calendar
      WHERE property_id = $1 
        AND date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '${daysAhead} days'
      ORDER BY date
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows;
  }

  // Récupérer le calendrier distant (simulation - à adapter selon les APIs réelles)
  async getRemoteCalendar(platform, listingId) {
    try {
      const platformConfig = this.platforms[platform];
      const url = `${platformConfig.baseUrl}/listings/${listingId}/calendar`;
      
      const response = await axios.get(url, { headers: platformConfig.headers });
      
      // Normaliser la réponse selon le format de chaque plateforme
      return this.normalizeCalendarResponse(platform, response.data);
    } catch (error) {
      if (error.response?.status === 404) {
        console.warn(`Listing ${listingId} non trouvé sur ${platform}`);
        return [];
      }
      throw error;
    }
  }

  // Normaliser les réponses des différentes plateformes
  normalizeCalendarResponse(platform, data) {
    switch (platform) {
      case 'airbnb':
        return data.calendar_months?.flatMap(month => 
          month.days?.map(day => ({
            date: day.date,
            is_available: day.available,
            price: day.price?.amount || null,
            minimum_stay: day.min_nights || 1
          }))
        ) || [];
        
      case 'booking':
        return data.availability?.map(item => ({
          date: item.date,
          is_available: item.status === 'available',
          price: item.rate || null,
          minimum_stay: item.min_stay || 1
        })) || [];
        
      case 'vrbo':
        return data.calendar?.map(item => ({
          date: item.date,
          is_available: !item.blocked,
          price: item.rate || null,
          minimum_stay: item.minimum_stay || 1
        })) || [];
        
      default:
        return [];
    }
  }

  // Réconcilier les calendriers local et distant
  async reconcileCalendars(propertyId, platform, localCalendar, remoteCalendar) {
    const remoteByDate = {};
    remoteCalendar.forEach(day => {
      remoteByDate[day.date] = day;
    });

    for (const localDay of localCalendar) {
      const remoteDay = remoteByDate[localDay.date];
      
      if (remoteDay && remoteDay.is_available !== localDay.is_available) {
        // Conflit détecté - privilégier la réservation la plus récente
        await this.resolveCalendarConflict(propertyId, platform, localDay, remoteDay);
      }
    }
  }

  // Résoudre un conflit de calendrier
  async resolveCalendarConflict(propertyId, platform, localDay, remoteDay) {
    // Logique de résolution : en cas de conflit, bloquer la date (sécurité)
    if (!localDay.is_available || !remoteDay.is_available) {
      await this.updateLocalAvailability(propertyId, localDay.date, false, 
        `Conflit résolu avec ${platform}`);
      
      // Programmer la synchronisation vers les autres plateformes
      await this.scheduleCalendarSync(propertyId, localDay.date, false);
    }
  }

  // Envoyer les mises à jour vers une plateforme
  async pushCalendarToPlatform(platform, listingId, calendar) {
    try {
      const platformConfig = this.platforms[platform];
      const url = `${platformConfig.baseUrl}/listings/${listingId}/calendar`;
      
      const payload = this.formatCalendarForPlatform(platform, calendar);
      
      await axios.put(url, payload, { headers: platformConfig.headers });
      
      console.log(`✅ Calendrier synchronisé vers ${platform} pour listing ${listingId}`);
    } catch (error) {
      console.error(`❌ Erreur sync vers ${platform}:`, error.message);
      throw error;
    }
  }

  // Formater le calendrier selon les spécifications de chaque plateforme
  formatCalendarForPlatform(platform, calendar) {
    switch (platform) {
      case 'airbnb':
        return {
          calendar_months: this.groupCalendarByMonth(calendar).map(month => ({
            month: month.month,
            year: month.year,
            days: month.days.map(day => ({
              date: day.date,
              available: day.is_available,
              price: day.price_override ? { amount: day.price_override } : null,
              min_nights: day.minimum_stay_override || 1
            }))
          }))
        };
        
      case 'booking':
        return {
          availability: calendar.map(day => ({
            date: day.date,
            status: day.is_available ? 'available' : 'not_available',
            rate: day.price_override,
            min_stay: day.minimum_stay_override || 1
          }))
        };
        
      case 'vrbo':
        return {
          calendar: calendar.map(day => ({
            date: day.date,
            blocked: !day.is_available,
            rate: day.price_override,
            minimum_stay: day.minimum_stay_override || 1
          }))
        };
        
      default:
        return calendar;
    }
  }

  // Synchronisation des nouvelles réservations
  async syncPropertyReservations(propertyId) {
    const property = await this.getPropertyById(propertyId);
    if (!property) return;

    for (const platform of ['airbnb', 'booking', 'vrbo']) {
      const listingId = property[`${platform}_listing_id`];
      if (!listingId) continue;

      try {
        const remoteReservations = await this.getRemoteReservations(platform, listingId);
        await this.syncReservations(propertyId, platform, remoteReservations);
      } catch (error) {
        await this.logSyncError(propertyId, platform, 'reservation_sync', error.message);
      }
    }
  }

  // Bloquer les dates sur toutes les plateformes lors d'une nouvelle réservation
  async blockDatesOnAllPlatforms(propertyId, checkInDate, checkOutDate, excludePlatform = null) {
    const property = await this.getPropertyById(propertyId);
    if (!property) return;

    const platforms = ['airbnb', 'booking', 'vrbo'].filter(p => p !== excludePlatform);
    
    for (const platform of platforms) {
      const listingId = property[`${platform}_listing_id`];
      if (!listingId) continue;

      try {
        await this.blockDatesOnPlatform(platform, listingId, checkInDate, checkOutDate);
        
        await this.logSyncEvent(propertyId, platform, 'calendar_blocked', {
          check_in_date: checkInDate,
          check_out_date: checkOutDate,
          reason: 'new_reservation'
        });
      } catch (error) {
        await this.logSyncError(propertyId, platform, 'calendar_block', error.message);
      }
    }
  }

  // Méthodes utilitaires
  async getAllProperties() {
    const query = 'SELECT * FROM properties ORDER BY id';
    const result = await pool.query(query);
    return result.rows;
  }

  async getPropertyById(id) {
    const query = 'SELECT * FROM properties WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  async updateLocalAvailability(propertyId, date, isAvailable, reason) {
    const query = `
      INSERT INTO availability_calendar (property_id, date, is_available, reason)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (property_id, date)
      DO UPDATE SET is_available = $3, reason = $4
    `;
    await pool.query(query, [propertyId, date, isAvailable, reason]);
  }

  async logSyncEvent(propertyId, platform, eventType, eventData) {
    const query = `
      INSERT INTO sync_events (property_id, platform, event_type, event_data, sync_status)
      VALUES ($1, $2, $3, $4, 'success')
    `;
    await pool.query(query, [propertyId, platform, eventType, JSON.stringify(eventData)]);
  }

  async logSyncError(propertyId, platform, eventType, errorMessage) {
    const query = `
      INSERT INTO sync_events (property_id, platform, event_type, error_message, sync_status)
      VALUES ($1, $2, $3, $4, 'failed')
    `;
    await pool.query(query, [propertyId, platform, eventType, errorMessage]);
  }

  groupCalendarByMonth(calendar) {
    const months = {};
    
    calendar.forEach(day => {
      const date = new Date(day.date);
      const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
      
      if (!months[key]) {
        months[key] = {
          month: date.getMonth() + 1,
          year: date.getFullYear(),
          days: []
        };
      }
      
      months[key].days.push(day);
    });
    
    return Object.values(months);
  }

  // API publique pour forcer une synchronisation
  async forceSyncProperty(propertyId) {
    console.log(`🔄 Synchronisation forcée pour propriété ${propertyId}`);
    await this.syncPropertyCalendar(propertyId);
    await this.syncPropertyReservations(propertyId);
  }

  async fullSync() {
    console.log('🔄 Synchronisation complète démarrée...');
    await this.syncAllProperties();
    
    // Nettoyage des anciens événements de sync
    await this.cleanupOldSyncEvents();
  }

  async cleanupOldSyncEvents() {
    const query = `
      DELETE FROM sync_events 
      WHERE created_at < CURRENT_DATE - INTERVAL '30 days'
    `;
    await pool.query(query);
  }
}

module.exports = new SynchronizationService();