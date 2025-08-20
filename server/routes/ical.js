const express = require('express');
const router = express.Router();
const ICalSyncService = require('../services/ICalSyncService');

/**
 * Routes pour la gestion de la synchronisation calendrier iCal
 */

// Synchroniser manuellement le calendrier iCal
router.post('/sync', async (req, res) => {
  try {
    const propertyId = req.body.property_id || 1;
    
    console.log(`🔄 Demande de synchronisation iCal pour propriété ${propertyId}`);
    
    const result = await ICalSyncService.syncCalendarFromICal(propertyId);
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        data: {
          processed: result.processed,
          created: result.created,
          updated: result.updated,
          errors: result.errors,
          events: result.events
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Erreur route sync iCal:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur interne du serveur'
    });
  }
});

// Obtenir le statut de la synchronisation
router.get('/status/:propertyId?', async (req, res) => {
  try {
    const propertyId = req.params.propertyId || 1;
    
    const status = await ICalSyncService.getLastSyncStatus(propertyId);
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Erreur route statut iCal:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur interne du serveur'
    });
  }
});

// Obtenir les réservations synchronisées
router.get('/reservations/:propertyId?', async (req, res) => {
  try {
    const propertyId = req.params.propertyId || 1;
    const { startDate, endDate } = req.query;
    
    let query = `
      SELECT 
        id, external_id, platform, check_in, check_out, 
        guest_count, total_price, status, guest_name, 
        guest_phone, notes, sync_source, created_at
      FROM reservations 
      WHERE property_id = $1 
        AND sync_source = 'ical'
    `;
    
    const params = [propertyId];
    
    if (startDate) {
      query += ' AND check_in >= $2';
      params.push(startDate);
    }
    
    if (endDate) {
      query += ` AND check_out <= $${params.length + 1}`;
      params.push(endDate);
    }
    
    query += ' ORDER BY check_in ASC';
    
    const result = await require('../config/database').query(query, params);
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Erreur route réservations iCal:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur interne du serveur'
    });
  }
});

// Test de téléchargement du calendrier iCal
router.get('/test-download', async (req, res) => {
  try {
    const axios = require('axios');
    
    const response = await axios.get(
      'https://www.airbnb.fr/calendar/ical/1231269039769373410.ics?s=1430744cd686bada7218df1a329c7b07',
      {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LesVerdales/1.0)'
        }
      }
    );
    
    const events = ICalSyncService.parseICalData(response.data);
    
    res.json({
      success: true,
      message: 'Téléchargement réussi',
      data: {
        calendar_size: response.data.length,
        events_count: events.length,
        events: events.map(event => ({
          summary: event.summary,
          start: event.dtstart,
          end: event.dtend,
          uid: event.uid
        }))
      }
    });
  } catch (error) {
    console.error('Erreur test téléchargement:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;