// Configuration de base de données simplifiée pour la démo
// En mode démo, nous utilisons des données en mémoire

let mockDatabase = {
  properties: [
    {
      id: 1,
      name: "Les Verdales - Villa Exceptionnelle 16 Personnes",
      description: "Découvrez Les Verdales, magnifique villa avec piscine privée chauffée pouvant accueillir jusqu'à 16 personnes. Située dans un environnement calme et verdoyant, cette propriété d'exception dispose de 8 chambres spacieuses et 6 salles de bain. Parfaite pour vos séjours en groupe, réunions de famille ou événements spéciaux.",
      address: "Les Verdales, France • Vue panoramique • Piscine privée chauffée",
      max_guests: 16,
      bedrooms: 8,
      bathrooms: 6,
      base_price: 180,
      cleaning_fee: 100,
      security_deposit: 800,
      airbnb_listing_id: "1231269039769373410",
      ical_url: "https://www.airbnb.fr/calendar/ical/1231269039769373410.ics?s=1430744cd686bada7218df1a329c7b07",
      amenities: [
        "Piscine privée chauffée 12x6m",
        "Wi-Fi gratuit haut débit", 
        "Parking gratuit sécurisé (6 véhicules)",
        "Climatisation dans toutes les pièces",
        "Cuisine équipée électroménager haut de gamme",
        "Machine à café Nespresso",
        "2 lave-vaisselle professionnels",
        "Lave-linge et sèche-linge",
        "TV 75\" Netflix et chaînes satellite",
        "Terrasses aménagées multiples",
        "Jardin paysager 2000m²",
        "Barbecue et plancha",
        "Baby-foot et billard",
        "Système d'alarme et coffre-fort",
        "Éclairage piscine",
        "Matériel de piscine fourni",
        "Parasols et transats",
        "Vue panoramique dégagée",
        "Environnement calme sans vis-à-vis"
      ],
      created_at: new Date().toISOString(),
      last_sync_date: new Date().toISOString()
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
      // Support pour les réservations iCal avec plus de paramètres
      const newReservation = {
        id: Date.now(),
        property_id: params[0] || 1,
        external_id: params[1] || null,
        platform: params[2] || 'direct',
        check_in: params[3] || new Date().toISOString().split('T')[0],
        check_out: params[4] || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        guest_count: params[5] || 4,
        total_price: params[6] || 1050,
        status: params[7] || 'confirmed',
        guest_name: params[8] || 'Invité Airbnb',
        guest_email: params[9] || '',
        guest_phone: params[10] || '',
        booking_date: params[11] || new Date().toISOString(),
        notes: params[12] || '',
        sync_source: params[13] || 'manual',
        payment_status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      mockDatabase.reservations.push(newReservation);
      return { rows: [newReservation] };
    }
    
    if (queryText.includes('UPDATE reservations')) {
      // Support pour les mises à jour de réservations
      const reservationId = params[4]; // ID généralement en dernier paramètre pour UPDATE
      const reservationIndex = mockDatabase.reservations.findIndex(r => r.id == reservationId);
      if (reservationIndex !== -1) {
        mockDatabase.reservations[reservationIndex] = {
          ...mockDatabase.reservations[reservationIndex],
          check_in: params[0],
          check_out: params[1], 
          status: params[2],
          notes: params[3],
          updated_at: new Date().toISOString()
        };
        return { rows: [mockDatabase.reservations[reservationIndex]] };
      }
      return { rows: [] };
    }
    
    if (queryText.includes('SELECT') && queryText.includes('external_id')) {
      // Recherche par external_id pour éviter les doublons
      const externalId = params[1];
      const platform = params[2];
      const found = mockDatabase.reservations.find(r => 
        r.external_id === externalId && r.platform === platform
      );
      return { rows: found ? [found] : [] };
    }
    
    if (queryText.includes('UPDATE properties') && queryText.includes('last_sync_date')) {
      // Mise à jour de la date de sync
      const propertyIndex = mockDatabase.properties.findIndex(p => p.id == params[0]);
      if (propertyIndex !== -1) {
        mockDatabase.properties[propertyIndex].last_sync_date = new Date().toISOString();
      }
      return { rows: [] };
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