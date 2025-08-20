const express = require('express');
const router = express.Router();
const SyncService = require('../services/SynchronizationService');
const pool = require('../config/database');

/**
 * Routes pour la gestion de la synchronisation multi-plateformes
 * Permet de déclencher, monitorer et gérer les synchronisations
 */

// Forcer une synchronisation complète d'une propriété
router.post('/property/:propertyId/force', async (req, res) => {
  try {
    const { propertyId } = req.params;
    
    await SyncService.forceSyncProperty(parseInt(propertyId));
    
    res.json({
      message: 'Synchronisation forcée initiée avec succès',
      property_id: parseInt(propertyId),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Erreur sync forcée:', error);
    res.status(500).json({ 
      error: 'Erreur lors de la synchronisation forcée',
      details: error.message 
    });
  }
});

// Obtenir le statut de synchronisation d'une propriété
router.get('/property/:propertyId/status', async (req, res) => {
  try {
    const { propertyId } = req.params;
    
    // Obtenir les derniers événements de sync
    const query = `
      SELECT 
        platform,
        event_type,
        sync_status,
        error_message,
        created_at,
        processed_at,
        retry_count
      FROM sync_events 
      WHERE property_id = $1 
      ORDER BY created_at DESC 
      LIMIT 20
    `;
    
    const result = await pool.query(query, [parseInt(propertyId)]);
    
    // Calculer les statistiques de sync
    const stats = {
      total_events: result.rows.length,
      successful: result.rows.filter(e => e.sync_status === 'success').length,
      failed: result.rows.filter(e => e.sync_status === 'failed').length,
      pending: result.rows.filter(e => e.sync_status === 'pending').length
    };
    
    // Statut par plateforme
    const byPlatform = result.rows.reduce((acc, event) => {
      if (!acc[event.platform]) {
        acc[event.platform] = {
          total: 0,
          successful: 0,
          failed: 0,
          last_sync: null
        };
      }
      
      acc[event.platform].total++;
      if (event.sync_status === 'success') acc[event.platform].successful++;
      if (event.sync_status === 'failed') acc[event.platform].failed++;
      
      if (!acc[event.platform].last_sync || new Date(event.created_at) > new Date(acc[event.platform].last_sync)) {
        acc[event.platform].last_sync = event.created_at;
      }
      
      return acc;
    }, {});
    
    res.json({
      property_id: parseInt(propertyId),
      overall_stats: stats,
      by_platform: byPlatform,
      recent_events: result.rows.slice(0, 10).map(event => ({
        platform: event.platform,
        type: event.event_type,
        status: event.sync_status,
        timestamp: event.created_at,
        error: event.error_message
      }))
    });
    
  } catch (error) {
    console.error('Erreur get sync status:', error);
    res.status(500).json({ 
      error: 'Erreur lors de la récupération du statut de synchronisation' 
    });
  }
});

// Obtenir l'historique des événements de synchronisation
router.get('/events', async (req, res) => {
  try {
    const { 
      property_id, 
      platform, 
      status, 
      limit = 50, 
      offset = 0 
    } = req.query;
    
    let query = 'SELECT * FROM sync_events WHERE 1=1';
    const params = [];
    let paramCount = 1;
    
    if (property_id) {
      query += ` AND property_id = $${paramCount}`;
      params.push(parseInt(property_id));
      paramCount++;
    }
    
    if (platform) {
      query += ` AND platform = $${paramCount}`;
      params.push(platform);
      paramCount++;
    }
    
    if (status) {
      query += ` AND sync_status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }
    
    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), parseInt(offset));
    
    const result = await pool.query(query, params);
    
    res.json({
      events: result.rows,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: result.rows.length
      }
    });
    
  } catch (error) {
    console.error('Erreur get sync events:', error);
    res.status(500).json({ 
      error: 'Erreur lors de la récupération des événements de synchronisation' 
    });
  }
});

// Relancer les synchronisations échouées
router.post('/retry-failed', async (req, res) => {
  try {
    const { property_id, platform } = req.body;
    
    let query = `
      SELECT * FROM sync_events 
      WHERE sync_status = 'failed' 
        AND retry_count < 3
    `;
    const params = [];
    let paramCount = 1;
    
    if (property_id) {
      query += ` AND property_id = $${paramCount}`;
      params.push(parseInt(property_id));
      paramCount++;
    }
    
    if (platform) {
      query += ` AND platform = $${paramCount}`;
      params.push(platform);
      paramCount++;
    }
    
    query += ' ORDER BY created_at DESC LIMIT 10';
    
    const result = await pool.query(query, params);
    const failedEvents = result.rows;
    
    let retriedCount = 0;
    
    for (const event of failedEvents) {
      try {
        // Marquer comme en cours de retry
        await pool.query(
          'UPDATE sync_events SET retry_count = retry_count + 1 WHERE id = $1',
          [event.id]
        );
        
        // Relancer la synchronisation selon le type d'événement
        if (event.event_type === 'calendar_sync') {
          await SyncService.syncPropertyCalendar(event.property_id);
        } else if (event.event_type === 'reservation_sync') {
          await SyncService.syncPropertyReservations(event.property_id);
        }
        
        retriedCount++;
      } catch (retryError) {
        console.error(`Erreur retry sync event ${event.id}:`, retryError);
        
        // Mettre à jour l'erreur
        await pool.query(
          'UPDATE sync_events SET error_message = $1 WHERE id = $2',
          [retryError.message, event.id]
        );
      }
    }
    
    res.json({
      message: `${retriedCount} synchronisations relancées`,
      retried_count: retriedCount,
      total_failed: failedEvents.length
    });
    
  } catch (error) {
    console.error('Erreur retry failed syncs:', error);
    res.status(500).json({ 
      error: 'Erreur lors du relancement des synchronisations échouées' 
    });
  }
});

// Obtenir les statistiques globales de synchronisation
router.get('/stats', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    
    const query = `
      SELECT 
        platform,
        sync_status,
        COUNT(*) as count,
        DATE(created_at) as date
      FROM sync_events 
      WHERE created_at >= CURRENT_DATE - INTERVAL '${parseInt(days)} days'
      GROUP BY platform, sync_status, DATE(created_at)
      ORDER BY date DESC, platform
    `;
    
    const result = await pool.query(query);
    
    // Organiser les données par jour
    const statsByDate = result.rows.reduce((acc, row) => {
      const date = row.date.toISOString().split('T')[0];
      
      if (!acc[date]) {
        acc[date] = {
          date,
          platforms: {},
          total: { success: 0, failed: 0, pending: 0 }
        };
      }
      
      if (!acc[date].platforms[row.platform]) {
        acc[date].platforms[row.platform] = { success: 0, failed: 0, pending: 0 };
      }
      
      acc[date].platforms[row.platform][row.sync_status] = parseInt(row.count);
      acc[date].total[row.sync_status] += parseInt(row.count);
      
      return acc;
    }, {});
    
    // Statistiques globales
    const globalStats = await pool.query(`
      SELECT 
        sync_status,
        COUNT(*) as count,
        AVG(CASE WHEN processed_at IS NOT NULL THEN EXTRACT(EPOCH FROM (processed_at - created_at)) ELSE NULL END) as avg_processing_time
      FROM sync_events 
      WHERE created_at >= CURRENT_DATE - INTERVAL '${parseInt(days)} days'
      GROUP BY sync_status
    `);
    
    res.json({
      period_days: parseInt(days),
      daily_stats: Object.values(statsByDate),
      global_stats: globalStats.rows.reduce((acc, row) => {
        acc[row.sync_status] = {
          count: parseInt(row.count),
          avg_processing_time: parseFloat(row.avg_processing_time) || 0
        };
        return acc;
      }, {}),
      supported_platforms: ['airbnb', 'booking', 'vrbo']
    });
    
  } catch (error) {
    console.error('Erreur sync stats:', error);
    res.status(500).json({ 
      error: 'Erreur lors de la récupération des statistiques de synchronisation' 
    });
  }
});

// Configuration des paramètres de synchronisation
router.put('/settings', async (req, res) => {
  try {
    const { 
      sync_interval_minutes = 15,
      max_retry_attempts = 3,
      enabled_platforms = ['airbnb', 'booking', 'vrbo'],
      auto_sync_enabled = true
    } = req.body;
    
    // Dans une vraie application, ces paramètres seraient stockés en base
    // ou dans un fichier de configuration
    
    res.json({
      message: 'Paramètres de synchronisation mis à jour',
      settings: {
        sync_interval_minutes: parseInt(sync_interval_minutes),
        max_retry_attempts: parseInt(max_retry_attempts),
        enabled_platforms,
        auto_sync_enabled: Boolean(auto_sync_enabled)
      }
    });
    
  } catch (error) {
    console.error('Erreur update sync settings:', error);
    res.status(500).json({ 
      error: 'Erreur lors de la mise à jour des paramètres' 
    });
  }
});

// Obtenir les paramètres de synchronisation actuels
router.get('/settings', async (req, res) => {
  try {
    // Paramètres par défaut (dans une vraie app, récupérés depuis la base)
    const settings = {
      sync_interval_minutes: 15,
      max_retry_attempts: 3,
      enabled_platforms: ['airbnb', 'booking', 'vrbo'],
      auto_sync_enabled: true,
      last_full_sync: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6h ago
      next_scheduled_sync: new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15min
    };
    
    res.json(settings);
    
  } catch (error) {
    console.error('Erreur get sync settings:', error);
    res.status(500).json({ 
      error: 'Erreur lors de la récupération des paramètres' 
    });
  }
});

module.exports = router;