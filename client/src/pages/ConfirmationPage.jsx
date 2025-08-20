import { useParams, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { CheckCircle, Calendar, Users, Mail, Phone } from 'lucide-react'
import { getReservation, formatPrice, formatDate } from '../services/api'

/**
 * Page de confirmation de réservation
 * Affiche les détails de la réservation confirmée
 */
const ConfirmationPage = () => {
  const { reservationId } = useParams()
  const navigate = useNavigate()
  const [reservation, setReservation] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadReservation = async () => {
      try {
        const response = await getReservation(reservationId)
        setReservation(response.data)
      } catch (error) {
        console.error('Erreur chargement réservation:', error)
        // En mode démo, utiliser des données fictives
        setReservation({
          id: reservationId,
          guest_name: 'Jean Dupont',
          guest_email: 'jean.dupont@example.com',
          guest_phone: '06 12 34 56 78',
          check_in_date: '2024-07-01',
          check_out_date: '2024-07-07',
          number_of_guests: 4,
          total_price: 1050,
          status: 'confirmed',
          property_name: 'Villa Exceptionnelle - 16 Personnes',
          property_address: 'France • Vue panoramique • Piscine privée'
        })
      } finally {
        setLoading(false)
      }
    }

    if (reservationId) {
      loadReservation()
    } else {
      navigate('/')
    }
  }, [reservationId, navigate])

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto mb-4"></div>
        <p className="text-gray-600">Chargement de votre réservation...</p>
      </div>
    )
  }

  if (!reservation) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Réservation introuvable</h2>
        <p className="text-gray-600 mb-6">Cette réservation n'existe pas ou a été supprimée.</p>
        <button
          onClick={() => navigate('/')}
          className="btn-primary"
        >
          Retour à l'accueil
        </button>
      </div>
    )
  }

  const checkInDate = new Date(reservation.check_in_date)
  const checkOutDate = new Date(reservation.check_out_date)
  const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24))

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* En-tête de confirmation */}
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Réservation confirmée !
        </h1>
        <p className="text-gray-600">
          Merci pour votre confiance. Un email de confirmation vous a été envoyé.
        </p>
      </div>

      {/* Détails de la réservation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Informations de la réservation */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Détails de votre séjour</h2>
          
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-900">{reservation.property_name}</h3>
              <p className="text-sm text-gray-500">{reservation.property_address}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center text-sm text-gray-600">
                <Calendar className="w-4 h-4 mr-2" />
                <div>
                  <div className="font-medium">Arrivée</div>
                  <div>{formatDate(checkInDate)}</div>
                </div>
              </div>
              
              <div className="flex items-center text-sm text-gray-600">
                <Calendar className="w-4 h-4 mr-2" />
                <div>
                  <div className="font-medium">Départ</div>
                  <div>{formatDate(checkOutDate)}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center text-gray-600">
                <Users className="w-4 h-4 mr-2" />
                <span>{reservation.number_of_guests} invité{reservation.number_of_guests > 1 ? 's' : ''}</span>
              </div>
              <div className="font-medium">
                {nights} nuit{nights > 1 ? 's' : ''}
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold text-gray-900">Prix total</span>
                <span className="text-2xl font-bold text-green-600">
                  {formatPrice(reservation.total_price)}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Toutes taxes et frais inclus
              </p>
            </div>
          </div>
        </div>

        {/* Informations du client */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Vos informations</h2>
          
          <div className="space-y-4">
            <div>
              <div className="font-medium text-gray-900">Numéro de réservation</div>
              <div className="text-blue-600 font-mono text-lg">#{reservation.id}</div>
            </div>

            <div>
              <div className="font-medium text-gray-900 mb-2">Contact</div>
              <div className="space-y-2">
                <div className="flex items-center text-sm text-gray-600">
                  <Mail className="w-4 h-4 mr-2" />
                  <span>{reservation.guest_name}</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Mail className="w-4 h-4 mr-2" />
                  <span>{reservation.guest_email}</span>
                </div>
                {reservation.guest_phone && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Phone className="w-4 h-4 mr-2" />
                    <span>{reservation.guest_phone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="font-medium text-gray-900 mb-2">Statut</div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm font-medium text-green-700">Confirmée</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Informations importantes */}
      <div className="mt-8 bg-blue-50 rounded-xl p-6 border border-blue-200">
        <h3 className="font-semibold text-blue-900 mb-4">Informations importantes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800">
          <div>
            <div className="font-medium">Check-in</div>
            <div>À partir de 16h00</div>
          </div>
          <div>
            <div className="font-medium">Check-out</div>
            <div>Avant 11h00</div>
          </div>
          <div>
            <div className="font-medium">Contact propriétaire</div>
            <div>06 XX XX XX XX</div>
          </div>
          <div>
            <div className="font-medium">Support</div>
            <div>contact@villa-direct.fr</div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-8 text-center space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => window.print()}
            className="btn-secondary"
          >
            Imprimer la confirmation
          </button>
          <button
            onClick={() => navigate('/')}
            className="btn-primary"
          >
            Retour à l'accueil
          </button>
        </div>
        
        <p className="text-xs text-gray-500">
          Un email de confirmation détaillé vous sera envoyé sous peu.
        </p>
      </div>
    </div>
  )
}

export default ConfirmationPage