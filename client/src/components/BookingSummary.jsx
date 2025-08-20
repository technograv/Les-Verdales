import { MapPin, Calendar, Users, Clock, Euro, Percent } from 'lucide-react'
import { formatPrice, formatDate } from '../services/api'

const BookingSummary = ({ pricing, bookingData, formData, currentStep }) => {
  const checkInDate = new Date(bookingData.checkInDate)
  const checkOutDate = new Date(bookingData.checkOutDate)

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6 space-y-6">
      {/* En-tête avec image */}
      <div className="flex items-start space-x-4">
        <div className="w-20 h-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
          <img
            src="https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=200&h=150&fit=crop"
            alt="Villa"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 text-sm">
            Villa Exceptionnelle - 16 Personnes
          </h3>
          <div className="flex items-center mt-1 text-xs text-gray-500">
            <MapPin className="w-3 h-3 mr-1" />
            <span>France</span>
          </div>
          <div className="flex items-center mt-1">
            <div className="flex text-xs text-yellow-400">
              {'★'.repeat(5)}
            </div>
            <span className="text-xs text-gray-500 ml-1">(4.9)</span>
          </div>
        </div>
      </div>

      <div className="border-t pt-4">
        <h4 className="font-medium text-gray-900 mb-3">Détails de votre séjour</h4>
        
        {/* Dates */}
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center text-gray-600">
              <Calendar className="w-4 h-4 mr-2" />
              <span>Arrivée</span>
            </div>
            <span className="font-medium">
              {formatDate(checkInDate, { weekday: 'short', day: 'numeric', month: 'short' })}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center text-gray-600">
              <Calendar className="w-4 h-4 mr-2" />
              <span>Départ</span>
            </div>
            <span className="font-medium">
              {formatDate(checkOutDate, { weekday: 'short', day: 'numeric', month: 'short' })}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center text-gray-600">
              <Clock className="w-4 h-4 mr-2" />
              <span>Durée</span>
            </div>
            <span className="font-medium">
              {pricing.nights} nuit{pricing.nights > 1 ? 's' : ''}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center text-gray-600">
              <Users className="w-4 h-4 mr-2" />
              <span>Invités</span>
            </div>
            <span className="font-medium">
              {bookingData.guests} personne{bookingData.guests > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Informations du client (si renseignées) */}
      {currentStep >= 1 && formData.guest_name && (
        <div className="border-t pt-4">
          <h4 className="font-medium text-gray-900 mb-3">Vos informations</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Nom :</span>
              <span className="font-medium">{formData.guest_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Email :</span>
              <span className="font-medium text-xs">{formData.guest_email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Téléphone :</span>
              <span className="font-medium">{formData.guest_phone}</span>
            </div>
          </div>
        </div>
      )}

      {/* Détail des prix */}
      <div className="border-t pt-4">
        <h4 className="font-medium text-gray-900 mb-3">Détail des prix</h4>
        
        <div className="space-y-3 text-sm">
          {/* Prix par nuit */}
          <div className="flex justify-between">
            <span className="text-gray-600">
              {formatPrice(pricing.base_price_per_night)} × {pricing.nights} nuit{pricing.nights > 1 ? 's' : ''}
            </span>
            <span>{formatPrice(pricing.nightly_prices.reduce((sum, day) => sum + day.price, 0))}</span>
          </div>

          {/* Frais de ménage */}
          {pricing.cleaning_fee > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Frais de ménage</span>
              <span>{formatPrice(pricing.cleaning_fee)}</span>
            </div>
          )}

          {/* Frais de service */}
          <div className="flex justify-between">
            <span className="text-gray-600">Frais de service</span>
            <span>{formatPrice(pricing.service_fee)}</span>
          </div>

          {/* Réduction */}
          {pricing.discount > 0 && (
            <div className="flex justify-between text-green-600">
              <div className="flex items-center">
                <Percent className="w-3 h-3 mr-1" />
                <span>Réduction séjour long</span>
              </div>
              <span>-{formatPrice(pricing.discount)}</span>
            </div>
          )}
        </div>

        {/* Sous-total */}
        <div className="border-t mt-3 pt-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Sous-total</span>
            <span>{formatPrice(pricing.subtotal)}</span>
          </div>
          
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Taxes et frais</span>
            <span>{formatPrice(pricing.taxes)}</span>
          </div>
        </div>

        {/* Total */}
        <div className="border-t mt-3 pt-3">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-gray-900">Total</span>
            <span className="text-xl font-bold text-gray-900">
              {formatPrice(pricing.total)}
            </span>
          </div>
        </div>
      </div>

      {/* Avantages réservation directe */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center mb-2">
          <Euro className="w-4 h-4 text-green-600 mr-2" />
          <span className="text-sm font-medium text-green-800">
            Économies réservation directe
          </span>
        </div>
        <ul className="text-xs text-green-700 space-y-1">
          <li>✅ Aucun frais de commission plateforme</li>
          <li>✅ Prix transparent sans surcharge</li>
          <li>✅ Contact direct avec le propriétaire</li>
          <li>✅ Flexibilité sur les demandes spéciales</li>
        </ul>
        <div className="mt-2 text-xs text-green-600 font-medium">
          Économies estimées : ~{formatPrice(pricing.total * 0.15)}
        </div>
      </div>

      {/* Politiques importantes */}
      <div className="text-xs text-gray-500 space-y-1">
        <div className="font-medium">Politiques :</div>
        <div>• Annulation gratuite jusqu'à 48h avant l'arrivée</div>
        <div>• Check-in : 16h00 - Check-out : 11h00</div>
        <div>• Caution : {formatPrice(500)} (non débitée)</div>
      </div>

      {/* Assistance */}
      <div className="bg-blue-50 rounded-lg p-3 text-center">
        <div className="text-xs text-blue-800">
          Besoin d'aide ?
        </div>
        <div className="text-xs text-blue-600 font-medium mt-1">
          📞 06 XX XX XX XX<br />
          ✉️ contact@villa-direct.fr
        </div>
      </div>
    </div>
  )
}

export default BookingSummary