import { useState, useMemo } from 'react'
import { TrendingUp, TrendingDown, DollarSign, Calendar } from 'lucide-react'

/**
 * Composant graphique pour l'affichage des revenus
 * Affiche l'évolution des revenus avec comparaisons périodiques
 */
const RevenueChart = ({ data, period, detailed = false }) => {
  const [viewMode, setViewMode] = useState('total') // total, direct, platform

  // Calcul des métriques d'évolution (simulation)
  const metrics = useMemo(() => {
    if (!data?.revenue) return null

    const currentRevenue = data.revenue.total
    const previousRevenue = currentRevenue * 0.85 // Simulation période précédente
    const growth = ((currentRevenue - previousRevenue) / previousRevenue) * 100

    return {
      current: currentRevenue,
      previous: previousRevenue,
      growth: growth,
      isPositive: growth > 0
    }
  }, [data])

  // Données simulées pour le graphique (dans un vrai projet, ces données viendraient de l'API)
  const chartData = useMemo(() => {
    const baseRevenue = data?.revenue?.total || 1000
    const days = period || 30
    
    return Array.from({ length: Math.min(days, 30) }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (days - i))
      
      // Simulation de revenus variables avec tendance croissante
      const variation = Math.sin(i * 0.2) * 0.3 + Math.random() * 0.2
      const revenue = Math.max(0, baseRevenue / days * (1 + variation))
      
      return {
        date: date.toISOString().split('T')[0],
        total: Math.round(revenue),
        direct: Math.round(revenue * 0.6),
        platform: Math.round(revenue * 0.4)
      }
    })
  }, [data, period])

  if (!data?.revenue) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  const maxValue = Math.max(...chartData.map(d => d.total))

  return (
    <div className={`bg-white rounded-xl shadow-sm border p-6 ${detailed ? 'col-span-2' : ''}`}>
      {/* En-tête */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <DollarSign className="w-5 h-5 mr-2 text-green-600" />
            Évolution des revenus
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            {period} derniers jours
          </p>
        </div>

        {detailed && (
          <div className="flex space-x-2">
            <button
              onClick={() => setViewMode('total')}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                viewMode === 'total'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Total
            </button>
            <button
              onClick={() => setViewMode('direct')}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                viewMode === 'direct'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Direct
            </button>
            <button
              onClick={() => setViewMode('platform')}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                viewMode === 'platform'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Plateformes
            </button>
          </div>
        )}
      </div>

      {/* Métriques principales */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900">
            {new Intl.NumberFormat('fr-FR', {
              style: 'currency',
              currency: 'EUR',
              maximumFractionDigits: 0
            }).format(data.revenue.total)}
          </p>
          <p className="text-sm text-gray-500">Total</p>
        </div>

        <div className="text-center">
          <p className="text-2xl font-bold text-green-600">
            {new Intl.NumberFormat('fr-FR', {
              style: 'currency',
              currency: 'EUR',
              maximumFractionDigits: 0
            }).format(data.revenue.direct)}
          </p>
          <p className="text-sm text-gray-500">Direct</p>
        </div>

        {metrics && (
          <div className="text-center">
            <div className="flex items-center justify-center">
              {metrics.isPositive ? (
                <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500 mr-1" />
              )}
              <p className={`text-lg font-bold ${
                metrics.isPositive ? 'text-green-600' : 'text-red-600'
              }`}>
                {metrics.isPositive ? '+' : ''}{metrics.growth.toFixed(1)}%
              </p>
            </div>
            <p className="text-sm text-gray-500">vs période précédente</p>
          </div>
        )}
      </div>

      {/* Graphique simple avec barres */}
      <div className="relative">
        <div className="flex items-end space-x-1 h-32">
          {chartData.slice(-14).map((day, index) => {
            const value = day[viewMode] || day.total
            const height = (value / maxValue) * 100

            return (
              <div
                key={day.date}
                className="flex-1 flex flex-col items-center group cursor-pointer"
              >
                <div
                  className={`w-full rounded-t transition-all duration-200 group-hover:opacity-80 ${
                    viewMode === 'direct' 
                      ? 'bg-green-500'
                      : viewMode === 'platform'
                      ? 'bg-purple-500'
                      : 'bg-blue-500'
                  }`}
                  style={{ height: `${height}%` }}
                >
                  {/* Tooltip */}
                  <div className="invisible group-hover:visible absolute z-10 bg-gray-900 text-white text-xs rounded p-2 -mt-8 transform -translate-x-1/2">
                    <div className="font-medium">
                      {new Date(day.date).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short'
                      })}
                    </div>
                    <div>
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'EUR',
                        maximumFractionDigits: 0
                      }).format(value)}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Axe des dates */}
        <div className="flex justify-between mt-2 text-xs text-gray-500">
          <span>
            {new Date(chartData[0]?.date).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short'
            })}
          </span>
          <span>Aujourd'hui</span>
        </div>
      </div>

      {/* Détails supplémentaires pour le mode détaillé */}
      {detailed && (
        <div className="mt-6 pt-6 border-t">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-lg font-bold text-blue-600">
                {data.bookings?.total || 0}
              </p>
              <p className="text-sm text-blue-700">Réservations totales</p>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-lg font-bold text-green-600">
                {new Intl.NumberFormat('fr-FR', {
                  style: 'currency',
                  currency: 'EUR',
                  maximumFractionDigits: 0
                }).format(data.metrics?.average_booking_value || 0)}
              </p>
              <p className="text-sm text-green-700">Valeur moyenne</p>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <p className="text-lg font-bold text-purple-600">
                {data.metrics?.direct_booking_rate || 0}%
              </p>
              <p className="text-sm text-purple-700">Taux direct</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RevenueChart