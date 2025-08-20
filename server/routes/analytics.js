const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const CompetitorAnalysisService = require('../services/CompetitorAnalysisService');
const PricingService = require('../services/PricingService');
const Reservation = require('../models/Reservation');

// Obtenir les statistiques de revenus
router.get('/revenue', async (req, res) => {
  try {
    const { property_id, start_date, end_date } = req.query;

    if (!property_id) {
      return res.status(400).json({ error: 'property_id est obligatoire' });
    }

    const startDate = start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = end_date || new Date().toISOString().split('T')[0];

    const stats = await Reservation.getRevenueStats(property_id, startDate, endDate);

    // Calculer des métriques supplémentaires
    const directBookingRate = stats.total_reservations > 0 ? 
      (stats.direct_bookings / stats.total_reservations * 100).toFixed(1) : 0;

    const averageNightlyRate = stats.total_reservations > 0 ?
      (stats.total_revenue / (stats.total_reservations * 7)).toFixed(2) : 0; // Estimation 7 nuits moyenne

    res.json({
      period: { start_date: startDate, end_date: endDate },
      revenue: {
        total: parseFloat(stats.total_revenue),
        direct: parseFloat(stats.direct_revenue),
        platform: parseFloat(stats.platform_revenue)
      },
      bookings: {
        total: parseInt(stats.total_reservations),
        direct: parseInt(stats.direct_bookings),
        platform: parseInt(stats.platform_bookings)
      },
      metrics: {
        average_booking_value: parseFloat(stats.average_booking_value),
        direct_booking_rate: parseFloat(directBookingRate),
        estimated_nightly_rate: parseFloat(averageNightlyRate)
      }
    });

  } catch (error) {
    console.error('Erreur stats revenus:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir les statistiques d'occupation
router.get('/occupancy', async (req, res) => {
  try {
    const { property_id, days = 30 } = req.query;

    if (!property_id) {
      return res.status(400).json({ error: 'property_id est obligatoire' });
    }

    const occupancy = await require('../models/Property').calculateOccupancyRate(property_id, parseInt(days));

    // Obtenir l'historique d'occupation par semaine
    const weeklyOccupancy = await pool.query(`
      WITH weeks AS (
        SELECT 
          date_trunc('week', date) as week_start,
          COUNT(*) as total_days,
          COUNT(*) FILTER (WHERE ac.is_available = false OR r.id IS NOT NULL) as occupied_days
        FROM generate_series(
          CURRENT_DATE - INTERVAL '${Math.min(parseInt(days), 90)} days',
          CURRENT_DATE,
          '1 day'
        ) as date
        LEFT JOIN availability_calendar ac ON ac.property_id = $1 AND ac.date = date
        LEFT JOIN reservations r ON r.property_id = $1 
          AND r.status = 'confirmed'
          AND date BETWEEN r.check_in_date AND r.check_out_date - INTERVAL '1 day'
        GROUP BY date_trunc('week', date)
        ORDER BY week_start
      )
      SELECT 
        week_start,
        total_days,
        occupied_days,
        ROUND((occupied_days::DECIMAL / total_days) * 100, 1) as occupancy_rate
      FROM weeks
    `, [property_id]);

    res.json({
      current_occupancy: {
        rate: parseFloat(occupancy.occupancy_rate || 0),
        occupied_days: parseInt(occupancy.occupied_days || 0),
        total_days: parseInt(occupancy.total_days || 0),
        period_days: parseInt(days)
      },
      weekly_trend: weeklyOccupancy.rows.map(week => ({
        week_start: week.week_start,
        occupancy_rate: parseFloat(week.occupancy_rate),
        occupied_days: parseInt(week.occupied_days),
        total_days: parseInt(week.total_days)
      }))
    });

  } catch (error) {
    console.error('Erreur stats occupation:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Déclencher une analyse de la concurrence
router.post('/competitors/:propertyId/analyze', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { radius = 10, max_results = 20 } = req.body;

    const analysis = await CompetitorAnalysisService.runAnalysis(
      parseInt(propertyId), 
      parseInt(radius), 
      parseInt(max_results)
    );

    res.json({
      message: 'Analyse de la concurrence terminée',
      analysis: analysis
    });

  } catch (error) {
    console.error('Erreur analyse concurrence:', error);
    res.status(500).json({ error: 'Erreur lors de l\'analyse de la concurrence' });
  }
});

// Obtenir l'analyse de la concurrence
router.get('/competitors/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { days_back = 7 } = req.query;

    const competitors = await CompetitorAnalysisService.getLatestAnalysis(parseInt(propertyId));

    if (competitors.length === 0) {
      return res.json({
        message: 'Aucune analyse de concurrence récente trouvée',
        competitors: [],
        recommendations: null,
        last_analysis: null
      });
    }

    // Grouper par plateforme
    const byPlatform = competitors.reduce((acc, comp) => {
      if (!acc[comp.platform]) {
        acc[comp.platform] = [];
      }
      acc[comp.platform].push(comp);
      return acc;
    }, {});

    // Statistiques générales
    const prices = competitors.map(c => parseFloat(c.price)).filter(p => p > 0);
    const avgPrice = prices.length > 0 ? prices.reduce((sum, price) => sum + price, 0) / prices.length : 0;
    const medianPrice = prices.length > 0 ? prices.sort((a, b) => a - b)[Math.floor(prices.length / 2)] : 0;

    res.json({
      total_competitors: competitors.length,
      by_platform: byPlatform,
      price_analysis: {
        average: Math.round(avgPrice),
        median: Math.round(medianPrice),
        min: Math.min(...prices),
        max: Math.max(...prices),
        range: Math.max(...prices) - Math.min(...prices)
      },
      last_analysis: competitors[0].scraped_at,
      competitors: competitors.map(comp => ({
        platform: comp.platform,
        name: comp.competitor_name,
        price: parseFloat(comp.price),
        rating: parseFloat(comp.rating),
        review_count: parseInt(comp.review_count),
        distance_km: parseFloat(comp.distance_km),
        similarity_score: parseInt(comp.amenities_similarity_score),
        max_guests: parseInt(comp.max_guests),
        bedrooms: parseInt(comp.bedrooms)
      }))
    });

  } catch (error) {
    console.error('Erreur get concurrence:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir les recommandations de prix
router.get('/pricing-recommendations', async (req, res) => {
  try {
    const { property_id, target_date } = req.query;

    if (!property_id) {
      return res.status(400).json({ error: 'property_id est obligatoire' });
    }

    const targetDate = target_date || new Date().toISOString().split('T')[0];

    // Obtenir les recommandations basées sur la concurrence
    const competitorRecommendations = await PricingService.optimizePricing(
      parseInt(property_id),
      targetDate
    );

    // Obtenir les recommandations basées sur le RevPAR
    const revparRecommendations = await PricingService.calculateOptimalRevPAR(
      parseInt(property_id),
      targetDate
    );

    // Obtenir l'analyse récente de la concurrence
    const competitors = await CompetitorAnalysisService.getLatestAnalysis(parseInt(property_id));

    res.json({
      target_date: targetDate,
      competitor_based: competitorRecommendations,
      revpar_based: revparRecommendations,
      market_data: {
        competitors_analyzed: competitors.length,
        last_analysis: competitors.length > 0 ? competitors[0].scraped_at : null,
        market_prices: competitors.map(c => ({
          platform: c.platform,
          price: parseFloat(c.price),
          similarity_score: parseInt(c.amenities_similarity_score)
        }))
      },
      recommendations: this.generateFinalRecommendations(competitorRecommendations, revparRecommendations)
    });

  } catch (error) {
    console.error('Erreur recommandations prix:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Obtenir l'évolution des prix dans le temps
router.get('/price-trends/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { days = 30 } = req.query;

    // Évolution des prix de la propriété
    const propertyPrices = await pool.query(`
      SELECT 
        date,
        COALESCE(price_override, (SELECT base_price FROM properties WHERE id = $1)) as price
      FROM availability_calendar 
      WHERE property_id = $1 
        AND date >= CURRENT_DATE - INTERVAL '${parseInt(days)} days'
        AND date <= CURRENT_DATE + INTERVAL '90 days'
      ORDER BY date
    `, [propertyId]);

    // Évolution des prix des concurrents (moyennes par semaine)
    const competitorPrices = await pool.query(`
      SELECT 
        date_trunc('week', scraped_at) as week,
        platform,
        ROUND(AVG(price), 2) as avg_price,
        COUNT(*) as competitor_count
      FROM competitor_analysis 
      WHERE property_id = $1 
        AND scraped_at >= CURRENT_DATE - INTERVAL '${Math.min(parseInt(days), 90)} days'
        AND price > 0
      GROUP BY date_trunc('week', scraped_at), platform
      ORDER BY week, platform
    `, [propertyId]);

    res.json({
      property_prices: propertyPrices.rows.map(row => ({
        date: row.date,
        price: parseFloat(row.price)
      })),
      competitor_trends: competitorPrices.rows.map(row => ({
        week: row.week,
        platform: row.platform,
        average_price: parseFloat(row.avg_price),
        competitor_count: parseInt(row.competitor_count)
      }))
    });

  } catch (error) {
    console.error('Erreur tendances prix:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Dashboard analytics complet
router.get('/dashboard/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params;
    const { period = 30 } = req.query;

    const startDate = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];

    // Exécuter toutes les requêtes en parallèle
    const [
      revenueStats,
      occupancyStats,
      competitors,
      upcomingReservations,
      recentActivity
    ] = await Promise.all([
      Reservation.getRevenueStats(propertyId, startDate, endDate),
      require('../models/Property').calculateOccupancyRate(propertyId, parseInt(period)),
      CompetitorAnalysisService.getLatestAnalysis(propertyId),
      Reservation.getUpcomingReservations(propertyId, 30),
      pool.query(`
        SELECT event_type, platform, created_at, sync_status, error_message
        FROM sync_events 
        WHERE property_id = $1 
        ORDER BY created_at DESC 
        LIMIT 10
      `, [propertyId])
    ]);

    // Calculer des insights
    const competitorPrices = competitors.map(c => parseFloat(c.price)).filter(p => p > 0);
    const avgCompetitorPrice = competitorPrices.length > 0 ? 
      competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length : 0;

    res.json({
      period: { days: parseInt(period), start_date: startDate, end_date: endDate },
      revenue: {
        total: parseFloat(revenueStats.total_revenue),
        direct: parseFloat(revenueStats.direct_revenue),
        platform: parseFloat(revenueStats.platform_revenue),
        average_booking: parseFloat(revenueStats.average_booking_value)
      },
      occupancy: {
        rate: parseFloat(occupancyStats.occupancy_rate || 0),
        occupied_days: parseInt(occupancyStats.occupied_days || 0),
        available_days: parseInt(occupancyStats.total_days || 0) - parseInt(occupancyStats.occupied_days || 0)
      },
      competition: {
        competitors_tracked: competitors.length,
        average_competitor_price: Math.round(avgCompetitorPrice),
        last_analysis: competitors.length > 0 ? competitors[0].scraped_at : null
      },
      upcoming: {
        reservations: upcomingReservations.length,
        next_checkin: upcomingReservations.length > 0 ? upcomingReservations[0].check_in_date : null
      },
      recent_activity: recentActivity.rows.map(activity => ({
        type: activity.event_type,
        platform: activity.platform,
        date: activity.created_at,
        status: activity.sync_status,
        error: activity.error_message
      }))
    });

  } catch (error) {
    console.error('Erreur dashboard analytics:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
});

// Fonction utilitaire pour générer les recommandations finales
function generateFinalRecommendations(competitorRec, revparRec) {
  const recommendations = [];

  if (competitorRec && revparRec) {
    const competitorPrice = competitorRec.recommended_price;
    const revparPrice = revparRec.optimal_scenario.price;
    
    if (Math.abs(competitorPrice - revparPrice) < competitorPrice * 0.1) {
      recommendations.push(`Prix optimal convergent: ${Math.round((competitorPrice + revparPrice) / 2)}€`);
    } else {
      recommendations.push(`Prix concurrentiel: ${competitorPrice}€`);
      recommendations.push(`Prix RevPAR optimal: ${revparPrice}€`);
    }
  }

  return recommendations;
}

module.exports = router;