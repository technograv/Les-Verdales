const express = require('express');
const router = express.Router();
const Property = require('../models/Property');

/**
 * Routes pour la gestion des propriétés
 * Gestion CRUD complète des propriétés et de leurs données associées
 */

// Obtenir toutes les propriétés
router.get('/', async (req, res) => {
  try {
    const properties = await Property.findAll();
    res.json(properties);
  } catch (error) {
    console.error('Erreur get properties:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir une propriété par ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findById(parseInt(id));
    
    if (!property) {
      return res.status(404).json({ error: 'Propriété non trouvée' });
    }
    
    res.json(property);
  } catch (error) {
    console.error('Erreur get property:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Créer une nouvelle propriété
router.post('/', async (req, res) => {
  try {
    const property = await Property.create(req.body);
    res.status(201).json(property);
  } catch (error) {
    console.error('Erreur create property:', error);
    
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Cette propriété existe déjà' });
    }
    
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Mettre à jour une propriété
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.update(parseInt(id), req.body);
    
    if (!property) {
      return res.status(404).json({ error: 'Propriété non trouvée' });
    }
    
    res.json(property);
  } catch (error) {
    console.error('Erreur update property:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Supprimer une propriété
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.delete(parseInt(id));
    
    if (!property) {
      return res.status(404).json({ error: 'Propriété non trouvée' });
    }
    
    res.json({ message: 'Propriété supprimée avec succès' });
  } catch (error) {
    console.error('Erreur delete property:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir le calendrier de disponibilité
router.get('/:id/availability', async (req, res) => {
  try {
    const { id } = req.params;
    const { start_date, end_date, days = 90 } = req.query;

    const startDate = start_date || new Date().toISOString().split('T')[0];
    const endDate = end_date || new Date(Date.now() + parseInt(days) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const availability = await Property.getAvailabilityForPeriod(
      parseInt(id), 
      startDate, 
      endDate
    );

    res.json({
      property_id: parseInt(id),
      period: { start_date: startDate, end_date: endDate },
      availability
    });
  } catch (error) {
    console.error('Erreur get availability:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Mettre à jour la disponibilité
router.put('/:id/availability', async (req, res) => {
  try {
    const { id } = req.params;
    const { date, is_available, price_override } = req.body;

    if (!date || is_available === undefined) {
      return res.status(400).json({ 
        error: 'Les champs date et is_available sont obligatoires' 
      });
    }

    const updated = await Property.updateAvailability(
      parseInt(id),
      date,
      is_available,
      price_override
    );

    res.json(updated);
  } catch (error) {
    console.error('Erreur update availability:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir les réservations d'une propriété
router.get('/:id/reservations', async (req, res) => {
  try {
    const { id } = req.params;
    const { start_date, end_date } = req.query;

    if (start_date && end_date) {
      const reservations = await Property.getReservationsForPeriod(
        parseInt(id),
        start_date,
        end_date
      );
      res.json(reservations);
    } else {
      // Obtenir toutes les réservations récentes
      const Reservation = require('../models/Reservation');
      const reservations = await Reservation.findByPropertyId(parseInt(id));
      res.json(reservations);
    }
  } catch (error) {
    console.error('Erreur get reservations:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir le taux d'occupation
router.get('/:id/occupancy', async (req, res) => {
  try {
    const { id } = req.params;
    const { days = 30 } = req.query;

    const occupancy = await Property.calculateOccupancyRate(
      parseInt(id), 
      parseInt(days)
    );

    res.json({
      property_id: parseInt(id),
      period_days: parseInt(days),
      occupancy
    });
  } catch (error) {
    console.error('Erreur get occupancy:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

module.exports = router;