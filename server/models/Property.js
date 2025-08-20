const pool = require('../config/database');

class Property {
  static async create(propertyData) {
    const {
      name, description, address, max_guests, bedrooms, bathrooms,
      base_price, cleaning_fee, security_deposit, airbnb_listing_id,
      booking_listing_id, vrbo_listing_id, amenities, photos,
      house_rules, check_in_time, check_out_time, minimum_stay, maximum_stay
    } = propertyData;

    const query = `
      INSERT INTO properties (
        name, description, address, max_guests, bedrooms, bathrooms,
        base_price, cleaning_fee, security_deposit, airbnb_listing_id,
        booking_listing_id, vrbo_listing_id, amenities, photos,
        house_rules, check_in_time, check_out_time, minimum_stay, maximum_stay
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      RETURNING *
    `;

    const values = [
      name, description, address, max_guests, bedrooms, bathrooms,
      base_price, cleaning_fee || 0, security_deposit || 0, airbnb_listing_id,
      booking_listing_id, vrbo_listing_id, JSON.stringify(amenities),
      JSON.stringify(photos), house_rules, check_in_time || '16:00',
      check_out_time || '11:00', minimum_stay || 1, maximum_stay || 365
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM properties WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findAll() {
    const query = 'SELECT * FROM properties ORDER BY created_at DESC';
    const result = await pool.query(query);
    return result.rows;
  }

  static async update(id, updates) {
    const setClause = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) {
        if (key === 'amenities' || key === 'photos') {
          setClause.push(`${key} = $${paramCount}`);
          values.push(JSON.stringify(value));
        } else {
          setClause.push(`${key} = $${paramCount}`);
          values.push(value);
        }
        paramCount++;
      }
    }

    if (setClause.length === 0) {
      throw new Error('Aucune donnée à mettre à jour');
    }

    values.push(id);
    const query = `
      UPDATE properties 
      SET ${setClause.join(', ')}, updated_at = CURRENT_TIMESTAMP 
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM properties WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Méthodes spécifiques pour la gestion des réservations
  static async getAvailabilityForPeriod(propertyId, startDate, endDate) {
    const query = `
      SELECT ac.date, ac.is_available, ac.price_override, ac.minimum_stay_override
      FROM availability_calendar ac
      WHERE ac.property_id = $1 
        AND ac.date BETWEEN $2 AND $3
      ORDER BY ac.date
    `;
    const result = await pool.query(query, [propertyId, startDate, endDate]);
    return result.rows;
  }

  static async updateAvailability(propertyId, date, isAvailable, priceOverride = null) {
    const query = `
      INSERT INTO availability_calendar (property_id, date, is_available, price_override)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (property_id, date)
      DO UPDATE SET 
        is_available = $3,
        price_override = $4
      RETURNING *
    `;
    const result = await pool.query(query, [propertyId, date, isAvailable, priceOverride]);
    return result.rows[0];
  }

  static async getReservationsForPeriod(propertyId, startDate, endDate) {
    const query = `
      SELECT * FROM reservations 
      WHERE property_id = $1 
        AND status IN ('confirmed', 'pending')
        AND (
          (check_in_date BETWEEN $2 AND $3)
          OR (check_out_date BETWEEN $2 AND $3)
          OR (check_in_date <= $2 AND check_out_date >= $3)
        )
      ORDER BY check_in_date
    `;
    const result = await pool.query(query, [propertyId, startDate, endDate]);
    return result.rows;
  }

  static async calculateOccupancyRate(propertyId, days = 30) {
    const query = `
      SELECT 
        COUNT(*) FILTER (WHERE ac.is_available = false OR r.id IS NOT NULL) as occupied_days,
        COUNT(*) as total_days,
        ROUND(
          (COUNT(*) FILTER (WHERE ac.is_available = false OR r.id IS NOT NULL)::DECIMAL / COUNT(*)) * 100, 
          2
        ) as occupancy_rate
      FROM availability_calendar ac
      LEFT JOIN reservations r ON r.property_id = ac.property_id 
        AND r.status = 'confirmed'
        AND ac.date BETWEEN r.check_in_date AND r.check_out_date - INTERVAL '1 day'
      WHERE ac.property_id = $1 
        AND ac.date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '${days} days'
    `;
    const result = await pool.query(query, [propertyId]);
    return result.rows[0];
  }
}

module.exports = Property;