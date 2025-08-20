import { useState, useEffect } from 'react'
import { Calendar, RefreshCw, CheckCircle, AlertCircle, Clock, ExternalLink } from 'lucide-react'

/**
 * Composant de synchronisation et visualisation du calendrier
 */
const CalendarSync = ({ propertyId = 1 }) => {
  const [syncStatus, setSyncStatus] = useState(null)
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(false)
  const [lastSync, setLastSync] = useState(null)

  // Récupérer le statut de synchronisation
  const fetchSyncStatus = async () => {
    try {
      const response = await fetch(`/api/ical/status/${propertyId}`)
      const data = await response.json()
      if (data.success) {
        setSyncStatus(data.data)
        setLastSync(data.data.last_sync_date)
      }
    } catch (error) {
      console.error('Erreur récupération statut sync:', error)
    }
  }

  // Récupérer les réservations synchronisées
  const fetchReservations = async () => {
    try {
      const response = await fetch(`/api/ical/reservations/${propertyId}`)
      const data = await response.json()
      if (data.success) {
        setReservations(data.data)
      }
    } catch (error) {
      console.error('Erreur récupération réservations:', error)
    }
  }

  // Synchroniser manuellement
  const handleManualSync = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/ical/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ property_id: propertyId })
      })
      
      const data = await response.json()
      
      if (data.success) {
        // Afficher notification de succès
        const notification = document.createElement('div')
        notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50'
        notification.innerHTML = `
          <div class="flex items-center">
            <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
            </svg>
            Synchronisation réussie: ${data.data.processed} événements traités
          </div>
        `
        document.body.appendChild(notification)
        setTimeout(() => notification.remove(), 5000)
        
        // Recharger les données
        await fetchSyncStatus()
        await fetchReservations()
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Erreur synchronisation:', error)
      const notification = document.createElement('div')
      notification.className = 'fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50'
      notification.innerHTML = `
        <div class="flex items-center">
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
          Erreur de synchronisation: ${error.message}
        </div>
      `
      document.body.appendChild(notification)
      setTimeout(() => notification.remove(), 5000)
    } finally {
      setLoading(false)
    }
  }

  // Formater une date
  const formatDate = (dateStr) => {
    const date = new Date(dateStr)
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit', 
      year: 'numeric'
    }).format(date)
  }

  // Calculer la durée d'un séjour
  const calculateDuration = (checkIn, checkOut) => {
    const start = new Date(checkIn)
    const end = new Date(checkOut)
    const diffTime = Math.abs(end - start)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  // Charger les données au montage
  useEffect(() => {
    fetchSyncStatus()
    fetchReservations()
  }, [propertyId])

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6">
      {/* En-tête avec bouton de synchronisation */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <Calendar className="w-5 h-5 mr-2 text-blue-600" />
          Calendrier Airbnb Synchronisé
        </h3>
        
        <button 
          onClick={handleManualSync}
          disabled={loading}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Synchronisation...' : 'Synchroniser'}
        </button>
      </div>

      {/* Statut de synchronisation */}
      {syncStatus && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-blue-900 mb-1">Statut de la synchronisation</h4>
              <div className="text-sm text-blue-700 space-y-1">
                <p>Dernière sync: {lastSync ? formatDate(lastSync) : 'Jamais'}</p>
                <p>Réservations iCal: {syncStatus.ical_reservations || 0}</p>
                <p>Total Airbnb: {syncStatus.airbnb_reservations || 0}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center text-green-600">
                <CheckCircle className="w-5 h-5 mr-1" />
                <span className="text-sm font-medium">Connecté</span>
              </div>
              {syncStatus.calendar_url && (
                <a 
                  href={syncStatus.calendar_url}
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:text-blue-700 flex items-center mt-1"
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Calendrier iCal
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Liste des réservations */}
      <div>
        <h4 className="font-medium text-gray-900 mb-4">
          Réservations synchronisées ({reservations.length})
        </h4>
        
        {reservations.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>Aucune réservation synchronisée</p>
            <p className="text-sm">Cliquez sur "Synchroniser" pour importer les réservations Airbnb</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reservations.map((reservation) => (
              <div 
                key={reservation.id} 
                className="border rounded-lg p-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${
                        reservation.status === 'confirmed' ? 'bg-green-500' : 
                        reservation.status === 'blocked' ? 'bg-red-500' : 'bg-yellow-500'
                      }`}></div>
                      <span className="font-medium text-gray-900">
                        {reservation.notes || 'Réservation Airbnb'}
                      </span>
                    </div>
                    
                    <div className="mt-1 text-sm text-gray-600">
                      <span>{formatDate(reservation.check_in)} → {formatDate(reservation.check_out)}</span>
                      <span className="mx-2">•</span>
                      <span>{calculateDuration(reservation.check_in, reservation.check_out)} nuit(s)</span>
                      <span className="mx-2">•</span>
                      <span>{reservation.guest_count} invité(s)</span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {reservation.total_price > 0 ? `${reservation.total_price}€` : '-'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {reservation.platform}
                    </div>
                  </div>
                </div>
                
                {reservation.guest_phone && (
                  <div className="mt-2 text-xs text-gray-500">
                    Contact: {reservation.guest_phone}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Informations techniques */}
      <div className="mt-6 pt-4 border-t text-xs text-gray-500">
        <p>
          <Clock className="w-3 h-3 inline mr-1" />
          Synchronisation automatique toutes les heures • Source: Calendrier iCal Airbnb
        </p>
      </div>
    </div>
  )
}

export default CalendarSync