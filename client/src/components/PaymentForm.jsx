import { useState } from 'react'
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { 
  CreditCard, Lock, Shield, ChevronLeft, AlertCircle 
} from 'lucide-react'
import { formatPrice } from '../services/api'

const PaymentForm = ({ onSubmit, isSubmitting, totalAmount, onBack }) => {
  const stripe = useStripe()
  const elements = useElements()
  const [cardError, setCardError] = useState('')
  const [isCardComplete, setIsCardComplete] = useState(false)

  // Configuration de l'élément de carte Stripe
  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#1f2937',
        '::placeholder': {
          color: '#9ca3af',
        },
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      invalid: {
        color: '#ef4444',
        iconColor: '#ef4444',
      },
    },
    hidePostalCode: false,
  }

  const handleCardChange = (event) => {
    setCardError(event.error ? event.error.message : '')
    setIsCardComplete(event.complete)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!stripe || !elements) {
      return
    }

    const cardElement = elements.getElement(CardElement)

    if (!cardElement) {
      setCardError('Erreur de chargement du formulaire de paiement')
      return
    }

    // Créer un payment method
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: cardElement,
    })

    if (error) {
      setCardError(error.message)
      return
    }

    // Appeler la fonction de soumission parent
    onSubmit(paymentMethod)
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6">
      <div className="flex items-center mb-6">
        <CreditCard className="w-5 h-5 text-blue-600 mr-2" />
        <h2 className="text-xl font-semibold text-gray-900">Paiement sécurisé</h2>
        <div className="ml-auto flex items-center text-sm text-gray-600">
          <Shield className="w-4 h-4 mr-1 text-green-500" />
          Sécurisé par Stripe
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informations de paiement */}
        <div>
          <label className="form-label">
            <CreditCard className="w-4 h-4 inline mr-1" />
            Informations de carte bancaire
          </label>
          
          <div className="border border-gray-300 rounded-lg p-4 bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all">
            <CardElement
              options={cardElementOptions}
              onChange={handleCardChange}
            />
          </div>
          
          {cardError && (
            <div className="flex items-center mt-2 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4 mr-1" />
              {cardError}
            </div>
          )}
        </div>

        {/* Logos des cartes acceptées */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div className="text-sm text-gray-600">Cartes acceptées :</div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-5 bg-blue-600 rounded text-white text-xs flex items-center justify-center font-bold">
              VISA
            </div>
            <div className="w-8 h-5 bg-red-500 rounded text-white text-xs flex items-center justify-center font-bold">
              MC
            </div>
            <div className="w-8 h-5 bg-blue-500 rounded text-white text-xs flex items-center justify-center font-bold">
              AMEX
            </div>
          </div>
        </div>

        {/* Récapitulatif du montant */}
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center justify-between">
            <span className="font-medium text-blue-900">
              Montant total à débiter :
            </span>
            <span className="text-2xl font-bold text-blue-900">
              {formatPrice(totalAmount)}
            </span>
          </div>
          <p className="text-sm text-blue-800 mt-2">
            💳 Paiement sécurisé • 🔒 Données chiffrées • ✅ Confirmation immédiate
          </p>
        </div>

        {/* Informations légales */}
        <div className="text-xs text-gray-500 space-y-2">
          <p>
            En cliquant sur "Confirmer et payer", vous acceptez nos{' '}
            <a href="#" className="text-blue-600 hover:underline">conditions générales</a>{' '}
            et notre{' '}
            <a href="#" className="text-blue-600 hover:underline">politique de confidentialité</a>.
          </p>
          <p>
            Votre carte ne sera débitée qu'après confirmation de votre réservation.
            Un email de confirmation vous sera envoyé immédiatement.
          </p>
        </div>

        {/* Boutons d'action */}
        <div className="flex items-center justify-between pt-6 border-t">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center text-gray-600 hover:text-gray-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Retour
          </button>

          <button
            type="submit"
            disabled={!stripe || !isCardComplete || isSubmitting}
            className="btn-primary px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {isSubmitting ? (
              <>
                <div className="loading-spinner mr-2"></div>
                Traitement en cours...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 mr-2" />
                Confirmer et payer {formatPrice(totalAmount)}
              </>
            )}
          </button>
        </div>
      </form>

      {/* Informations de sécurité */}
      <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
        <div className="flex items-start">
          <Shield className="w-5 h-5 text-green-600 mr-2 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-green-800">
              Paiement 100% sécurisé
            </h3>
            <ul className="text-xs text-green-700 mt-1 space-y-1">
              <li>• Vos données bancaires sont chiffrées (SSL 256 bits)</li>
              <li>• Nous ne stockons aucune information de carte bancaire</li>
              <li>• Paiement certifié PCI DSS niveau 1</li>
              <li>• Protection anti-fraude incluse</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PaymentForm