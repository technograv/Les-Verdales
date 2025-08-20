const axios = require('axios');
const cheerio = require('cheerio');
const pool = require('../config/database');

class CompetitorAnalysisService {
  constructor() {
    this.scrapers = {
      airbnb: this.scrapeAirbnbListing ? this.scrapeAirbnbListing.bind(this) : null,
      booking: this.scrapeBookingListing ? this.scrapeBookingListing.bind(this) : null,
      vrbo: this.scrapeVrboListing ? this.scrapeVrboListing.bind(this) : null
    };
    
    // Headers pour éviter la détection de bot
    this.headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
      'Accept-Encoding': 'gzip, deflate',
      'DNT': '1',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
    };
    
    this.delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  }

  // Analyser la concurrence pour une propriété
  async analyzeCompetitors(propertyId, radius = 10, maxResults = 20) {
    try {
      console.log(`🔍 Analyse concurrentielle pour propriété ${propertyId}`);
      
      const property = await this.getProperty(propertyId);
      if (!property) {
        throw new Error('Propriété introuvable');
      }

      // Rechercher les concurrents sur différentes plateformes
      const competitors = [];
      
      // Airbnb
      const airbnbCompetitors = await this.findAirbnbCompetitors(property, radius, Math.ceil(maxResults / 3));
      competitors.push(...airbnbCompetitors);

      // Booking.com
      const bookingCompetitors = await this.findBookingCompetitors(property, radius, Math.ceil(maxResults / 3));
      competitors.push(...bookingCompetitors);

      // VRBO
      const vrboCompetitors = await this.findVrboCompetitors(property, radius, Math.ceil(maxResults / 3));
      competitors.push(...vrboCompetitors);

      // Sauvegarder les résultats
      await this.saveCompetitorData(propertyId, competitors);

      console.log(`✅ Analyse terminée: ${competitors.length} concurrents trouvés`);
      
      return {
        property_id: propertyId,
        competitors_found: competitors.length,
        competitors: competitors,
        analysis_date: new Date().toISOString(),
        recommendations: await this.generatePricingRecommendations(propertyId, competitors)
      };

    } catch (error) {
      console.error('Erreur analyse concurrentielle:', error);
      throw error;
    }
  }

  // Rechercher des concurrents sur Airbnb
  async findAirbnbCompetitors(property, radius, limit) {
    try {
      // Simulation de recherche Airbnb - en réalité nécessiterait une API ou scraping
      // Pour le moment, utilisons des données simulées
      
      const simulatedCompetitors = [
        {
          listing_id: 'airbnb_123456',
          platform: 'airbnb',
          name: 'Villa moderne avec piscine - 14 personnes',
          max_guests: 14,
          bedrooms: 7,
          price: 180,
          distance_km: 2.3,
          rating: 4.8,
          review_count: 127,
          amenities: ['piscine', 'wifi', 'parking', 'climatisation', 'jardin'],
          url: 'https://airbnb.com/rooms/123456'
        },
        {
          listing_id: 'airbnb_789012',
          platform: 'airbnb',
          name: 'Maison de famille - 16 personnes',
          max_guests: 16,
          bedrooms: 8,
          price: 165,
          distance_km: 4.1,
          rating: 4.6,
          review_count: 89,
          amenities: ['piscine', 'wifi', 'parking', 'bbq', 'terrasse'],
          url: 'https://airbnb.com/rooms/789012'
        },
        {
          listing_id: 'airbnb_345678',
          platform: 'airbnb',
          name: 'Villa de prestige avec vue - 12 personnes',
          max_guests: 12,
          bedrooms: 6,
          price: 220,
          distance_km: 1.8,
          rating: 4.9,
          review_count: 156,
          amenities: ['piscine', 'wifi', 'parking', 'climatisation', 'vue', 'luxe'],
          url: 'https://airbnb.com/rooms/345678'
        }
      ];

      // Calculer le score de similarité pour chaque concurrent
      return simulatedCompetitors.map(competitor => ({
        ...competitor,
        amenities_similarity_score: this.calculateSimilarityScore(property, competitor)
      })).slice(0, limit);

    } catch (error) {
      console.error('Erreur recherche Airbnb:', error);
      return [];
    }
  }

  // Rechercher des concurrents sur Booking.com
  async findBookingCompetitors(property, radius, limit) {
    try {
      // Simulation de données Booking.com
      const simulatedCompetitors = [
        {
          listing_id: 'booking_456789',
          platform: 'booking',
          name: 'Appartement avec piscine - 15 personnes',
          max_guests: 15,
          bedrooms: 7,
          price: 175,
          distance_km: 3.2,
          rating: 8.7,
          review_count: 234,
          amenities: ['piscine', 'wifi', 'parking', 'cuisine'],
          url: 'https://booking.com/hotel/fr/456789'
        },
        {
          listing_id: 'booking_123789',
          platform: 'booking',
          name: 'Villa familiale spacieuse - 16 personnes',
          max_guests: 16,
          bedrooms: 8,
          price: 190,
          distance_km: 5.7,
          rating: 8.9,
          review_count: 167,
          amenities: ['piscine', 'wifi', 'parking', 'climatisation', 'jardin'],
          url: 'https://booking.com/hotel/fr/123789'
        }
      ];

      return simulatedCompetitors.map(competitor => ({
        ...competitor,
        amenities_similarity_score: this.calculateSimilarityScore(property, competitor)
      })).slice(0, limit);

    } catch (error) {
      console.error('Erreur recherche Booking:', error);
      return [];
    }
  }

  // Rechercher des concurrents sur VRBO
  async findVrboCompetitors(property, radius, limit) {
    try {
      // Simulation de données VRBO
      const simulatedCompetitors = [
        {
          listing_id: 'vrbo_987654',
          platform: 'vrbo',
          name: 'Grande maison avec piscine - 14 personnes',
          max_guests: 14,
          bedrooms: 7,
          price: 195,
          distance_km: 2.9,
          rating: 4.7,
          review_count: 98,
          amenities: ['piscine', 'wifi', 'parking', 'bbq'],
          url: 'https://vrbo.com/fr/987654'
        }
      ];

      return simulatedCompetitors.map(competitor => ({
        ...competitor,
        amenities_similarity_score: this.calculateSimilarityScore(property, competitor)
      })).slice(0, limit);

    } catch (error) {
      console.error('Erreur recherche VRBO:', error);
      return [];
    }
  }

  // Calculer le score de similarité entre une propriété et un concurrent
  calculateSimilarityScore(property, competitor) {
    let score = 0;
    let factors = 0;

    // Similarité du nombre d'invités (40%)
    const guestDiff = Math.abs(property.max_guests - competitor.max_guests);
    const guestScore = Math.max(0, 1 - (guestDiff / property.max_guests)) * 40;
    score += guestScore;
    factors++;

    // Similarité du nombre de chambres (30%)
    const bedroomDiff = Math.abs(property.bedrooms - competitor.bedrooms);
    const bedroomScore = Math.max(0, 1 - (bedroomDiff / property.bedrooms)) * 30;
    score += bedroomScore;
    factors++;

    // Distance (20% - plus proche = plus similaire pour la concurrence)
    const distanceScore = Math.max(0, (10 - Math.min(competitor.distance_km, 10)) / 10) * 20;
    score += distanceScore;
    factors++;

    // Équipements communs (10%)
    if (property.amenities && competitor.amenities) {
      const propertyAmenities = Array.isArray(property.amenities) ? property.amenities : [];
      const competitorAmenities = Array.isArray(competitor.amenities) ? competitor.amenities : [];
      
      const commonAmenities = propertyAmenities.filter(amenity => 
        competitorAmenities.includes(amenity)
      );
      const amenityScore = (commonAmenities.length / Math.max(propertyAmenities.length, 1)) * 10;
      score += amenityScore;
      factors++;
    }

    return Math.round(score);
  }

  // Sauvegarder les données de concurrence
  async saveCompetitorData(propertyId, competitors) {
    try {
      // Nettoyer les anciennes données (plus de 7 jours)
      await pool.query(
        'DELETE FROM competitor_analysis WHERE property_id = $1 AND scraped_at < CURRENT_DATE - INTERVAL \'7 days\'',
        [propertyId]
      );

      // Insérer les nouvelles données
      for (const competitor of competitors) {
        await pool.query(`
          INSERT INTO competitor_analysis (
            property_id, competitor_listing_id, platform, competitor_name,
            distance_km, max_guests, bedrooms, price, rating, review_count,
            amenities_similarity_score
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT (property_id, competitor_listing_id, platform) 
          DO UPDATE SET
            competitor_name = $4,
            distance_km = $5,
            price = $8,
            rating = $9,
            review_count = $10,
            amenities_similarity_score = $11,
            scraped_at = CURRENT_TIMESTAMP
        `, [
          propertyId,
          competitor.listing_id,
          competitor.platform,
          competitor.name,
          competitor.distance_km,
          competitor.max_guests,
          competitor.bedrooms,
          competitor.price,
          competitor.rating,
          competitor.review_count,
          competitor.amenities_similarity_score
        ]);
      }

      console.log(`✅ Sauvegarde de ${competitors.length} concurrents terminée`);
    } catch (error) {
      console.error('Erreur sauvegarde concurrents:', error);
      throw error;
    }
  }

  // Générer des recommandations de prix basées sur l'analyse
  async generatePricingRecommendations(propertyId, competitors) {
    try {
      if (!competitors || competitors.length === 0) {
        return null;
      }

      const property = await this.getProperty(propertyId);
      const currentPrice = parseFloat(property.base_price);

      // Filtrer les concurrents les plus similaires (score > 60)
      const relevantCompetitors = competitors
        .filter(c => c.amenities_similarity_score > 60)
        .sort((a, b) => b.amenities_similarity_score - a.amenities_similarity_score);

      if (relevantCompetitors.length === 0) {
        return null;
      }

      // Calculer les prix de référence
      const prices = relevantCompetitors.map(c => c.price);
      const avgPrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
      const medianPrice = prices.sort((a, b) => a - b)[Math.floor(prices.length / 2)];
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);

      // Calculer le positionnement recommandé
      let recommendedPrice = medianPrice;
      
      // Ajustements basés sur la qualité relative
      const avgRating = relevantCompetitors.reduce((sum, c) => sum + c.rating, 0) / relevantCompetitors.length;
      const propertyRatingEstimate = 4.8; // À récupérer des vraies données
      
      if (propertyRatingEstimate > avgRating) {
        recommendedPrice *= 1.05; // Premium de 5% si mieux noté
      } else if (propertyRatingEstimate < avgRating) {
        recommendedPrice *= 0.95; // Réduction de 5% si moins bien noté
      }

      // Stratégies de prix
      const strategies = {
        competitive: Math.round(medianPrice * 0.95), // 5% sous la médiane
        market: Math.round(medianPrice), // Prix médian
        premium: Math.round(medianPrice * 1.10), // 10% au-dessus de la médiane
        aggressive: Math.round(minPrice * 0.95) // Sous le minimum
      };

      return {
        current_price: currentPrice,
        market_analysis: {
          average_price: Math.round(avgPrice),
          median_price: Math.round(medianPrice),
          min_price: minPrice,
          max_price: maxPrice,
          competitors_analyzed: relevantCompetitors.length
        },
        recommended_price: Math.round(recommendedPrice),
        price_difference: Math.round(recommendedPrice - currentPrice),
        price_difference_percent: Math.round(((recommendedPrice - currentPrice) / currentPrice) * 100),
        pricing_strategies: strategies,
        market_position: this.getMarketPosition(currentPrice, minPrice, maxPrice, medianPrice),
        recommendations: this.generateRecommendationText(currentPrice, recommendedPrice, strategies)
      };

    } catch (error) {
      console.error('Erreur génération recommandations:', error);
      return null;
    }
  }

  // Déterminer la position sur le marché
  getMarketPosition(currentPrice, minPrice, maxPrice, medianPrice) {
    const position = (currentPrice - minPrice) / (maxPrice - minPrice);
    
    if (position < 0.33) return 'low_cost';
    if (position < 0.66) return 'middle_market';
    return 'premium';
  }

  // Générer du texte de recommandations
  generateRecommendationText(currentPrice, recommendedPrice, strategies) {
    const recommendations = [];
    
    const difference = recommendedPrice - currentPrice;
    const percentDiff = Math.round((difference / currentPrice) * 100);

    if (Math.abs(percentDiff) < 5) {
      recommendations.push('Votre prix actuel est bien positionné sur le marché');
    } else if (difference > 0) {
      recommendations.push(`Vous pourriez augmenter vos prix de ${percentDiff}% pour maximiser vos revenus`);
      recommendations.push(`Considérez la stratégie premium à ${strategies.premium}€/nuit`);
    } else {
      recommendations.push(`Une réduction de prix de ${Math.abs(percentDiff)}% pourrait améliorer votre taux d\'occupation`);
      recommendations.push(`La stratégie compétitive à ${strategies.competitive}€/nuit pourrait être efficace`);
    }

    recommendations.push(`Prix médian du marché: ${strategies.market}€/nuit`);
    
    return recommendations;
  }

  // Scraper Airbnb (exemple - nécessiterait adaptation selon changements du site)
  async scrapeAirbnbListing(url) {
    try {
      await this.delay(1000 + Math.random() * 2000); // Délai aléatoire
      
      const response = await axios.get(url, { 
        headers: this.headers,
        timeout: 10000
      });
      
      const $ = cheerio.load(response.data);
      
      // Extraction des données (à adapter selon la structure réelle)
      const title = $('h1').first().text().trim();
      const price = this.extractPriceFromText($('span[data-testid="price-breakdown"]').text());
      const rating = parseFloat($('span[data-testid="rating-value"]').text());
      
      return {
        title,
        price,
        rating,
        // Autres données...
      };
      
    } catch (error) {
      console.error('Erreur scraping Airbnb:', error.message);
      return null;
    }
  }

  // Utilitaires
  extractPriceFromText(text) {
    const match = text.match(/(\d+)[€$]/);
    return match ? parseInt(match[1]) : null;
  }

  async getProperty(id) {
    const query = 'SELECT * FROM properties WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // API publique pour déclencher l'analyse
  async runAnalysis(propertyId) {
    console.log(`🚀 Démarrage analyse concurrentielle pour propriété ${propertyId}`);
    return await this.analyzeCompetitors(propertyId);
  }

  // Obtenir les dernières données de concurrence
  async getLatestAnalysis(propertyId) {
    const query = `
      SELECT * FROM competitor_analysis 
      WHERE property_id = $1 
        AND scraped_at >= CURRENT_DATE - INTERVAL '7 days'
      ORDER BY amenities_similarity_score DESC, scraped_at DESC
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows;
  }

  // Programmer une analyse automatique
  scheduleAutoAnalysis(propertyId, intervalHours = 24) {
    setInterval(async () => {
      try {
        console.log(`⏰ Analyse programmée pour propriété ${propertyId}`);
        await this.runAnalysis(propertyId);
      } catch (error) {
        console.error('Erreur analyse programmée:', error);
      }
    }, intervalHours * 60 * 60 * 1000);
  }
}

module.exports = new CompetitorAnalysisService();