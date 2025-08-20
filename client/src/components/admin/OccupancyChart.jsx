import { Calendar, TrendingUp, Users } from 'lucide-react'

/**
 * Composant graphique pour l'affichage du taux d'occupation
 */
const OccupancyChart = ({ data, period, detailed = false }) => {
  // Données simulées si pas de data
  const occupancyData = data || {
    current_occupancy: {
      rate: 78,
      occupied_days: 23,
      total_days: 30,
      period_days: 30
    },
    weekly_trend: [
      { week_start: '2024-01-15', occupancy_rate: 65, occupied_days: 5, total_days: 7 },
      { week_start: '2024-01-22', occupancy_rate: 71, occupied_days: 5, total_days: 7 },
      { week_start: '2024-01-29', occupancy_rate: 86, occupied_days: 6, total_days: 7 },
      { week_start: '2024-02-05', occupancy_rate: 57, occupied_days: 4, total_days: 7 }
    ]
  }

  const maxRate = Math.max(...occupancyData.weekly_trend.map(w => w.occupancy_rate))

  return (
    <div className={`bg-white rounded-xl shadow-sm border p-6 ${detailed ? 'col-span-2' : ''}`}>
      {/* En-tête */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-blue-600" />
            Taux d'occupation
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            {period} derniers jours
          </p>
        </div>
      </div>

      {/* Métrique principale */}
      <div className="text-center mb-6">
        <div className="text-4xl font-bold text-blue-600 mb-2">
          {occupancyData.current_occupancy.rate}%
        </div>
        <div className="text-sm text-gray-600">
          {occupancyData.current_occupancy.occupied_days} jours occupés sur {occupancyData.current_occupancy.total_days}
        </div>
        <div className="flex items-center justify-center mt-2 text-green-600 text-sm">
          <TrendingUp className="w-4 h-4 mr-1" />
          +5% vs mois précédent
        </div>
      </div>

      {/* Graphique en barres simple */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-gray-700">Tendance par semaine</h4>
        <div className="space-y-2">
          {occupancyData.weekly_trend.map((week, index) => (
            <div key={index} className="flex items-center">
              <div className="w-16 text-xs text-gray-500">
                {new Date(week.week_start).toLocaleDateString('fr-FR', { 
                  day: 'numeric', 
                  month: 'short' 
                })}
              </div>
              <div className="flex-1 mx-3">
                <div className="bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(week.occupancy_rate / maxRate) * 100}%` }}
                  ></div>
                </div>
              </div>
              <div className="w-12 text-xs font-medium text-gray-900 text-right">
                {week.occupancy_rate}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {detailed && (
        <div className="mt-6 pt-6 border-t">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Users className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <div className="text-lg font-bold text-blue-900">
                {Math.round(occupancyData.current_occupancy.rate / 7)} %
              </div>
              <div className="text-xs text-blue-700">Taux moyen semaine</div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <Calendar className="w-6 h-6 text-green-600 mx-auto mb-2" />
              <div className="text-lg font-bold text-green-900">
                {occupancyData.current_occupancy.total_days - occupancyData.current_occupancy.occupied_days}
              </div>
              <div className="text-xs text-green-700">Jours disponibles</div>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600 mx-auto mb-2" />
              <div className="text-lg font-bold text-purple-900">
                {Math.max(...occupancyData.weekly_trend.map(w => w.occupancy_rate))}%
              </div>
              <div className="text-xs text-purple-700">Pic d'occupation</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OccupancyChart