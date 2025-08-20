const cron = require('node-cron');
const pool = require('../config/database');
const CompetitorAnalysisService = require('./CompetitorAnalysisService');
const PricingService = require('./PricingService');

class DynamicPricingService {
  constructor() {
    this.pricingRules = new Map();
    this.initializeCronJobs();
  }

  // Initialiser les tâches automatiques
  initializeCronJobs() {
    // Mise à jour des prix tous les jours à 6h du matin
    cron.schedule('0 6 * * *', () => {
      console.log('🔄 Mise à jour automatique des prix dynamiques...');
      this.updateAllPropertiesPricing().catch(console.error);
    });

    // Analyse et ajustement des prix en temps réel toutes les 4 heures
    cron.schedule('0 */4 * * *', () => {
      console.log('⚡ Ajustement temps réel des prix...');
      this.realTimeePricingAdjustments().catch(console.error);
    });

    // Optimisation hebdomadaire le dimanche à 22h
    cron.schedule('0 22 * * 0', () => {
      console.log('📊 Optimisation hebdomadaire des stratégies de prix...');
      this.weeklyPricingOptimization().catch(console.error);
    });
  }

  // Créer ou mettre à jour une stratégie de prix dynamique
  async createPricingStrategy(propertyId, strategy) {
    try {
      const {
        date_from,
        date_to,
        base_multiplier = 1.0,
        weekend_multiplier = 1.2,
        holiday_multiplier = 1.5,
        last_minute_multiplier = 0.8,
        occupancy_threshold_low = 30,
        occupancy_threshold_high = 80,
        low_occupancy_discount = 0.9,
        high_occupancy_premium = 1.1,
        enabled = true
      } = strategy;

      const query = `
        INSERT INTO dynamic_pricing (
          property_id, date_from, date_to, base_multiplier,
          weekend_multiplier, holiday_multiplier, last_minute_multiplier,
          occupancy_threshold_low, occupancy_threshold_high,
          low_occupancy_discount, high_occupancy_premium
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `;

      const result = await pool.query(query, [
        propertyId, date_from, date_to, base_multiplier,
        weekend_multiplier, holiday_multiplier, last_minute_multiplier,
        occupancy_threshold_low, occupancy_threshold_high,
        low_occupancy_discount, high_occupancy_premium
      ]);

      const strategyId = result.rows[0].id;
      
      if (enabled) {
        // Appliquer immédiatement la stratégie
        await this.applyPricingStrategy(propertyId, strategyId);
      }

      console.log(`✅ Stratégie de prix créée pour propriété ${propertyId}`);
      return result.rows[0];

    } catch (error) {
      console.error('Erreur création stratégie prix:', error);
      throw error;
    }
  }

  // Appliquer une stratégie de prix à une propriété
  async applyPricingStrategy(propertyId, strategyId = null) {
    try {
      // Récupérer la stratégie active ou la plus récente
      const strategyQuery = strategyId ? 
        'SELECT * FROM dynamic_pricing WHERE id = $1' :
        `SELECT * FROM dynamic_pricing 
         WHERE property_id = $1 
           AND date_from <= CURRENT_DATE 
           AND date_to >= CURRENT_DATE 
         ORDER BY created_at DESC 
         LIMIT 1`;

      const strategyResult = await pool.query(strategyQuery, [strategyId || propertyId]);
      
      if (strategyResult.rows.length === 0) {
        console.log(`Aucune stratégie active trouvée pour propriété ${propertyId}`);
        return;
      }

      const strategy = strategyResult.rows[0];
      const property = await this.getProperty(propertyId);
      
      if (!property) {
        throw new Error('Propriété introuvable');
      }

      // Calculer les prix pour les 90 prochains jours
      const daysToCalculate = 90;
      const startDate = new Date();
      
      for (let i = 0; i < daysToCalculate; i++) {
        const targetDate = new Date(startDate);
        targetDate.setDate(targetDate.getDate() + i);
        
        const optimizedPrice = await this.calculateOptimizedPrice(
          property,
          strategy,
          targetDate
        );

        // Mettre à jour le calendrier avec le nouveau prix
        await this.updateCalendarPrice(propertyId, targetDate, optimizedPrice);
      }

      console.log(`✅ Stratégie appliquée à propriété ${propertyId} pour ${daysToCalculate} jours`);
      return strategy;

    } catch (error) {
      console.error('Erreur application stratégie:', error);
      throw error;
    }
  }

