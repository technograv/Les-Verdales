import { Activity, CheckCircle, AlertCircle, Clock, RefreshCw } from 'lucide-react'

/**
 * Composant d'affichage de l'activité récente
 */
const RecentActivity = ({ propertyId }) => {
  // Données simulées d'activité récente
  const activities = [
    {
      id: 1,
      type: 'sync_success',
      platform: 'airbnb',
      message: 'Synchronisation Airbnb réussie',
      timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      status: 'success'
    },
    {
      id: 2,
      type: 'pricing_update',
      platform: 'system',
      message: 'Prix mis à jour automatiquement: 165€ → 180€',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      status: 'info'
    },
    {
      id: 3,
      type: 'reservation_created',
      platform: 'direct',
      message: 'Nouvelle réservation directe du 15-22 juillet',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      status: 'success'
    },
    {
      id: 4,
      type: 'competitor_analysis',
      platform: 'system',
      message: 'Analyse concurrentielle terminée - 3 nouveaux concurrents détectés',
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      status: 'info'
    },
    {
      id: 5,
      type: 'sync_retry',
      platform: 'booking',
      message: 'Nouvelle tentative de synchronisation Booking.com',
      timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      status: 'warning'
    },
    {
      id: 6,
      type: 'calendar_blocked',
      platform: 'system',
      message: 'Dates bloquées sur toutes les plateformes: 1-7 août',
      timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'success'
    }
  ]

  const getActivityIcon = (type, status) => {
    if (status === 'success') return CheckCircle
    if (status === 'warning') return AlertCircle
    if (type === 'sync_success' || type === 'sync_retry') return RefreshCw
    return Activity
  }

  const getActivityColor = (status) => {
    const colors = {
      success: 'text-green-600 bg-green-100',
      warning: 'text-yellow-600 bg-yellow-100',
      error: 'text-red-600 bg-red-100',
      info: 'text-blue-600 bg-blue-100'
    }
    return colors[status] || colors.info
  }

  const getPlatformBadge = (platform) => {
    const badges = {
      airbnb: 'bg-red-100 text-red-800',
      booking: 'bg-blue-100 text-blue-800',
      vrbo: 'bg-purple-100 text-purple-800',
      direct: 'bg-green-100 text-green-800',
      system: 'bg-gray-100 text-gray-800'
    }
    return badges[platform] || badges.system
  }

  const formatTimeAgo = (timestamp) => {
    const now = new Date()
    const time = new Date(timestamp)
    const diffInMinutes = Math.floor((now - time) / (1000 * 60))
    
    if (diffInMinutes < 1) return 'À l\'instant'
    if (diffInMinutes < 60) return `Il y a ${diffInMinutes}min`
    
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) return `Il y a ${diffInHours}h`
    
    const diffInDays = Math.floor(diffInHours / 24)
    return `Il y a ${diffInDays}j`
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <Activity className="w-5 h-5 mr-2 text-gray-600" />
          Activité récente
        </h3>
        <button className="text-sm text-blue-600 hover:text-blue-700 transition-colors">
          Voir tout
        </button>
      </div>

      <div className="space-y-4">
        {activities.map((activity) => {
          const IconComponent = getActivityIcon(activity.type, activity.status)
          
          return (
            <div key={activity.id} className="flex items-start space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${getActivityColor(activity.status)}`}>
                <IconComponent className="w-4 h-4" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-900 font-medium">
                    {activity.message}
                  </p>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPlatformBadge(activity.platform)}`}>
                      {activity.platform === 'system' ? 'Système' : activity.platform}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center mt-1 text-xs text-gray-500">
                  <Clock className="w-3 h-3 mr-1" />
                  <span>{formatTimeAgo(activity.timestamp)}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Résumé de l'activité */}
      <div className="mt-6 pt-6 border-t">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-lg font-bold text-green-600">
              {activities.filter(a => a.status === 'success').length}
            </div>
            <div className="text-xs text-gray-500">Succès</div>
          </div>
          
          <div>
            <div className="text-lg font-bold text-yellow-600">
              {activities.filter(a => a.status === 'warning').length}
            </div>
            <div className="text-xs text-gray-500">Avertissements</div>
          </div>
          
          <div>
            <div className="text-lg font-bold text-blue-600">
              {activities.length}
            </div>
            <div className="text-xs text-gray-500">Total 24h</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RecentActivity