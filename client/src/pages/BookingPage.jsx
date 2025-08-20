import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js'
import { toast } from 'react-toastify'
import { 
  Calendar, Users, CreditCard, Lock, Mail, Phone, 
  User, MapPin, Clock, Euro, Shield 
} from 'lucide-react'
import { createReservation, checkAvailability, formatPrice, validateEmail, validatePhone } from '../services/api'
import BookingSummary from '../components/BookingSummary'
import PaymentForm from '../components/PaymentForm'
import LoadingSpinner from '../components/LoadingSpinner'

const BookingPage = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const stripe = useStripe()
  const elements = useElements()

  // États pour les données de réservation
  const [bookingData, setBookingData] = useState({
    checkInDate: searchParams.get('checkIn'),
    checkOutDate: searchParams.get('checkOut'),
    guests: parseInt(searchParams.get('guests')) || 2
  })

  // États pour le formulaire
  const [formData, setFormData] = useState({
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    special_requests: ''
  })

  // États pour l'UI
  const [pricingData, setPricingData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [currentStep, setCurrentStep] = useState(1) // 1: Info, 2: Paiement, 3: Confirmation

  const propertyId = 1

  useEffect(() => {
    if (bookingData.checkInDate && bookingData.checkOutDate) {
      loadAvailabilityAndPricing()
    } else {
      navigate('/')
    }
  }, [bookingData.checkInDate, bookingData.checkOutDate, bookingData.guests])

  const loadAvailabilityAndPricing = async () => {
    try {
      setIsLoading(true)
      const response = await checkAvailability({
        property_id: propertyId,
        check_in_date: bookingData.checkInDate,
        check_out_date: bookingData.checkOutDate,
        number_of_guests: bookingData.guests
      })

      if (response.data.available) {
        setPricingData(response.data.pricing)
      } else {
        toast.error('Ces dates ne sont plus disponibles')
        navigate('/')
      }
    } catch (error) {
      console.error('Erreur chargement prix:', error)
      toast.error('Erreur lors du chargement des informations')
      navigate('/')
    } finally {
      setIsLoading(false)
    }
  }

  const validateForm = () => {
    const errors = {}

    if (!formData.guest_name.trim()) {
      errors.guest_name = 'Le nom est obligatoire'
    }

    if (!formData.guest_email.trim()) {
      errors.guest_email = 'L\'email est obligatoire'
    } else if (!validateEmail(formData.guest_email)) {
      errors.guest_email = 'Format d\'email invalide'
    }

    if (!formData.guest_phone.trim()) {
      errors.guest_phone = 'Le téléphone est obligatoire'
    } else if (!validatePhone(formData.guest_phone)) {
      errors.guest_phone = 'Format de téléphone invalide'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Effacer l'erreur du champ modifié
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const handleContinueToPayment = () => {
    if (validateForm()) {
      setCurrentStep(2)
    }
  }

  const handleSubmitReservation = async (paymentMethod) => {
    if (!stripe || !elements) {
      toast.error('Le système de paiement n\'est pas encore chargé')
      return
    }

    setIsSubmitting(true)

    try {
      // Créer la réservation avec l'intention de paiement
      const reservationData = {
        property_id: propertyId,
        guest_name: formData.guest_name,
        guest_email: formData.guest_email,
        guest_phone: formData.guest_phone,
        check_in_date: bookingData.checkInDate,
        check_out_date: bookingData.checkOutDate,
        number_of_guests: bookingData.guests,
        special_requests: formData.special_requests,
        create_payment_intent: true
      }

      const response = await createReservation(reservationData)
      const { reservation, payment_client_secret } = response.data

      if (!payment_client_secret) {
        throw new Error('Erreur lors de la création du paiement')
      }

      // Confirmer le paiement avec Stripe
      const { error: paymentError, paymentIntent } = await stripe.confirmCardPayment(
        payment_client_secret,
        {
          payment_method: paymentMethod.id,
          receipt_email: formData.guest_email,
        }
      )

      if (paymentError) {
        console.error('Erreur paiement:', paymentError)
        toast.error(`Erreur de paiement: ${paymentError.message}`)
        return
      }

      if (paymentIntent.status === 'succeeded') {
        // Paiement réussi
        toast.success('🎉 Réservation confirmée avec succès !')
        navigate(`/confirmation/${reservation.id}`)
      } else {
        toast.error('Le paiement n\'a pas pu être traité')
      }

    } catch (error) {
      console.error('Erreur création réservation:', error)
      
      if (error.response?.status === 409) {
        toast.error('Ces dates ne sont plus disponibles')
      } else {
        toast.error('Erreur lors de la création de la réservation')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return <LoadingSpinner />
  }

  if (!pricingData) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Erreur de chargement</h2>
        <p className="text-gray-600">Impossible de charger les informations de réservation.</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Formulaire principal */}
        <div className="lg:col-span-2 space-y-8">
          {/* En-tête avec étapes */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Finaliser votre réservation</h1>
              
              {/* Indicateur d'étapes */}
              <div className="flex items-center space-x-4">
                <div className={`flex items-center ${currentStep >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${currentStep >= 1 ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300'}`}>
                    1
                  </div>
                  <span className="ml-2 font-medium">Informations</span>
                </div>
                
                <div className="w-8 border-t border-gray-300"></div>
                
                <div className={`flex items-center ${currentStep >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${currentStep >= 2 ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300'}`}>
                    2
                  </div>
                  <span className="ml-2 font-medium">Paiement</span>
                </div>
              </div>
            </div>

            {/* Résumé des dates sélectionnées */}
            <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="w-4 h-4 mr-2" />
                  <span>{new Date(bookingData.checkInDate).toLocaleDateString('fr-FR')} → {new Date(bookingData.checkOutDate).toLocaleDateString('fr-FR')}</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Users className="w-4 h-4 mr-2" />
                  <span>{bookingData.guests} invité{bookingData.guests > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Clock className="w-4 h-4 mr-2" />
                  <span>{pricingData.nights} nuit{pricingData.nights > 1 ? 's' : ''}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Étape 1: Informations personnelles */}
          {currentStep === 1 && (
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex items-center mb-6">
                <User className="w-5 h-5 text-blue-600 mr-2" />
                <h2 className="text-xl font-semibold text-gray-900">Vos informations</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">
                    <User className="w-4 h-4 inline mr-1" />
                    Nom complet *
                  </label>
                  <input
                    type="text"
                    value={formData.guest_name}
                    onChange={(e) => handleInputChange('guest_name', e.target.value)}
                    className={`form-input ${formErrors.guest_name ? 'border-red-300 ring-red-300' : ''}`}
                    placeholder="Votre nom complet"
                  />
                  {formErrors.guest_name && <p className="form-error">{formErrors.guest_name}</p>}
                </div>

                <div>
                  <label className="form-label">
                    <Mail className="w-4 h-4 inline mr-1" />
                    Adresse email *
                  </label>
                  <input
                    type="email"
                    value={formData.guest_email}
                    onChange={(e) => handleInputChange('guest_email', e.target.value)}
                    className={`form-input ${formErrors.guest_email ? 'border-red-300 ring-red-300' : ''}`}
                    placeholder="votre@email.com"
                  />
                  {formErrors.guest_email && <p className="form-error">{formErrors.guest_email}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="form-label">
                    <Phone className="w-4 h-4 inline mr-1" />
                    Numéro de téléphone *
                  </label>
                  <input
                    type="tel"
                    value={formData.guest_phone}
                    onChange={(e) => handleInputChange('guest_phone', e.target.value)}
                    className={`form-input ${formErrors.guest_phone ? 'border-red-300 ring-red-300' : ''}`}
                    placeholder="06 12 34 56 78"
                  />
                  {formErrors.guest_phone && <p className="form-error">{formErrors.guest_phone}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="form-label">
                    Demandes spéciales (optionnel)
                  </label>
                  <textarea
                    value={formData.special_requests}
                    onChange={(e) => handleInputChange('special_requests', e.target.value)}
                    rows={3}
                    className="form-input"
                    placeholder="Arrivée tardive, équipements supplémentaires, etc."
                  />
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  onClick={handleContinueToPayment}
                  className="btn-primary px-8 py-3"
                >
                  Continuer vers le paiement
                  <CreditCard className="w-4 h-4 ml-2" />
                </button>
              </div>
            </div>
          )}

          {/* Étape 2: Paiement */}
          {currentStep === 2 && (
            <PaymentForm
              onSubmit={handleSubmitReservation}
              isSubmitting={isSubmitting}
              totalAmount={pricingData.total}
              onBack={() => setCurrentStep(1)}
            />
          )}
        </div>

        {/* Résumé de la réservation */}
        <div className="lg:col-span-1">
          <div className="sticky top-8">
            <BookingSummary 
              pricing={pricingData}
              bookingData={bookingData}
              formData={formData}
              currentStep={currentStep}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default BookingPage