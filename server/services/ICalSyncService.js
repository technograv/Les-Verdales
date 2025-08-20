const axios = require('axios');
const pool = require('../config/database');

/**
 * Service de synchronisation des calendriers iCal Airbnb
 * Permet de synchroniser les réservations et blocages depuis un calendrier iCal externe
 */
class ICalSyncService {
  constructor() {
    this.calendarUrls = {
      airbnb: process.env.AIRBNB_ICAL_URL || 'https://www.airbnb.fr/calendar/ical/1231269039769373410.ics?s=1430744cd686bada7218df1a329c7b07'
    };
  }

  /**
   * Parse un fichier iCal et extrait les événements
   * @param {string} icalData - Contenu du fichier iCal
   * @returns {Array} Liste des événements parsés
   */
  parseICalData(icalData) {
    const events = [];
    const lines = icalData.split('\n');
    let currentEvent = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (line === 'BEGIN:VEVENT') {
        currentEvent = {
          uid: null,
          summary: '',
          description: '',
          dtstart: null,
          dtend: null,
          status: 'CONFIRMED'
        };
      } else if (line === 'END:VEVENT' && currentEvent) {
        if (currentEvent.dtstart && currentEvent.dtend) {
          events.push(currentEvent);
        }
        currentEvent = null;
      } else if (currentEvent) {
        if (line.startsWith('UID:')) {
          currentEvent.uid = line.substring(4);
        } else if (line.startsWith('SUMMARY:')) {
          currentEvent.summary = line.substring(8);
        } else if (line.startsWith('DESCRIPTION:')) {
          currentEvent.description = line.substring(12);
        } else if (line.startsWith('DTSTART;VALUE=DATE:')) {
          currentEvent.dtstart = this.parseICalDate(line.substring(19));
        } else if (line.startsWith('DTEND;VALUE=DATE:')) {
          currentEvent.dtend = this.parseICalDate(line.substring(17));
        }
      }
    }

    return events;
  }

  /**
   * Parse une date au format iCal (YYYYMMDD)
   * @param {string} icalDate - Date au format iCal
   * @returns {Date} Objet Date JavaScript
   */
  parseICalDate(icalDate) {
    if (!icalDate || icalDate.length !== 8) return null;
    
    const year = parseInt(icalDate.substring(0, 4));
    const month = parseInt(icalDate.substring(4, 6)) - 1; // Mois en base 0
    const day = parseInt(icalDate.substring(6, 8));
    
    return new Date(year, month, day);
  }

  /**
   * Détermine le type de réservation depuis le résumé iCal
   * @param {string} summary - Résumé de l'événement iCal
   * @returns {Object} Type et statut de la réservation
   */
  parseReservationType(summary) {
    const lowerSummary = summary.toLowerCase();
    
    if (lowerSummary.includes('reservé') || lowerSummary.includes('reserved')) {
      return {
        type: 'reservation',
        status: 'confirmed',
        platform: 'airbnb'
      };
    } else if (lowerSummary.includes('bloqué') || lowerSummary.includes('blocked')) {
      return {
        type: 'blocked',
        status: 'blocked',
        platform: 'owner'
      };
    } else if (lowerSummary.includes('indisponible') || lowerSummary.includes('unavailable')) {
      return {
        type: 'unavailable',
        status: 'blocked',
        platform: 'airbnb'
      };
    }
    
    return {
      type: 'reservation',
      status: 'confirmed',
      platform: 'airbnb'
    };
  }

  /**
   * Synchronise le calendrier iCal avec la base de données
   * @param {number} propertyId - ID de la propriété
   * @returns {Object} Résultat de la synchronisation
   */
  async syncCalendarFromICal(propertyId = 1) {
    try {
      console.log(`🔄 Début synchronisation calendrier iCal pour propriété ${propertyId}`);
      
      // Télécharger le calendrier iCal
      const response = await axios.get(this.calendarUrls.airbnb, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LesVerdales/1.0)'
        }
      });

      if (response.status !== 200) {
        throw new Error(`Erreur HTTP ${response.status} lors du téléchargement du calendrier`);
      }

      // Parser les événements
      const events = this.parseICalData(response.data);
      console.log(`📅 ${events.length} événements trouvés dans le calendrier iCal`);

      let syncResults = {
        processed: 0,
        created: 0,
        updated: 0,
        errors: 0,
        events: []
      };

      // Traiter chaque événement
      for (const event of events) {
        try {
          const reservationType = this.parseReservationType(event.summary);
          
          // Vérifier si la réservation existe déjà
          const existingQuery = `
            SELECT id FROM reservations 
            WHERE property_id = $1 
              AND external_id = $2 
              AND platform = $3
          `;
          
          const existing = await pool.query(existingQuery, [
            propertyId, 
            event.uid, 
            reservationType.platform
          ]);

          const reservationData = {
            property_id: propertyId,
            external_id: event.uid,
            platform: reservationType.platform,
            check_in: event.dtstart,
            check_out: event.dtend,
            guest_count: 1, // Par défaut, à améliorer avec parsing
            total_price: 0, // À calculer ou récupérer si disponible
            status: reservationType.status,
            guest_name: 'Invité Airbnb',
            guest_email: '',
            guest_phone: this.extractPhoneFromDescription(event.description),
            booking_date: new Date(),
            notes: event.summary,
            sync_source: 'ical'
          };

          if (existing.rows.length > 0) {
            // Mettre à jour la réservation existante
            const updateQuery = `
              UPDATE reservations 
              SET check_in = $1, check_out = $2, status = $3, notes = $4, updated_at = CURRENT_TIMESTAMP
              WHERE id = $5
            `;
            
            await pool.query(updateQuery, [
              reservationData.check_in,
              reservationData.check_out,
              reservationData.status,
              reservationData.notes,
              existing.rows[0].id
            ]);
            
            syncResults.updated++;
            console.log(`✅ Réservation mise à jour: ${event.summary} (${event.dtstart.toLocaleDateString()} - ${event.dtend.toLocaleDateString()})`);
          } else {
            // Créer une nouvelle réservation
            const insertQuery = `
              INSERT INTO reservations (
                property_id, external_id, platform, check_in, check_out, 
                guest_count, total_price, status, guest_name, guest_email, 
                guest_phone, booking_date, notes, sync_source
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
              RETURNING id
            `;
            
            const result = await pool.query(insertQuery, [
              reservationData.property_id,
              reservationData.external_id,
              reservationData.platform,
              reservationData.check_in,
              reservationData.check_out,
              reservationData.guest_count,
              reservationData.total_price,
              reservationData.status,
              reservationData.guest_name,
              reservationData.guest_email,
              reservationData.guest_phone,
              reservationData.booking_date,
              reservationData.notes,
              reservationData.sync_source
            ]);
            
            syncResults.created++;
            console.log(`✅ Nouvelle réservation créée: ${event.summary} (${event.dtstart.toLocaleDateString()} - ${event.dtend.toLocaleDateString()})`);
          }

          syncResults.processed++;
          syncResults.events.push({
            summary: event.summary,
            check_in: event.dtstart,
            check_out: event.dtend,
            status: reservationType.status,
            type: reservationType.type
          });

        } catch (error) {
          console.error(`❌ Erreur traitement événement ${event.summary}:`, error.message);
          syncResults.errors++;
        }
      }

      // Mettre à jour la date de dernière synchronisation
      await this.updateLastSyncDate(propertyId, 'ical');

      console.log(`✅ Synchronisation terminée: ${syncResults.created} créées, ${syncResults.updated} mises à jour, ${syncResults.errors} erreurs`);
      
      return {
        success: true,
        ...syncResults,
        message: `Synchronisation réussie: ${syncResults.processed} événements traités`
      };

    } catch (error) {
      console.error('❌ Erreur synchronisation calendrier iCal:', error);
      return {
        success: false,
        error: error.message,
        processed: 0,
        created: 0,
        updated: 0,
        errors: 1
      };
    }
  }

  /**
   * Extrait un numéro de téléphone partiel de la description
   * @param {string} description - Description de l'événement
   * @returns {string} Numéro de téléphone trouvé ou chaîne vide
   */
  extractPhoneFromDescription(description) {
    if (!description) return '';
    
    const phoneMatch = description.match(/(\d{4})/);
    return phoneMatch ? `****${phoneMatch[1]}` : '';
  }

  /**
   * Met à jour la date de dernière synchronisation
   * @param {number} propertyId - ID de la propriété
   * @param {string} syncType - Type de synchronisation
   */
  async updateLastSyncDate(propertyId, syncType) {
    try {
      const query = `
        UPDATE properties 
        SET last_sync_date = CURRENT_TIMESTAMP 
        WHERE id = $1
      `;
      await pool.query(query, [propertyId]);
    } catch (error) {
      console.error('Erreur mise à jour date sync:', error);
    }
  }

  /**
   * Obtient le statut de la dernière synchronisation
   * @param {number} propertyId - ID de la propriété
   * @returns {Object} Informations sur la dernière synchronisation
   */
  async getLastSyncStatus(propertyId = 1) {
    try {
      const query = `
        SELECT 
          last_sync_date,
          (SELECT COUNT(*) FROM reservations WHERE property_id = $1 AND sync_source = 'ical') as ical_reservations,
          (SELECT COUNT(*) FROM reservations WHERE property_id = $1 AND platform = 'airbnb') as airbnb_reservations
        FROM properties 
        WHERE id = $1
      `;
      
      const result = await pool.query(query, [propertyId]);
      
      if (result.rows.length === 0) {
        return { found: false };
      }

      return {
        found: true,
        last_sync_date: result.rows[0].last_sync_date,
        ical_reservations: parseInt(result.rows[0].ical_reservations),
        airbnb_reservations: parseInt(result.rows[0].airbnb_reservations),
        calendar_url: this.calendarUrls.airbnb
      };
    } catch (error) {
      console.error('Erreur récupération statut sync:', error);
      return { found: false, error: error.message };
    }
  }

  /**
   * Programme une synchronisation automatique
   * @param {number} intervalMinutes - Intervalle en minutes entre les synchronisations
   */
  scheduleAutoSync(intervalMinutes = 60) {
    console.log(`⏰ Synchronisation automatique programmée toutes les ${intervalMinutes} minutes`);
    
    setInterval(async () => {
      try {
        console.log('🔄 Synchronisation automatique du calendrier iCal...');
        const result = await this.syncCalendarFromICal(1);
        
        if (result.success) {
          console.log(`✅ Sync auto réussie: ${result.processed} événements`);
        } else {
          console.error('❌ Échec sync auto:', result.error);
        }
      } catch (error) {
        console.error('❌ Erreur sync automatique:', error);
      }
    }, intervalMinutes * 60 * 1000);
  }
}

module.exports = new ICalSyncService();