  // Calculer le prix optimisé pour une date donnée
  async calculateOptimizedPrice(property, strategy, targetDate) {
    try {
      let basePrice = parseFloat(property.base_price);
      
      // Appliquer le multiplicateur de base
      let finalPrice = basePrice * parseFloat(strategy.base_multiplier);

      // Multiplicateur weekend
      const dayOfWeek = targetDate.getDay();
      if (dayOfWeek === 5 || dayOfWeek === 6) { // Vendredi, Samedi
        finalPrice *= parseFloat(strategy.weekend_multiplier);
      }

      // Multiplicateur jours fériés
      if (await this.isHoliday(targetDate)) {
        finalPrice *= parseFloat(strategy.holiday_multiplier);
      }

      // Ajustement selon le taux d'occupation
      const occupancyRate = await this.getOccupancyRateForDate(property.id, targetDate);
      const occupancyMultiplier = this.calculateOccupancyMultiplier(occupancyRate, strategy);
      finalPrice *= occupancyMultiplier;

      // Ajustement last-minute (moins de 7 jours)
      const daysUntilDate = Math.ceil((targetDate - new Date()) / (1000 * 60 * 60 * 24));
      if (daysUntilDate <= 7 && daysUntilDate > 0) {
        finalPrice *= parseFloat(strategy.last_minute_multiplier);
      }

      // Ajustement basé sur l'analyse de la concurrence
      const competitorAdjustment = await this.getCompetitorBasedAdjustment(property.id, targetDate);
      if (competitorAdjustment) {
        finalPrice *= competitorAdjustment;
      }

      // Ajustement saisonnier
      const seasonalMultiplier = this.getSeasonalMultiplier(targetDate);
      finalPrice *= seasonalMultiplier;

      // Ajustement selon la demande prédictive
      const demandMultiplier = await this.getPredictiveDemandMultiplier(property.id, targetDate);
      finalPrice *= demandMultiplier;

      // Arrondir au prix le plus proche (finissant par 0 ou 5)
      finalPrice = this.roundToNicePrice(finalPrice);

      // Appliquer des limites min/max
      const minPrice = basePrice * 0.6; // Pas moins de 60% du prix de base
      const maxPrice = basePrice * 3.0; // Pas plus de 300% du prix de base
      
      finalPrice = Math.max(minPrice, Math.min(maxPrice, finalPrice));

      return Math.round(finalPrice);

    } catch (error) {
      console.error('Erreur calcul prix optimisé:', error);
      return parseFloat(property.base_price);
    }
  }

  // Calculer le multiplicateur d'occupation
  calculateOccupancyMultiplier(occupancyRate, strategy) {
    const lowThreshold = parseFloat(strategy.occupancy_threshold_low);
    const highThreshold = parseFloat(strategy.occupancy_threshold_high);

    if (occupancyRate < lowThreshold) {
      return parseFloat(strategy.low_occupancy_discount);
    } else if (occupancyRate > highThreshold) {
      return parseFloat(strategy.high_occupancy_premium);
    }

    // Interpolation linéaire entre les seuils
    const ratio = (occupancyRate - lowThreshold) / (highThreshold - lowThreshold);
    const discountMultiplier = parseFloat(strategy.low_occupancy_discount);
    const premiumMultiplier = parseFloat(strategy.high_occupancy_premium);
    
    return discountMultiplier + (ratio * (premiumMultiplier - discountMultiplier));
  }

  // Obtenir un ajustement basé sur la concurrence
  async getCompetitorBasedAdjustment(propertyId, targetDate) {
    try {
      const competitors = await CompetitorAnalysisService.getLatestAnalysis(propertyId);
      
      if (competitors.length === 0) return 1.0;

      // Filtrer les concurrents pertinents (similarité > 70%)
      const relevantCompetitors = competitors.filter(c => 
        c.amenities_similarity_score > 70
      );

      if (relevantCompetitors.length === 0) return 1.0;

      // Calculer le prix médian des concurrents
      const competitorPrices = relevantCompetitors.map(c => parseFloat(c.price));
      competitorPrices.sort((a, b) => a - b);
      const medianPrice = competitorPrices[Math.floor(competitorPrices.length / 2)];

      // Récupérer le prix actuel de la propriété
      const property = await this.getProperty(propertyId);
      const currentPrice = parseFloat(property.base_price);

      // Si nos prix sont trop éloignés de la médiane, ajuster graduellement
      const priceDifference = (medianPrice - currentPrice) / currentPrice;
      
      if (Math.abs(priceDifference) > 0.20) { // Plus de 20% d'écart
        // Ajustement graduel vers la médiane (25% de l'écart)
        return 1 + (priceDifference * 0.25);
      }

      return 1.0;

    } catch (error) {
      console.error('Erreur ajustement concurrence:', error);
      return 1.0;
    }
  }

