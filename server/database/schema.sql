-- Schema pour l'application d'optimisation Airbnb

-- Table des propriétés
CREATE TABLE properties (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    address TEXT NOT NULL,
    max_guests INTEGER NOT NULL,
    bedrooms INTEGER NOT NULL,
    bathrooms INTEGER NOT NULL,
    base_price DECIMAL(10,2) NOT NULL,
    cleaning_fee DECIMAL(10,2) DEFAULT 0,
    security_deposit DECIMAL(10,2) DEFAULT 0,
    airbnb_listing_id VARCHAR(100),
    booking_listing_id VARCHAR(100),
    vrbo_listing_id VARCHAR(100),
    amenities JSONB,
    photos JSONB,
    house_rules TEXT,
    check_in_time TIME DEFAULT '16:00',
    check_out_time TIME DEFAULT '11:00',
    minimum_stay INTEGER DEFAULT 1,
    maximum_stay INTEGER DEFAULT 365,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des réservations
CREATE TABLE reservations (
    id SERIAL PRIMARY KEY,
    property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
    guest_name VARCHAR(255) NOT NULL,
    guest_email VARCHAR(255) NOT NULL,
    guest_phone VARCHAR(50),
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    number_of_guests INTEGER NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    platform VARCHAR(50) DEFAULT 'direct', -- 'direct', 'airbnb', 'booking', 'vrbo'
    platform_reservation_id VARCHAR(100),
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'confirmed', 'cancelled', 'completed'
    payment_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'partial', 'paid', 'refunded'
    payment_intent_id VARCHAR(100), -- Pour Stripe
    special_requests TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table du calendrier de disponibilité
CREATE TABLE availability_calendar (
    id SERIAL PRIMARY KEY,
    property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    is_available BOOLEAN DEFAULT true,
    price_override DECIMAL(10,2), -- Prix spécifique pour cette date si différent du prix de base
    minimum_stay_override INTEGER, -- Séjour minimum pour cette date
    reason VARCHAR(255), -- 'maintenance', 'personal_use', 'blocked_manually'
    platform_sync_status JSONB, -- Status de sync avec chaque plateforme
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(property_id, date)
);

-- Table des tarifs dynamiques
CREATE TABLE dynamic_pricing (
    id SERIAL PRIMARY KEY,
    property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
    date_from DATE NOT NULL,
    date_to DATE NOT NULL,
    base_multiplier DECIMAL(5,3) DEFAULT 1.000, -- Multiplicateur du prix de base
    weekend_multiplier DECIMAL(5,3) DEFAULT 1.200,
    holiday_multiplier DECIMAL(5,3) DEFAULT 1.500,
    last_minute_multiplier DECIMAL(5,3) DEFAULT 0.800, -- Réduction last minute
    occupancy_threshold_low DECIMAL(5,2) DEFAULT 30.00, -- % occupation faible
    occupancy_threshold_high DECIMAL(5,2) DEFAULT 80.00, -- % occupation élevée
    low_occupancy_discount DECIMAL(5,3) DEFAULT 0.900,
    high_occupancy_premium DECIMAL(5,3) DEFAULT 1.100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table d'analyse de la concurrence
CREATE TABLE competitor_analysis (
    id SERIAL PRIMARY KEY,
    property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
    competitor_listing_id VARCHAR(100) NOT NULL,
    platform VARCHAR(50) NOT NULL,
    competitor_name VARCHAR(255),
    distance_km DECIMAL(5,2),
    max_guests INTEGER,
    bedrooms INTEGER,
    price DECIMAL(10,2),
    availability_30_days INTEGER, -- Nombre de jours disponibles sur 30
    rating DECIMAL(3,2),
    review_count INTEGER,
    amenities_similarity_score DECIMAL(5,2), -- Score de similarité 0-100
    scraped_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table des événements de synchronisation
CREATE TABLE sync_events (
    id SERIAL PRIMARY KEY,
    property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
    platform VARCHAR(50) NOT NULL,
    event_type VARCHAR(50) NOT NULL, -- 'reservation_created', 'calendar_updated', 'price_updated'
    event_data JSONB,
    sync_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'success', 'failed'
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP WITH TIME ZONE
);

-- Table des utilisateurs admin
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'owner', -- 'owner', 'manager', 'cleaner'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP WITH TIME ZONE
);

-- Table des notifications
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'new_reservation', 'cancellation', 'maintenance_due', 'price_alert'
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    priority VARCHAR(20) DEFAULT 'medium', -- 'low', 'medium', 'high', 'urgent'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index pour optimiser les performances
CREATE INDEX idx_reservations_property_dates ON reservations(property_id, check_in_date, check_out_date);
CREATE INDEX idx_availability_property_date ON availability_calendar(property_id, date);
CREATE INDEX idx_competitor_analysis_property ON competitor_analysis(property_id, scraped_at);
CREATE INDEX idx_sync_events_status ON sync_events(sync_status, created_at);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at);

-- Fonctions utiles
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour mise à jour automatique des timestamps
CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_reservations_updated_at BEFORE UPDATE ON reservations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();