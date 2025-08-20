import { Target, TrendingUp, Star, MapPin, Users } from 'lucide-react'
import { formatPrice } from '../../services/api'

/**
 * Composant d'analyse de la concurrence
 */
const CompetitorAnalysis = ({ data, propertyId }) => {
  // Données simulées si pas de data
  const competitorData = data || {
    total_competitors: 3,
    by_platform: {
      airbnb: [
        {
          platform: 'airbnb',
          competitor_name: 'Villa moderne avec piscine - 14 personnes',
          price: 180,
          rating: 4.8,
          review_count: 127,
          distance_km: 2.3,
          similarity_score: 85,
          max_guests: 14,
          bedrooms: 7
        }
      ],
      booking: [
        {
          platform: 'booking',
          competitor_name: 'Appartement avec piscine - 15 personnes',
          price: 175,
          rating: 8.7,
          review_count: 234,
          distance_km: 3.2,
          similarity_score: 82,
          max_guests: 15,
          bedrooms: 7
        }
      ]
    },
    price_analysis: {
      average: 178,
      median: 175,
      min: 165,
      max: 195,
      range: 30
    },
    last_analysis: new Date().toISOString()
  }

  const allCompetitors = Object.values(competitorData.by_platform).flat()

  const getPlatformColor = (platform) => {
    const colors = {
      airbnb: 'bg-red-100 text-red-800',
      booking: 'bg-blue-100 text-blue-800',
      vrbo: 'bg-purple-100 text-purple-800'
    }
    return colors[platform] || 'bg-gray-100 text-gray-800'
  }

  const getSimilarityBadge = (score) => {
    if (score >= 80) return 'bg-green-100 text-green-800'
    if (score >= 60) return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  return (
    <div className="space-y-6">
      {/* Vue d'ensemble */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <Target className="w-8 h-8 text-blue-600 mr-3" />
            <div>
              <p className="text-2xl font-bold text-gray-900">{competitorData.total_competitors}</p>
              <p className="text-sm text-gray-500">Concurrents</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <TrendingUp className="w-8 h-8 text-green-600 mr-3" />
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(competitorData.price_analysis.median)}</p>
              <p className="text-sm text-gray-500">Prix médian</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
              <span className="text-orange-600 font-bold">€</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(competitorData.price_analysis.range)}</p>
              <p className="text-sm text-gray-500">Écart prix</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center">
            <Star className="w-8 h-8 text-yellow-600 mr-3" />
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {(allCompetitors.reduce((sum, c) => sum + (c.rating > 5 ? c.rating / 2 : c.rating), 0) / allCompetitors.length).toFixed(1)}
              </p>
              <p className="text-sm text-gray-500">Note moyenne</p>
            </div>
          </div>
        </div>
      </div>

      {/* Liste des concurrents */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Analyse détaillée</h3>
          <p className="text-sm text-gray-500 mt-1">
            Dernière mise à jour: {new Date(competitorData.last_analysis).toLocaleDateString('fr-FR')}
          </p>
        </div>

        <div className="p-6">
          <div className="space-y-4">
            {allCompetitors.map((competitor, index) => (
              <div key={index} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <h4 className="font-medium text-gray-900 mr-3">
                        {competitor.competitor_name}
                      </h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPlatformColor(competitor.platform)}`}>
                        {competitor.platform}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-1" />
                        <span>{competitor.distance_km} km</span>
                      </div>
                      <div className="flex items-center">
                        <Users className="w-4 h-4 mr-1" />
                        <span>{competitor.max_guests} pers.</span>
                      </div>
                      <div className="flex items-center">
                        <Star className="w-4 h-4 mr-1 text-yellow-500" />
                        <span>{competitor.rating > 5 ? (competitor.rating / 2).toFixed(1) : competitor.rating}/5</span>
                        <span className="text-gray-400 ml-1">({competitor.review_count})</span>
                      </div>
                      <div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSimilarityBadge(competitor.similarity_score)}`}>
                          {competitor.similarity_score}% similaire
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-bold text-gray-900">
                      {formatPrice(competitor.price)}
                    </p>
                    <p className="text-xs text-gray-500">par nuit</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommandations */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
        <h3 className="text-lg font-semibold text-blue-900 mb-4">Recommandations tarifaires</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-4">
            <div className="text-sm text-gray-600 mb-1">Prix compétitif</div>
            <div className="text-xl font-bold text-green-600">
              {formatPrice(competitorData.price_analysis.median * 0.95)}
            </div>
            <div className="text-xs text-gray-500">-5% vs médiane</div>
          </div>

          <div className="bg-white rounded-lg p-4">
            <div className="text-sm text-gray-600 mb-1">Prix marché</div>
            <div className="text-xl font-bold text-blue-600">
              {formatPrice(competitorData.price_analysis.median)}
            </div>
            <div className="text-xs text-gray-500">Prix médian</div>
          </div>

          <div className="bg-white rounded-lg p-4">
            <div className="text-sm text-gray-600 mb-1">Prix premium</div>
            <div className="text-xl font-bold text-purple-600">
              {formatPrice(competitorData.price_analysis.median * 1.1)}
            </div>
            <div className="text-xs text-gray-500">+10% vs médiane</div>
          </div>
        </div>

        <div className="mt-4 p-3 bg-blue-100 rounded-lg">
          <p className="text-sm text-blue-800">
            💡 <strong>Recommandation :</strong> Votre prix actuel de 150€ est légèrement en dessous du marché. 
            Vous pourriez augmenter à {formatPrice(competitorData.price_analysis.median)} pour maximiser vos revenus.
          </p>
        </div>
      </div>
    </div>
  )
}

export default CompetitorAnalysis