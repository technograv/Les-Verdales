import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

// Configuration axios
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Intercepteur de réponse pour gérer les erreurs globalement
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

// Services pour les réservations
export const checkAvailability = (data) => {
  return api.post('/reservations/check-availability', data)
}

export const createReservation = (data) => {
  return api.post('/reservations', data)
}

export const getReservation = (id) => {
  return api.get(`/reservations/${id}`)
}

export const updateReservationStatus = (id, status, paymentStatus) => {
  return api.patch(`/reservations/${id}/status`, { status, payment_status: paymentStatus })
}

export const cancelReservation = (id, reason) => {
  return api.post(`/reservations/${id}/cancel`, { reason })
}

// Services pour les propriétés
export const getProperty = (id) => {
  return api.get(`/properties/${id}`)
}

export const getProperties = () => {
  return api.get('/properties')
}

export const getPropertyAvailability = (propertyId, startDate, endDate) => {
  return api.get(`/properties/${propertyId}/availability`, {
    params: { start_date: startDate, end_date: endDate }
  })
}

// Services pour les analytics
export const getRevenueStats = (propertyId, startDate, endDate) => {
  return api.get(`/analytics/revenue`, {
    params: { property_id: propertyId, start_date: startDate, end_date: endDate }
  })
}

export const getOccupancyStats = (propertyId, days = 30) => {
  return api.get(`/analytics/occupancy`, {
    params: { property_id: propertyId, days }
  })
}

export const getCompetitorAnalysis = (propertyId) => {
  return api.get(`/analytics/competitors/${propertyId}`)
}

export const getPricingRecommendations = (propertyId, targetDate) => {
  return api.get(`/analytics/pricing-recommendations`, {
    params: { property_id: propertyId, target_date: targetDate }
  })
}

// Services pour la synchronisation
export const forceSyncProperty = (propertyId) => {
  return api.post(`/sync/property/${propertyId}/force`)
}

export const getSyncStatus = (propertyId) => {
  return api.get(`/sync/property/${propertyId}/status`)
}

export const getSyncEvents = (propertyId, limit = 50) => {
  return api.get(`/sync/events`, {
    params: { property_id: propertyId, limit }
  })
}

// Utilitaires
export const formatPrice = (price, currency = 'EUR') => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency,
  }).format(price)
}

export const formatDate = (date, options = {}) => {
  const defaultOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options
  }
  
  return new Intl.DateTimeFormat('fr-FR', defaultOptions).format(new Date(date))
}

export const calculateNights = (checkInDate, checkOutDate) => {
  const checkIn = new Date(checkInDate)
  const checkOut = new Date(checkOutDate)
  const diffTime = Math.abs(checkOut - checkIn)
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

// Validation utilitaires
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export const validatePhone = (phone) => {
  const phoneRegex = /^(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}$/
  return phoneRegex.test(phone.replace(/\s/g, ''))
}

export const validateDates = (checkInDate, checkOutDate) => {
  const checkIn = new Date(checkInDate)
  const checkOut = new Date(checkOutDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const errors = []

  if (checkIn < today) {
    errors.push('La date d\'arrivée ne peut pas être dans le passé')
  }

  if (checkOut <= checkIn) {
    errors.push('La date de départ doit être postérieure à la date d\'arrivée')
  }

  const nights = calculateNights(checkInDate, checkOutDate)
  if (nights > 365) {
    errors.push('La durée du séjour ne peut pas dépasser 365 jours')
  }

  return {
    isValid: errors.length === 0,
    errors,
    nights
  }
}

// Configuration pour les requêtes avec authentification (pour l'admin)
export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
  } else {
    delete api.defaults.headers.common['Authorization']
  }
}

// Services d'authentification (pour l'admin)
export const login = (credentials) => {
  return api.post('/auth/login', credentials)
}

export const refreshToken = () => {
  return api.post('/auth/refresh')
}

export const logout = () => {
  return api.post('/auth/logout')
}

export default api