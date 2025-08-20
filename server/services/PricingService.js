const pool = require('../config/database');

class PricingService {
  // Calculer le prix total pour une réservation
  async calculatePrice(propertyId, checkInDate, checkOutDate, numberOfGuests = 1) {
    try {
      const property = await this.getProperty(propertyId);
      if (!property) {
        throw new Error('Propriété non trouvée');
      }

      const checkIn = new Date(checkInDate);
      const checkOut = new Date(checkOutDate);
      const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));

      if (nights <= 0) {
        throw new Error('Nombre de nuits invalide');
      }

      // Récupérer les tarifs dynamiques pour la période
      const dynamicPricing = await this.getDynamicPricing(propertyId, checkInDate, checkOutDate);
      
      let totalNightPrice = 0;
      const dailyPrices = [];

      // Calculer le prix pour chaque nuit
      for (let i = 0; i < nights; i++) {
        const currentDate = new Date(checkIn);
        currentDate.setDate(currentDate.getDate() + i);
        
        const nightPrice = await this.calculateNightPrice(
          property, 
          currentDate, 
          dynamicPricing,
          numberOfGuests
        );
        
        totalNightPrice += nightPrice;
        dailyPrices.push({
          date: currentDate.toISOString().split('T')[0],
          price: nightPrice
        });
      }

      // Calculer les frais supplémentaires
      const cleaningFee = parseFloat(property.cleaning_fee) || 0;
      const serviceFee = this.calculateServiceFee(totalNightPrice);
      const taxes = this.calculateTaxes(totalNightPrice + cleaningFee + serviceFee);

      const subtotal = totalNightPrice + cleaningFee;
      const total = subtotal + serviceFee + taxes;

      // Appliquer les réductions selon la durée du séjour
      const discount = this.calculateStayDiscount(nights, subtotal);

