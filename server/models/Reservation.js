const pool = require('../config/database');

class Reservation {
  static async create(reservationData) {
    const {
      property_id, guest_name, guest_email, guest_phone,
      check_in_date, check_out_date, number_of_guests,
      total_price, platform, platform_reservation_id,
      payment_intent_id, special_requests
    } = reservationData;

    const query = `
      INSERT INTO reservations (
        property_id, guest_name, guest_email, guest_phone,
        check_in_date, check_out_date, number_of_guests,
        total_price, platform, platform_reservation_id,
        payment_intent_id, special_requests, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending')
      RETURNING *
    `;

    const values = [
      property_id, guest_name, guest_email, guest_phone,
      check_in_date, check_out_date, number_of_guests,
      total_price, platform || 'direct', platform_reservation_id,
      payment_intent_id, special_requests
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT r.*, p.name as property_name, p.address as property_address
      FROM reservations r
      JOIN properties p ON r.property_id = p.id
      WHERE r.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByPropertyId(propertyId, limit = 50) {
    const query = `
      SELECT * FROM reservations 
      WHERE property_id = $1 
      ORDER BY created_at DESC 
      LIMIT $2
    `;
    const result = await pool.query(query, [propertyId, limit]);
    return result.rows;
  }

  static async updateStatus(id, status, paymentStatus = null) {
    let query = 'UPDATE reservations SET status = $1';
    const values = [status, id];
    let paramCount = 2;

    if (paymentStatus) {
      paramCount++;
      query += `, payment_status = $${paramCount - 1}`;
      values.splice(1, 0, paymentStatus);
    }

    query += `, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramCount} RETURNING *`;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async checkAvailability(propertyId, checkInDate, checkOutDate, excludeReservationId = null) {
    let query = `
      SELECT COUNT(*) as conflicting_reservations
      FROM reservations 
      WHERE property_id = $1 
        AND status IN ('confirmed', 'pending')
        AND (
          (check_in_date < $3 AND check_out_date > $2)
        )
    `;
    const values = [propertyId, checkInDate, checkOutDate];

    if (excludeReservationId) {
      query += ' AND id != $4';
      values.push(excludeReservationId);
    }

    const result = await pool.query(query, values);
    return parseInt(result.rows[0].conflicting_reservations) === 0;
  }

  static async getUpcomingReservations(propertyId = null, days = 30) {
    let query = `
      SELECT r.*, p.name as property_name 
      FROM reservations r
      JOIN properties p ON r.property_id = p.id
      WHERE r.status = 'confirmed'
        AND r.check_in_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '${days} days'
    `;
    const values = [];

    if (propertyId) {
      query += ' AND r.property_id = $1';
      values.push(propertyId);
    }

    query += ' ORDER BY r.check_in_date ASC';

    const result = await pool.query(query, values);
    return result.rows;
  }

  static async getRevenueStats(propertyId, startDate, endDate) {
    const query = `
      SELECT 
        COUNT(*) as total_reservations,
        COALESCE(SUM(total_price), 0) as total_revenue,
        COALESCE(AVG(total_price), 0) as average_booking_value,
        COUNT(*) FILTER (WHERE platform = 'direct') as direct_bookings,
        COUNT(*) FILTER (WHERE platform != 'direct') as platform_bookings,
        COALESCE(SUM(total_price) FILTER (WHERE platform = 'direct'), 0) as direct_revenue,
        COALESCE(SUM(total_price) FILTER (WHERE platform != 'direct'), 0) as platform_revenue
      FROM reservations 
      WHERE property_id = $1 
        AND status = 'completed'
        AND check_out_date BETWEEN $2 AND $3
    `;
    const result = await pool.query(query, [propertyId, startDate, endDate]);
    return result.rows[0];
  }

  static async cancelReservation(id, reason = '') {
    const query = `
      UPDATE reservations 
      SET status = 'cancelled', 
          payment_status = 'refunded',
          special_requests = COALESCE(special_requests, '') || ' [ANNULATION: ${reason}]',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 
      RETURNING *
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findConflictingReservations(propertyId, checkInDate, checkOutDate) {
    const query = `
      SELECT r.*, 
        CASE 
          WHEN r.check_in_date < $2 AND r.check_out_date > $2 THEN 'check_in_conflict'
          WHEN r.check_in_date < $3 AND r.check_out_date > $3 THEN 'check_out_conflict'  
          WHEN r.check_in_date >= $2 AND r.check_out_date <= $3 THEN 'full_overlap'
          WHEN r.check_in_date <= $2 AND r.check_out_date >= $3 THEN 'encompasses'
        END as conflict_type
      FROM reservations r
      WHERE r.property_id = $1 
        AND r.status IN ('confirmed', 'pending')
        AND (
          (r.check_in_date < $3 AND r.check_out_date > $2)
        )
      ORDER BY r.check_in_date
    `;
    const result = await pool.query(query, [propertyId, checkInDate, checkOutDate]);
    return result.rows;
  }
}

module.exports = Reservation;