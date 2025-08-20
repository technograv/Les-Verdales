const express = require('express');
const router = express.Router();
const Reservation = require('../models/Reservation');
const Property = require('../models/Property');
const SyncService = require('../services/SynchronizationService');
const PricingService = require('../services/PricingService');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Vérifier la disponibilité pour des dates données
router.post('/check-availability', async (req, res) => {
  try {
    const { property_id, check_in_date, check_out_date, number_of_guests } = req.body;

    // Vérifications de base
    if (!property_id || !check_in_date || !check_out_date) {
      return res.status(400).json({
        error: 'Les champs property_id, check_in_date et check_out_date sont obligatoires'
      });
    }

    const checkIn = new Date(check_in_date);
    const checkOut = new Date(check_out_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkIn < today) {
      return res.status(400).json({
        error: 'La date d\'arrivée ne peut pas être dans le passé'
      });
    }

    if (checkOut <= checkIn) {
      return res.status(400).json({
        error: 'La date de départ doit être postérieure à la date d\'arrivée'
      });
    }

    // Vérifier la propriété
    const property = await Property.findById(property_id);
    if (!property) {
      return res.status(404).json({ error: 'Propriété non trouvée' });
    }

    if (number_of_guests > property.max_guests) {
      return res.status(400).json({
        error: `Le nombre maximum d'invités pour cette propriété est ${property.max_guests}`
      });
    }

    // Vérifier les conflits de réservation
    const isAvailable = await Reservation.checkAvailability(
      property_id, 
      check_in_date, 
      check_out_date
    );

    if (!isAvailable) {
      const conflicts = await Reservation.findConflictingReservations(
        property_id, 
        check_in_date, 
        check_out_date
      );
      
      return res.status(409).json({
        error: 'Les dates sélectionnées ne sont pas disponibles',
        conflicts: conflicts
      });
    }

    // Calculer le prix avec le service de tarification
    const pricing = await PricingService.calculatePrice(
      property_id,
      check_in_date,
      check_out_date,
      number_of_guests
    );

    res.json({
      available: true,
      property: property,
      pricing: pricing,
      dates: {
        check_in_date,
        check_out_date,
        nights: Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
      }
    });

  } catch (error) {
    console.error('Erreur check availability:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Créer une nouvelle réservation
router.post('/', async (req, res) => {
  try {
    const {
      property_id, guest_name, guest_email, guest_phone,
      check_in_date, check_out_date, number_of_guests,
      special_requests, create_payment_intent
    } = req.body;

    // Vérifications de base
    if (!property_id || !guest_name || !guest_email || 
        !check_in_date || !check_out_date || !number_of_guests) {
      return res.status(400).json({
        error: 'Tous les champs obligatoires doivent être renseignés'
      });
    }

    // Validation de l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guest_email)) {
      return res.status(400).json({ error: 'Email invalide' });
    }

    // Revérifier la disponibilité
    const isAvailable = await Reservation.checkAvailability(
      property_id, 
      check_in_date, 
      check_out_date
    );

    if (!isAvailable) {
      return res.status(409).json({
        error: 'Les dates sélectionnées ne sont plus disponibles'
      });
    }

    // Calculer le prix total
    const pricing = await PricingService.calculatePrice(
      property_id,
      check_in_date,
      check_out_date,
      number_of_guests
    );

    let paymentIntentId = null;

    // Créer l'intention de paiement Stripe si demandé
    if (create_payment_intent) {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(pricing.total * 100), // Stripe utilise les centimes
        currency: 'eur',
        metadata: {
          property_id: property_id.toString(),
          guest_email,
          check_in_date,
          check_out_date
        }
      });
      paymentIntentId = paymentIntent.id;
    }

    // Créer la réservation
    const reservation = await Reservation.create({
      property_id,
      guest_name,
      guest_email,
      guest_phone,
      check_in_date,
      check_out_date,
      number_of_guests,
      total_price: pricing.total,
      platform: 'direct',
      payment_intent_id: paymentIntentId,
      special_requests
    });

    // Bloquer les dates sur toutes les plateformes
    await SyncService.blockDatesOnAllPlatforms(
      property_id, 
      check_in_date, 
      check_out_date
    );

    res.status(201).json({
      reservation,
      pricing,
      payment_client_secret: paymentIntentId ? 
        (await stripe.paymentIntents.retrieve(paymentIntentId)).client_secret : 
        null
    });

  } catch (error) {
    console.error('Erreur création réservation:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir une réservation par ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const reservation = await Reservation.findById(id);
    
    if (!reservation) {
      return res.status(404).json({ error: 'Réservation non trouvée' });
    }
    
    res.json(reservation);
  } catch (error) {
    console.error('Erreur get reservation:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Mettre à jour le statut d'une réservation
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, payment_status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
    const validPaymentStatuses = ['pending', 'partial', 'paid', 'refunded'];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ 
        error: `Statut invalide. Valeurs possibles: ${validStatuses.join(', ')}` 
      });
    }

    if (payment_status && !validPaymentStatuses.includes(payment_status)) {
      return res.status(400).json({ 
        error: `Statut de paiement invalide. Valeurs possibles: ${validPaymentStatuses.join(', ')}` 
      });
    }

    const reservation = await Reservation.updateStatus(id, status, payment_status);
    
    if (!reservation) {
      return res.status(404).json({ error: 'Réservation non trouvée' });
    }

    res.json(reservation);
  } catch (error) {
    console.error('Erreur update status:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Annuler une réservation
router.post('/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const reservation = await Reservation.findById(id);
    if (!reservation) {
      return res.status(404).json({ error: 'Réservation non trouvée' });
    }

    if (reservation.status === 'cancelled') {
      return res.status(400).json({ error: 'La réservation est déjà annulée' });
    }

    // Annuler la réservation
    const cancelledReservation = await Reservation.cancelReservation(id, reason || '');

    // Libérer les dates sur toutes les plateformes
    // TODO: Implémenter la libération des dates

    // Si paiement effectué, traiter le remboursement
    if (reservation.payment_intent_id && reservation.payment_status === 'paid') {
      try {
        await stripe.refunds.create({
          payment_intent: reservation.payment_intent_id,
          reason: 'requested_by_customer'
        });
      } catch (stripeError) {
        console.error('Erreur remboursement Stripe:', stripeError);
        // Continuer même si le remboursement échoue
      }
    }

    res.json({
      message: 'Réservation annulée avec succès',
      reservation: cancelledReservation
    });

  } catch (error) {
    console.error('Erreur cancel reservation:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir les réservations d'une propriété
router.get('/property/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { limit = 50 } = req.query;

    const reservations = await Reservation.findByPropertyId(
      parseInt(propertyId), 
      parseInt(limit)
    );
    
    res.json(reservations);
  } catch (error) {
    console.error('Erreur get reservations by property:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir les réservations à venir
router.get('/property/:propertyId/upcoming', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { days = 30 } = req.query;

    const reservations = await Reservation.getUpcomingReservations(
      parseInt(propertyId), 
      parseInt(days)
    );
    
    res.json(reservations);
  } catch (error) {
    console.error('Erreur get upcoming reservations:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Webhook Stripe pour gérer les événements de paiement
router.post('/webhook/stripe', express.raw({type: 'application/json'}), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Erreur webhook Stripe:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        
        // Trouver la réservation correspondante
        const query = 'SELECT * FROM reservations WHERE payment_intent_id = $1';
        const result = await require('../config/database').query(query, [paymentIntent.id]);
        
        if (result.rows.length > 0) {
          const reservationId = result.rows[0].id;
          await Reservation.updateStatus(reservationId, 'confirmed', 'paid');
          console.log(`✅ Paiement confirmé pour réservation ${reservationId}`);
        }
        break;

      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object;
        console.log(`❌ Paiement échoué: ${failedPayment.id}`);
        // Optionnel: notifier le client ou annuler la réservation
        break;

      default:
        console.log(`Event non géré: ${event.type}`);
    }

    res.json({received: true});
  } catch (error) {
    console.error('Erreur traitement webhook:', error);
    res.status(500).json({ error: 'Erreur traitement webhook' });
  }
});

module.exports = router;