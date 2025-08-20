import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, Users, MapPin, Wifi, Car, Waves } from 'lucide-react'
import DatePicker from 'react-datepicker'
import { toast } from 'react-toastify'
import { checkAvailability } from '../services/api'
import PropertyGallery from '../components/PropertyGallery'
import AmenitiesList from '../components/AmenitiesList'
import "react-datepicker/dist/react-datepicker.css"

const HomePage = () => {
  const navigate = useNavigate()
  const [checkInDate, setCheckInDate] = useState(null)
  const [checkOutDate, setCheckOutDate] = useState(null)
  const [guests, setGuests] = useState(2)
  const [isChecking, setIsChecking] = useState(false)

  const propertyId = 1 // ID de votre propriété dans la base

  const handleAvailabilityCheck = async () => {
    if (!checkInDate || !checkOutDate) {
      toast.error('Veuillez sélectionner les dates d\'arrivée et de départ')
      return
    }

    if (guests < 1 || guests > 16) {
      toast.error('Le nombre d\'invités doit être entre 1 et 16')
      return
    }

    setIsChecking(true)

    try {
      const response = await checkAvailability({
        property_id: propertyId,
        check_in_date: checkInDate.toISOString().split('T')[0],
        check_out_date: checkOutDate.toISOString().split('T')[0],
        number_of_guests: guests
      })

      if (response.data.available) {
        // Rediriger vers la page de réservation avec les paramètres
        const params = new URLSearchParams({
          checkIn: checkInDate.toISOString().split('T')[0],
          checkOut: checkOutDate.toISOString().split('T')[0],
          guests: guests.toString()
        })
        navigate(`/booking?${params.toString()}`)
      }
    } catch (error) {
      if (error.response?.status === 409) {
        toast.error('Ces dates ne sont pas disponibles. Veuillez choisir d\'autres dates.')
      } else {
        toast.error('Erreur lors de la vérification de disponibilité')
      }
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        <div>
          <PropertyGallery />
        </div>
        
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Villa Exceptionnelle - 16 Personnes
            </h1>
            <div className="flex items-center text-gray-600 mb-4">
              <MapPin className="w-4 h-4 mr-2" />
              <span>France • Vue panoramique • Piscine privée</span>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <span>8 chambres</span>
              <span>•</span>
              <span>6 salles de bain</span>
              <span>•</span>
              <span>16 invités maximum</span>
            </div>
          </div>

          {/* Reservation Card */}
          <div className="bg-white rounded-xl shadow-lg p-6 border">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Réservation Directe</h2>
                <div className="text-right">
                  <span className="text-2xl font-bold text-green-600">À partir de 150€</span>
                  <span className="text-sm text-gray-500">/nuit</span>
                </div>
              </div>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-green-800">
                  🎉 <strong>Économisez 15%</strong> en réservant directement (sans frais de commission)
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Arrivée
                  </label>
                  <DatePicker
                    selected={checkInDate}
                    onChange={setCheckInDate}
                    selectsStart
                    startDate={checkInDate}
                    endDate={checkOutDate}
                    minDate={new Date()}
                    placeholderText="Date d'arrivée"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    dateFormat="dd/MM/yyyy"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Départ
                  </label>
                  <DatePicker
                    selected={checkOutDate}
                    onChange={setCheckOutDate}
                    selectsEnd
                    startDate={checkInDate}
                    endDate={checkOutDate}
                    minDate={checkInDate || new Date()}
                    placeholderText="Date de départ"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    dateFormat="dd/MM/yyyy"
                  />
                </div>
              </div>

              {/* Nombre d'invités */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Users className="w-4 h-4 inline mr-1" />
                  Nombre d'invités
                </label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(parseInt(e.target.value))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {[...Array(16)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1} invité{i > 0 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Bouton de réservation */}
              <button
                onClick={handleAvailabilityCheck}
                disabled={isChecking}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-4 px-6 rounded-lg transition duration-200 disabled:cursor-not-allowed"
              >
                {isChecking ? 'Vérification...' : 'Vérifier la disponibilité'}
              </button>

              <p className="text-xs text-gray-500 text-center">
                Aucun frais jusqu'à confirmation
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">À propos de ce logement</h2>
            <div className="prose prose-gray max-w-none">
              <p className="text-gray-600 leading-relaxed mb-4">
                Découvrez cette villa exceptionnelle pouvant accueillir jusqu'à 16 personnes, 
                parfaite pour vos séjours en groupe, réunions de famille ou événements spéciaux. 
                Située dans un cadre idyllique, elle offre tout le confort moderne dans un 
                environnement paisible.
              </p>
              <p className="text-gray-600 leading-relaxed mb-4">
                La propriété dispose de 8 chambres spacieuses, 6 salles de bain, d'un grand 
                salon-séjour, d'une cuisine entièrement équipée et d'une magnifique piscine 
                privée. Les espaces extérieurs généreux permettent de profiter pleinement 
                de la vie en plein air.
              </p>
              <p className="text-gray-600 leading-relaxed">
                Réservez directement et profitez de tarifs avantageux sans les frais de 
                commission habituels des plateformes tierces.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Équipements</h2>
            <AmenitiesList />
          </section>
        </div>

        <div className="space-y-8">
          <section className="bg-white rounded-xl shadow-sm p-6 border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Pourquoi réserver directement ?</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span>Économisez 12-18% sur les frais de commission</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span>Communication directe avec le propriétaire</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span>Flexibilité sur les demandes spéciales</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span>Support client personnalisé</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2">✓</span>
                <span>Paiement sécurisé avec Stripe</span>
              </li>
            </ul>
          </section>

          <section className="bg-blue-50 rounded-xl p-6 border border-blue-200">
            <h3 className="text-lg font-semibold text-blue-900 mb-2">Réservation instantanée</h3>
            <p className="text-sm text-blue-800 mb-4">
              Réservez immédiatement sans attendre la validation du propriétaire
            </p>
            <div className="text-xs text-blue-600">
              🔒 Paiement sécurisé • ⚡ Confirmation immédiate • 📧 E-mails automatiques
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default HomePage