      return {
        nights,
        base_price_per_night: parseFloat(property.base_price),
        nightly_prices: dailyPrices,
        subtotal: Math.round((subtotal - discount) * 100) / 100,
        cleaning_fee: Math.round(cleaningFee * 100) / 100,
        service_fee: Math.round(serviceFee * 100) / 100,
        taxes: Math.round(taxes * 100) / 100,
        discount: Math.round(discount * 100) / 100,
        total: Math.round((total - discount) * 100) / 100,
        price_breakdown: {
          accommodation: Math.round((totalNightPrice - discount) * 100) / 100,
          fees: Math.round((cleaningFee + serviceFee) * 100) / 100,
          taxes: Math.round(taxes * 100) / 100
        }
      };

    } catch (error) {
      console.error('Erreur calcul prix:', error);
      throw error;
    }
  }

  // Calculer le prix pour une nuit spécifique
  async calculateNightPrice(property, date, dynamicPricing, numberOfGuests) {
    let basePrice = parseFloat(property.base_price);
    
    // Vérifier s'il y a un prix spécifique pour cette date
    const priceOverride = await this.getPriceOverride(property.id, date);
    if (priceOverride) {
      basePrice = parseFloat(priceOverride);
    }

    // Appliquer les multiplicateurs de tarification dynamique
    let finalPrice = basePrice;

    if (dynamicPricing) {
      // Multiplicateur de base
      finalPrice *= parseFloat(dynamicPricing.base_multiplier) || 1;

      // Multiplicateur weekend (vendredi, samedi)
      const dayOfWeek = date.getDay();
      if (dayOfWeek === 5 || dayOfWeek === 6) {
        finalPrice *= parseFloat(dynamicPricing.weekend_multiplier) || 1.2;
      }

      // Multiplicateur jour férié
      if (await this.isHoliday(date)) {
        finalPrice *= parseFloat(dynamicPricing.holiday_multiplier) || 1.5;
      }

      // Ajustement selon le taux d'occupation
      const occupancyMultiplier = await this.getOccupancyMultiplier(
        property.id, 
        date, 
        dynamicPricing
      );
      finalPrice *= occupancyMultiplier;
    }

    // Supplément pour invités supplémentaires (au-delà de 2)
    if (numberOfGuests > 2) {
      const extraGuestFee = 15; // 15€ par invité supplémentaire par nuit
      finalPrice += (numberOfGuests - 2) * extraGuestFee;
    }

    return Math.round(finalPrice * 100) / 100;
  }

  // Calculer les frais de service (3% du prix des nuits)
  calculateServiceFee(nightsTotal) {
    return Math.round(nightsTotal * 0.03 * 100) / 100;
  }

  // Calculer les taxes (TVA 10% sur l'hébergement en France)
  calculateTaxes(subtotal) {
    return Math.round(subtotal * 0.10 * 100) / 100;
  }

  // Calculer la réduction selon la durée du séjour
  calculateStayDiscount(nights, subtotal) {
    let discountRate = 0;

    if (nights >= 28) {
      discountRate = 0.20; // 20% de réduction pour un mois ou plus
    } else if (nights >= 7) {
      discountRate = 0.10; // 10% de réduction pour une semaine ou plus
    }

    return Math.round(subtotal * discountRate * 100) / 100;
  }

  // Obtenir le multiplicateur selon le taux d'occupation
  async getOccupancyMultiplier(propertyId, date, dynamicPricing) {
    const occupancyRate = await this.getOccupancyRateForPeriod(propertyId, date);
    
    const lowThreshold = parseFloat(dynamicPricing.occupancy_threshold_low) || 30;
    const highThreshold = parseFloat(dynamicPricing.occupancy_threshold_high) || 80;

    if (occupancyRate < lowThreshold) {
      return parseFloat(dynamicPricing.low_occupancy_discount) || 0.9;
    } else if (occupancyRate > highThreshold) {
      return parseFloat(dynamicPricing.high_occupancy_premium) || 1.1;
    }

    return 1.0; // Pas d'ajustement
  }

  // Calculer le taux d'occupation pour une période autour d'une date
  async getOccupancyRateForPeriod(propertyId, centerDate, daysBefore = 15, daysAfter = 15) {
    const startDate = new Date(centerDate);
    startDate.setDate(startDate.getDate() - daysBefore);
    
    const endDate = new Date(centerDate);
    endDate.setDate(endDate.getDate() + daysAfter);

    const query = `
      SELECT 
        COUNT(*) as total_days,
        COUNT(*) FILTER (
          WHERE ac.is_available = false 
          OR r.id IS NOT NULL
        ) as occupied_days
      FROM generate_series($2::date, $3::date, '1 day') as date
      LEFT JOIN availability_calendar ac ON ac.property_id = $1 AND ac.date = date
      LEFT JOIN reservations r ON r.property_id = $1 
        AND r.status = 'confirmed'
        AND date BETWEEN r.check_in_date AND r.check_out_date - INTERVAL '1 day'
    `;

    const result = await pool.query(query, [
      propertyId, 
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    ]);

    const { total_days, occupied_days } = result.rows[0];
    return total_days > 0 ? Math.round((occupied_days / total_days) * 100) : 0;
  }

  // Méthodes utilitaires
  async getProperty(id) {
    const query = 'SELECT * FROM properties WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  async getDynamicPricing(propertyId, startDate, endDate) {
    const query = `
      SELECT * FROM dynamic_pricing 
      WHERE property_id = $1 
        AND date_from <= $2 
        AND date_to >= $3
      ORDER BY created_at DESC 
      LIMIT 1
    `;
    const result = await pool.query(query, [propertyId, endDate, startDate]);
    return result.rows[0];
  }

  async getPriceOverride(propertyId, date) {
    const query = `
      SELECT price_override 
      FROM availability_calendar 
      WHERE property_id = $1 AND date = $2
    `;
    const result = await pool.query(query, [propertyId, date.toISOString().split('T')[0]]);
    return result.rows[0]?.price_override;
  }

  async isHoliday(date) {
    // Jours fériés français fixes
    const holidays = [
      '01-01', // Nouvel An
      '05-01', // Fête du Travail
      '05-08', // Victoire 1945
      '07-14', // Fête Nationale
      '08-15', // Assomption
      '11-01', // Toussaint
      '11-11', // Armistice
      '12-25'  // Noël
    ];

    const monthDay = date.toISOString().substr(5, 5);
    return holidays.includes(monthDay);
  }

  // Optimisation tarifaire basée sur la concurrence
  async optimizePricing(propertyId, targetDate) {
    try {
      // Récupérer l'analyse de la concurrence
      const competitors = await this.getCompetitorPrices(propertyId, targetDate);
      
      if (competitors.length === 0) {
        return null; // Pas de données concurrentielles
      }

      const property = await this.getProperty(propertyId);
      const currentPrice = parseFloat(property.base_price);

      // Calculer le prix médian de la concurrence
      const competitorPrices = competitors
        .map(c => parseFloat(c.price))
        .filter(p => p > 0)
        .sort((a, b) => a - b);

      if (competitorPrices.length === 0) {
        return null;
      }

      const medianPrice = competitorPrices[Math.floor(competitorPrices.length / 2)];
      const avgSimilarityScore = competitors.reduce((sum, c) => 
        sum + parseFloat(c.amenities_similarity_score), 0) / competitors.length;

      // Ajuster selon le score de similarité
      let recommendedPrice = medianPrice;
      
      if (avgSimilarityScore > 80) {
        // Propriété très similaire - prix compétitif
        recommendedPrice = medianPrice * 0.95;
      } else if (avgSimilarityScore > 60) {
        // Propriété moyennement similaire
        recommendedPrice = medianPrice * 0.98;
      } else {
        // Propriété différente - peut justifier un prix plus élevé
        recommendedPrice = medianPrice * 1.02;
      }

      return {
        current_price: currentPrice,
        recommended_price: Math.round(recommendedPrice * 100) / 100,
        competitor_median: medianPrice,
        similarity_score: avgSimilarityScore,
        competitors_analyzed: competitors.length,
        price_adjustment: Math.round((recommendedPrice - currentPrice) * 100) / 100
      };

    } catch (error) {
      console.error('Erreur optimisation prix:', error);
      return null;
    }
  }

  async getCompetitorPrices(propertyId, targetDate) {
    // Récupérer les prix des concurrents pour une date donnée
    // Cette méthode serait alimentée par le scraping de concurrence
    const query = `
      SELECT * FROM competitor_analysis 
      WHERE property_id = $1 
        AND scraped_at >= CURRENT_DATE - INTERVAL '7 days'
        AND price > 0
      ORDER BY amenities_similarity_score DESC, distance_km ASC
      LIMIT 10
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows;
  }

  // Calculer le prix optimal pour maximiser le RevPAR (Revenue Per Available Room)
  async calculateOptimalRevPAR(propertyId, targetDate) {
    const occupancyRate = await this.getOccupancyRateForPeriod(propertyId, targetDate, 30, 0);
    const property = await this.getProperty(propertyId);
    const currentPrice = parseFloat(property.base_price);

    // Modèle simple d'élasticité-prix
    // Plus le prix augmente, plus la demande (occupation) diminue
    const priceElasticity = -1.2; // Élasticité prix de la demande

    const priceScenarios = [];
    
    for (let priceMultiplier = 0.7; priceMultiplier <= 1.5; priceMultiplier += 0.1) {
      const testPrice = currentPrice * priceMultiplier;
      const priceChange = (testPrice - currentPrice) / currentPrice;
      const demandChange = priceChange * priceElasticity;
      const projectedOccupancy = Math.max(0, Math.min(100, occupancyRate + (demandChange * 100)));
      const revPAR = (testPrice * projectedOccupancy / 100);
      
      priceScenarios.push({
        price: Math.round(testPrice * 100) / 100,
        projected_occupancy: Math.round(projectedOccupancy * 100) / 100,
        revpar: Math.round(revPAR * 100) / 100
      });
    }

    // Trouver le scénario avec le meilleur RevPAR
    const optimalScenario = priceScenarios.reduce((best, current) => 
      current.revpar > best.revpar ? current : best
    );

    return {
      current_price: currentPrice,
      current_occupancy: occupancyRate,
      current_revpar: Math.round((currentPrice * occupancyRate / 100) * 100) / 100,
      optimal_scenario: optimalScenario,
      all_scenarios: priceScenarios
    };
  }
}

module.exports = new PricingService();