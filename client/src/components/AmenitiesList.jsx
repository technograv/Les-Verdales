import { 
  Wifi, Car, Waves, Wind, Utensils, Tv, Coffee, 
  Droplets, ShowerHead, Home, Trees, Shield,
  Users, Bed, Bath, Sun, Mountain, Gamepad2
} from 'lucide-react'

const AmenitiesList = () => {
  const amenities = [
    {
      category: 'Essentiel',
      items: [
        { icon: Wifi, name: 'Wi-Fi gratuit', description: 'Internet haut débit dans toute la villa' },
        { icon: Car, name: 'Parking gratuit', description: 'Stationnement sécurisé pour 6 véhicules' },
        { icon: Wind, name: 'Climatisation', description: 'Dans toutes les pièces principales' },
        { icon: ShowerHead, name: '6 salles de bain', description: 'Dont 3 avec baignoire' }
      ]
    },
    {
      category: 'Cuisine et salle à manger',
      items: [
        { icon: Utensils, name: 'Cuisine équipée', description: 'Électroménager haut de gamme' },
        { icon: Coffee, name: 'Machine à café', description: 'Nespresso et cafetière filtre' },
        { icon: Users, name: 'Salle à manger', description: 'Table pour 16 personnes' },
        { icon: Droplets, name: 'Lave-vaisselle', description: 'Deux lave-vaisselle professionnels' }
      ]
    },
    {
      category: 'Détente et loisirs',
      items: [
        { icon: Waves, name: 'Piscine privée', description: 'Piscine chauffée 12x6m avec éclairage' },
        { icon: Sun, name: 'Terrasses', description: 'Plusieurs espaces extérieurs aménagés' },
        { icon: Tv, name: 'TV grand écran', description: '75" avec Netflix et chaînes satellite' },
        { icon: Gamepad2, name: 'Espace jeux', description: 'Baby-foot, billard, jeux de société' }
      ]
    },
    {
      category: 'Confort et services',
      items: [
        { icon: Bed, name: '8 chambres', description: 'Lits queen/king size, literie haut de gamme' },
        { icon: Droplets, name: 'Buanderie', description: 'Lave-linge et sèche-linge' },
        { icon: Shield, name: 'Sécurité', description: 'Système d\'alarme et coffre-fort' },
        { icon: Trees, name: 'Jardin paysager', description: 'Parc privé de 2000m² avec barbecue' }
      ]
    },
    {
      category: 'Localisation',
      items: [
        { icon: Mountain, name: 'Vue panoramique', description: 'Vue dégagée sur la campagne' },
        { icon: Home, name: 'Environnement calme', description: 'Propriété isolée, sans vis-à-vis' },
        { icon: Car, name: 'Accès facile', description: '5 min du centre-ville' }
      ]
    }
  ]

  return (
    <div className="space-y-8">
      {amenities.map((category) => (
        <div key={category.category}>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {category.category}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {category.items.map((amenity) => {
              const IconComponent = amenity.icon
              return (
                <div key={amenity.name} className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <IconComponent className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 text-sm">
                      {amenity.name}
                    </h4>
                    <p className="text-sm text-gray-600 mt-1">
                      {amenity.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {/* Équipements supplémentaires */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Équipements supplémentaires
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm text-gray-700">
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Fer à repasser
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Sèche-cheveux
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Draps et serviettes
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Produits d'accueil
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Chaises hautes (2)
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Lit bébé disponible
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Matériel de piscine
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Parasols et transats
          </div>
          <div className="flex items-center">
            <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
            Éclairage extérieur
          </div>
        </div>
      </div>

      {/* Règles importantes */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <h4 className="font-semibold text-amber-800 mb-2">Règles importantes</h4>
        <ul className="text-sm text-amber-700 space-y-1">
          <li>• Check-in: 16h00 - Check-out: 11h00</li>
          <li>• Maximum 16 invités (déclaration obligatoire)</li>
          <li>• Pas de fêtes ou d'événements non autorisés</li>
          <li>• Respect du voisinage (pas de bruit après 22h)</li>
          <li>• Non fumeur à l'intérieur</li>
          <li>• Animaux sur demande (supplément possible)</li>
        </ul>
      </div>
    </div>
  )
}

export default AmenitiesList