  // Obtenir le multiplicateur saisonnier
  getSeasonalMultiplier(date) {
    const month = date.getMonth() + 1; // 1-12
    
    // Saison haute (juin-août) : +15%
    if (month >= 6 && month <= 8) {
      return 1.15;
    }
    
    // Périodes de vacances scolaires
    if (month === 12 || month === 1 || month === 4 || month === 7) {
      return 1.10;
    }
    
    // Saison basse (janvier-février, novembre) : -10%
    if (month <= 2 || month === 11) {
      return 0.90;
    }

    return 1.0; // Saison normale
  }

  // Multiplicateur de demande prédictive basé sur l'historique
  async getPredictiveDemandMultiplier(propertyId, targetDate) {
    try {
      // Analyser les réservations de l'année précédente à la même période
      const lastYearDate = new Date(targetDate);
      lastYearDate.setFullYear(lastYearDate.getFullYear() - 1);
      
      const query = `
        SELECT COUNT(*) as reservation_count
        FROM reservations 
        WHERE property_id = $1 
          AND status = 'completed'
          AND check_in_date BETWEEN $2 AND $3
      `;

      const startRange = new Date(lastYearDate);
      startRange.setDate(startRange.getDate() - 7);
      const endRange = new Date(lastYearDate);
      endRange.setDate(endRange.getDate() + 7);

      const result = await pool.query(query, [
        propertyId,
        startRange.toISOString().split('T')[0],
        endRange.toISOString().split('T')[0]
      ]);

      const historicalDemand = parseInt(result.rows[0].reservation_count);
      
      // Ajuster selon la demande historique
      if (historicalDemand >= 3) return 1.10; // Forte demande historique
      if (historicalDemand >= 2) return 1.05; // Demande modérée
      if (historicalDemand <= 0) return 0.95; // Faible demande historique
      
      return 1.0;

    } catch (error) {
      console.error('Erreur demande prédictive:', error);
      return 1.0;
    }
  }

  // Arrondir à un prix "psychologique"
  roundToNicePrice(price) {
    if (price < 50) {
      return Math.round(price / 5) * 5; // Arrondir à 5€
    } else if (price < 100) {
      return Math.round(price / 10) * 10; // Arrondir à 10€
    } else {
      return Math.round(price / 25) * 25; // Arrondir à 25€
    }
  }

  // Mettre à jour toutes les propriétés
  async updateAllPropertiesPricing() {
    try {
      const properties = await this.getAllActiveProperties();
      
      for (const property of properties) {
        try {
          await this.applyPricingStrategy(property.id);
          await this.delay(1000); // Délai pour éviter la surcharge
        } catch (error) {
          console.error(`Erreur mise à jour prix propriété ${property.id}:`, error);
        }
      }

      console.log(`✅ Mise à jour des prix terminée pour ${properties.length} propriétés`);

    } catch (error) {
      console.error('Erreur mise à jour globale prix:', error);
    }
  }

  // Ajustements en temps réel basés sur l'activité récente
  async realTimeePricingAdjustments() {
    try {
      const properties = await this.getAllActiveProperties();
      
      for (const property of properties) {
        // Analyser l'activité récente (dernières 24h)
        const recentActivity = await this.analyzeRecentActivity(property.id);
        
        if (recentActivity.shouldAdjust) {
          const adjustmentFactor = recentActivity.adjustmentFactor;
          await this.applyTemporaryPriceAdjustment(property.id, adjustmentFactor);
        }
      }

    } catch (error) {
      console.error('Erreur ajustements temps réel:', error);
    }
  }

  // Analyser l'activité récente d'une propriété
  async analyzeRecentActivity(propertyId) {
    try {
      const query = `
        SELECT 
          COUNT(*) FILTER (WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours') as recent_reservations,
          COUNT(*) FILTER (WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours' AND status = 'cancelled') as recent_cancellations,
          AVG(total_price) as avg_price
        FROM reservations 
        WHERE property_id = $1 
          AND created_at >= CURRENT_TIMESTAMP - INTERVAL '7 days'
      `;

      const result = await pool.query(query, [propertyId]);
      const stats = result.rows[0];

      const recentReservations = parseInt(stats.recent_reservations);
      const recentCancellations = parseInt(stats.recent_cancellations);

      let shouldAdjust = false;
      let adjustmentFactor = 1.0;

      // Forte demande récente -> augmenter les prix
      if (recentReservations >= 2) {
        shouldAdjust = true;
        adjustmentFactor = 1.05; // Augmentation de 5%
      }

      // Beaucoup d'annulations -> réduire les prix
      if (recentCancellations >= 2) {
        shouldAdjust = true;
        adjustmentFactor = 0.95; // Réduction de 5%
      }

      return { shouldAdjust, adjustmentFactor };

    } catch (error) {
      console.error('Erreur analyse activité récente:', error);
      return { shouldAdjust: false, adjustmentFactor: 1.0 };
    }
  }

  // Appliquer un ajustement temporaire de prix
  async applyTemporaryPriceAdjustment(propertyId, adjustmentFactor) {
    try {
      // Ajuster les prix pour les 7 prochains jours
      for (let i = 0; i < 7; i++) {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + i);
        
        const currentPriceQuery = `
          SELECT COALESCE(price_override, (SELECT base_price FROM properties WHERE id = $1)) as current_price
          FROM availability_calendar 
          WHERE property_id = $1 AND date = $2
        `;
        
        const currentPriceResult = await pool.query(currentPriceQuery, [
          propertyId, 
          targetDate.toISOString().split('T')[0]
        ]);

        if (currentPriceResult.rows.length > 0) {
          const currentPrice = parseFloat(currentPriceResult.rows[0].current_price);
          const newPrice = Math.round(currentPrice * adjustmentFactor);
          
          await this.updateCalendarPrice(propertyId, targetDate, newPrice);
        }
      }

      console.log(`🔄 Ajustement temporaire appliqué à propriété ${propertyId} (${adjustmentFactor}x)`);

    } catch (error) {
      console.error('Erreur ajustement temporaire:', error);
    }
  }

  // Optimisation hebdomadaire des stratégies
  async weeklyPricingOptimization() {
    try {
      const properties = await this.getAllActiveProperties();
      
      for (const property of properties) {
        // Analyser les performances de la semaine passée
        const performance = await this.analyzeWeeklyPerformance(property.id);
        
        // Ajuster la stratégie si nécessaire
        if (performance.needsOptimization) {
          await this.optimizePricingStrategy(property.id, performance);
        }
      }

    } catch (error) {
      console.error('Erreur optimisation hebdomadaire:', error);
    }
  }

  // Utilitaires
  async getProperty(id) {
    const query = 'SELECT * FROM properties WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  async getAllActiveProperties() {
    const query = 'SELECT * FROM properties ORDER BY id';
    const result = await pool.query(query);
    return result.rows;
  }

  async getOccupancyRateForDate(propertyId, date, daysBefore = 15, daysAfter = 15) {
    const startDate = new Date(date);
    startDate.setDate(startDate.getDate() - daysBefore);
    const endDate = new Date(date);
    endDate.setDate(endDate.getDate() + daysAfter);

    const query = `
      SELECT 
        COUNT(*) as total_days,
        COUNT(*) FILTER (WHERE ac.is_available = false OR r.id IS NOT NULL) as occupied_days
      FROM generate_series($2::date, $3::date, '1 day') as date_series
      LEFT JOIN availability_calendar ac ON ac.property_id = $1 AND ac.date = date_series
      LEFT JOIN reservations r ON r.property_id = $1 
        AND r.status = 'confirmed'
        AND date_series BETWEEN r.check_in_date AND r.check_out_date - INTERVAL '1 day'
    `;

    const result = await pool.query(query, [
      propertyId,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    ]);

    const { total_days, occupied_days } = result.rows[0];
    return total_days > 0 ? Math.round((occupied_days / total_days) * 100) : 0;
  }

  async updateCalendarPrice(propertyId, date, price) {
    const query = `
      INSERT INTO availability_calendar (property_id, date, price_override)
      VALUES ($1, $2, $3)
      ON CONFLICT (property_id, date)
      DO UPDATE SET price_override = $3
    `;
    
    await pool.query(query, [propertyId, date.toISOString().split('T')[0], price]);
  }

  async isHoliday(date) {
    // Jours fériés français fixes et variables
    const holidays = [
      '01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'
    ];
    
    const monthDay = date.toISOString().substr(5, 5);
    return holidays.includes(monthDay);
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // API publique
  async enableDynamicPricing(propertyId, strategy = {}) {
    return await this.createPricingStrategy(propertyId, {
      date_from: new Date().toISOString().split('T')[0],
      date_to: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      ...strategy,
      enabled: true
    });
  }

  async disableDynamicPricing(propertyId) {
    // Remettre les prix de base
    const property = await this.getProperty(propertyId);
    if (!property) return;

    const query = `
      UPDATE availability_calendar 
      SET price_override = NULL 
      WHERE property_id = $1 AND date >= CURRENT_DATE
    `;
    
    await pool.query(query, [propertyId]);
    console.log(`❌ Prix dynamiques désactivés pour propriété ${propertyId}`);
  }

  async getPricingStrategy(propertyId) {
    const query = `
      SELECT * FROM dynamic_pricing 
      WHERE property_id = $1 
      ORDER BY created_at DESC 
      LIMIT 1
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows[0];
  }

  async forcePriceUpdate(propertyId) {
    console.log(`🔄 Mise à jour forcée des prix pour propriété ${propertyId}`);
    return await this.applyPricingStrategy(propertyId);
  }
}

module.exports = new DynamicPricingService();