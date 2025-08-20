import { Mail, Phone, MapPin, Shield, Clock, Heart } from 'lucide-react'

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Informations de contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Contact</h3>
            <div className="space-y-3">
              <div className="flex items-center text-sm">
                <Phone className="w-4 h-4 mr-2 text-blue-400" />
                <span>06 XX XX XX XX</span>
              </div>
              <div className="flex items-center text-sm">
                <Mail className="w-4 h-4 mr-2 text-blue-400" />
                <span>contact@villa-direct.fr</span>
              </div>
              <div className="flex items-start text-sm">
                <MapPin className="w-4 h-4 mr-2 mt-0.5 text-blue-400" />
                <span>France<br />Location de prestige</span>
              </div>
            </div>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-white font-semibold mb-4">Services</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition-colors">Réservation directe</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Conciergerie</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Service de ménage</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Activités locales</a></li>
            </ul>
          </div>

          {/* Informations légales */}
          <div>
            <h3 className="text-white font-semibold mb-4">Informations</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition-colors">Conditions générales</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Politique d'annulation</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Confidentialité</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Mentions légales</a></li>
            </ul>
          </div>

          {/* Garanties */}
          <div>
            <h3 className="text-white font-semibold mb-4">Garanties</h3>
            <div className="space-y-3">
              <div className="flex items-center text-sm">
                <Shield className="w-4 h-4 mr-2 text-green-400" />
                <span>Paiement sécurisé</span>
              </div>
              <div className="flex items-center text-sm">
                <Clock className="w-4 h-4 mr-2 text-green-400" />
                <span>Support 24h/7j</span>
              </div>
              <div className="flex items-center text-sm">
                <Heart className="w-4 h-4 mr-2 text-green-400" />
                <span>Satisfaction garantie</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section inférieure */}
        <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center space-x-4 mb-4 md:mb-0">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">VD</span>
            </div>
            <div>
              <div className="text-white font-semibold">Villa Direct</div>
              <div className="text-xs text-gray-400">Location de prestige sans commission</div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center space-y-2 md:space-y-0 md:space-x-6 text-sm">
            <span className="text-gray-400">
              © 2024 Villa Direct. Tous droits réservés.
            </span>
            
            {/* Certifications */}
            <div className="flex items-center space-x-2">
              <div className="bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium">
                SSL
              </div>
              <div className="bg-green-600 text-white px-2 py-1 rounded text-xs font-medium">
                PCI DSS
              </div>
            </div>
          </div>
        </div>

        {/* Note réservation directe */}
        <div className="mt-6 p-4 bg-blue-900/30 rounded-lg border border-blue-800">
          <div className="text-center">
            <h4 className="text-blue-300 font-medium mb-2">
              Pourquoi choisir la réservation directe ?
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center justify-center md:justify-start">
                <span className="text-green-400 mr-2">💰</span>
                <span>Économisez 15% sur les frais</span>
              </div>
              <div className="flex items-center justify-center md:justify-start">
                <span className="text-green-400 mr-2">🤝</span>
                <span>Contact direct propriétaire</span>
              </div>
              <div className="flex items-center justify-center md:justify-start">
                <span className="text-green-400 mr-2">⚡</span>
                <span>Réponse sous 2h max</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer