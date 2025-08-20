// Configuration de base de données simplifiée pour la démo
// En mode démo, nous utilisons des données en mémoire

let mockDatabase = {
  properties: [
    {
      id: 1,
      name: "Villa Exceptionnelle - 16 Personnes",
      description: "Découvrez cette villa exceptionnelle pouvant accueillir jusqu'à 16 personnes, parfaite pour vos séjours en groupe, réunions de famille ou événements spéciaux.",
      address: "France • Vue panoramique • Piscine privée",
      max_guests: 16,
      bedrooms: 8,
      bathrooms: 6,
      base_price: 150,
      cleaning_fee: 80,
      security_deposit: 500,
      amenities: ["piscine", "wifi", "parking", "climatisation", "jardin", "bbq"],
      created_at: new Date().toISOString()
    }
  ],
  reservations: [],
  availability_calendar: [],
  competitor_analysis: [
    {
      id: 1,
      property_id: 1,
      competitor_listing_id: "airbnb_123456",
      platform: "airbnb",
      competitor_name: "Villa moderne avec piscine - 14 personnes",
      distance_km: 2.3,
      max_guests: 14,
      bedrooms: 7,
      price: 180,
      rating: 4.8,
      review_count: 127,
      amenities_similarity_score: 85,
      scraped_at: new Date().toISOString()
    },
    {
      id: 2,
      property_id: 1,
      competitor_listing_id: "booking_456789",
      platform: "booking",
      competitor_name: "Appartement avec piscine - 15 personnes",
      distance_km: 3.2,
      max_guests: 15,
      bedrooms: 7,
      price: 175,
      rating: 8.7,
      review_count: 234,
      amenities_similarity_score: 82,
      scraped_at: new Date().toISOString()
    }
  ]
};

// Simuler les méthodes de base de données
const mockPool = {
  query: async (queryText, params = []) => {
    console.log('🟡 DEMO MODE - Mock DB Query:', queryText.substring(0, 100) + '...');
    
    // Simuler différents types de requêtes
    if (queryText.includes('SELECT') && queryText.includes('properties')) {
      return { rows: mockDatabase.properties };
    }
    
    if (queryText.includes('SELECT') && queryText.includes('reservations')) {
      return { rows: mockDatabase.reservations };
    }
    
    if (queryText.includes('SELECT') && queryText.includes('competitor_analysis')) {
      return { rows: mockDatabase.competitor_analysis };
    }
    
    if (queryText.includes('INSERT INTO reservations')) {
      const newReservation = {
        id: Date.now(),
        property_id: params[0] || 1,
        guest_name: params[1] || 'Invité Demo',
        guest_email: params[2] || 'demo@example.com',
        guest_phone: params[3] || '06 12 34 56 78',
        check_in_date: params[4] || new Date().toISOString().split('T')[0],
        check_out_date: params[5] || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        number_of_guests: params[6] || 4,
        total_price: params[7] || 1050,
        platform: params[8] || 'direct',
        status: 'pending',
        payment_status: 'pending',
        created_at: new Date().toISOString()
      };
      mockDatabase.reservations.push(newReservation);
      return { rows: [newReservation] };
    }
    
    // Retour par défaut
    return { rows: [] };
  },
  
  connect: (callback) => {
    if (callback) {
      callback(null, { release: () => {} }, () => {});
    }
  },
  
  end: () => Promise.resolve()
};

console.log('🟡 DEMO MODE: Using mock database instead of PostgreSQL');
console.log('🔗 To use real PostgreSQL, configure DATABASE_URL in .env');

module.exports = mockPool;