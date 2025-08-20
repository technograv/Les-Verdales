import { useState, useEffect } from 'react'
import { useQuery } from 'react-query'
import { 
  TrendingUp, Calendar, Users, DollarSign, Activity, 
  Settings, BarChart3, PieChart, RefreshCw, AlertTriangle,
  CheckCircle, Clock, MapPin, Target
} from 'lucide-react'
import { 
  getRevenueStats, getOccupancyStats, getCompetitorAnalysis,
  getPricingRecommendations, forceSyncProperty 
} from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import RevenueChart from '../components/admin/RevenueChart'
import OccupancyChart from '../components/admin/OccupancyChart'
import CompetitorAnalysis from '../components/admin/CompetitorAnalysis'
import PricingSettings from '../components/admin/PricingSettings'
import RecentActivity from '../components/admin/RecentActivity'
import CalendarSync from '../components/admin/CalendarSync'

/**
 * Dashboard administrateur pour la gestion et l'analyse de la propriété
 * Affiche les métriques clés, tendances et outils de gestion
 */
const AdminDashboard = () => {
  const [selectedPeriod, setSelectedPeriod] = useState(30)
  const [activeTab, setActiveTab] = useState('overview')
  const [isLoading, setIsLoading] = useState(false)

  const propertyId = 1 // ID de votre propriété

  // Requêtes pour charger les données du dashboard
  const { data: revenueData, refetch: refetchRevenue } = useQuery(
    ['revenue', propertyId, selectedPeriod],
    () => getRevenueStats(propertyId, null, null),
    { refetchInterval: 5 * 60 * 1000 } // Rafraîchir toutes les 5 minutes
  )

  const { data: occupancyData, refetch: refetchOccupancy } = useQuery(
    ['occupancy', propertyId, selectedPeriod],
    () => getOccupancyStats(propertyId, selectedPeriod),
    { refetchInterval: 5 * 60 * 1000 }
  )

  const { data: competitorData, refetch: refetchCompetitors } = useQuery(
    ['competitors', propertyId],
    () => getCompetitorAnalysis(propertyId),
    { refetchInterval: 60 * 60 * 1000 } // Rafraîchir toutes les heures
  )

  const { data: pricingData } = useQuery(
    ['pricing-recommendations', propertyId],
    () => getPricingRecommendations(propertyId),
    { refetchInterval: 30 * 60 * 1000 } // Rafraîchir toutes les 30 minutes
  )

  /**
   * Force la synchronisation avec toutes les plateformes
   */
  const handleForceSync = async () => {
    setIsLoading(true)
    try {
      await forceSyncProperty(propertyId)
      // Rafraîchir toutes les données
      await Promise.all([
        refetchRevenue(),
        refetchOccupancy(), 
        refetchCompetitors()
      ])
      toast.success('Synchronisation terminée avec succès')
    } catch (error) {
      toast.error('Erreur lors de la synchronisation')
    } finally {
      setIsLoading(false)
    }
  }

  // Onglets du dashboard
  const tabs = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: BarChart3 },
    { id: 'calendar', label: 'Calendrier', icon: Calendar },
    { id: 'revenue', label: 'Revenus', icon: DollarSign },
    { id: 'occupancy', label: 'Occupation', icon: PieChart },
    { id: 'competitors', label: 'Concurrence', icon: Target },
    { id: 'pricing', label: 'Tarification', icon: TrendingUp },
    { id: 'settings', label: 'Paramètres', icon: Settings }
  ]

  if (!revenueData || !occupancyData) {
    return <LoadingSpinner text="Chargement du dashboard..." />
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* En-tête */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Administrateur</h1>
          <p className="text-gray-600 mt-1">
            Gestion et optimisation de votre propriété
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Sélecteur de période */}
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(parseInt(e.target.value))}
            className="form-input text-sm"
          >
            <option value={7}>7 derniers jours</option>
            <option value={30}>30 derniers jours</option>
            <option value={90}>90 derniers jours</option>
            <option value={365}>12 derniers mois</option>
          </select>

          {/* Bouton synchronisation */}
          <button
            onClick={handleForceSync}
            disabled={isLoading}
            className="btn-secondary flex items-center"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Sync...' : 'Synchroniser'}
          </button>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="border-b border-gray-200 mb-8">
        <nav className="flex space-x-8">
          {tabs.map((tab) => {
            const IconComponent = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <IconComponent className="w-4 h-4 mr-2" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Contenu des onglets */}
      <div className="space-y-8">
        {/* Vue d'ensemble */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPIs principaux */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-sm border p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Revenus totaux</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'EUR'
                      }).format(revenueData?.revenue?.total || 0)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Taux d'occupation</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {occupancyData?.current_occupancy?.rate || 0}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Réservations directes</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {revenueData?.bookings?.direct || 0}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border p-6">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-orange-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Prix moyen/nuit</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'EUR'
                      }).format(revenueData?.metrics?.estimated_nightly_rate || 0)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Graphiques principaux */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <RevenueChart data={revenueData} period={selectedPeriod} />
              <OccupancyChart data={occupancyData} period={selectedPeriod} />
            </div>

            {/* Alertes et recommandations */}
            {pricingData && (
              <div className="bg-white rounded-xl shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Recommandations automatiques
                </h3>
                <div className="space-y-3">
                  {pricingData.competitor_based?.recommendations?.map((rec, index) => (
                    <div key={index} className="flex items-start p-3 bg-blue-50 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
                      <span className="text-sm text-blue-800">{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Onglet Calendrier */}
        {activeTab === 'calendar' && (
          <CalendarSync propertyId={propertyId} />
        )}

        {/* Onglet Revenus */}
        {activeTab === 'revenue' && (
          <div className="space-y-6">
            <RevenueChart data={revenueData} period={selectedPeriod} detailed={true} />
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Répartition des revenus */}
              <div className="bg-white rounded-xl shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Répartition des revenus
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Réservations directes</span>
                    <span className="font-semibold text-green-600">
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'EUR'
                      }).format(revenueData?.revenue?.direct || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Plateformes externes</span>
                    <span className="font-semibold text-blue-600">
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'EUR'
                      }).format(revenueData?.revenue?.platform || 0)}
                    </span>
                  </div>
                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-900">Total</span>
                      <span className="font-bold text-gray-900">
                        {new Intl.NumberFormat('fr-FR', {
                          style: 'currency',
                          currency: 'EUR'
                        }).format(revenueData?.revenue?.total || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Métriques de performance */}
              <div className="bg-white rounded-xl shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Métriques de performance
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Taux de réservation directe</span>
                    <span className="font-semibold text-blue-600">
                      {revenueData?.metrics?.direct_booking_rate || 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Valeur moyenne réservation</span>
                    <span className="font-semibold text-purple-600">
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'EUR'
                      }).format(revenueData?.metrics?.average_booking_value || 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Onglet Occupation */}
        {activeTab === 'occupancy' && (
          <OccupancyChart data={occupancyData} period={selectedPeriod} detailed={true} />
        )}

        {/* Onglet Concurrence */}
        {activeTab === 'competitors' && (
          <CompetitorAnalysis data={competitorData} propertyId={propertyId} />
        )}

        {/* Onglet Tarification */}
        {activeTab === 'pricing' && (
          <PricingSettings 
            propertyId={propertyId} 
            pricingData={pricingData}
            competitorData={competitorData}
          />
        )}

        {/* Onglet Paramètres */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Paramètres de synchronisation
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-900">Synchronisation automatique</h4>
                    <p className="text-sm text-gray-600">Mise à jour toutes les 15 minutes</p>
                  </div>
                  <div className="flex items-center text-green-600">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    <span className="text-sm font-medium">Activé</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-900">Tarification dynamique</h4>
                    <p className="text-sm text-gray-600">Ajustement automatique des prix</p>
                  </div>
                  <div className="flex items-center text-green-600">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    <span className="text-sm font-medium">Activé</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-900">Analyse concurrentielle</h4>
                    <p className="text-sm text-gray-600">Surveillance quotidienne des prix</p>
                  </div>
                  <div className="flex items-center text-green-600">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    <span className="text-sm font-medium">Activé</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Activité récente */}
            <RecentActivity propertyId={propertyId} />
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard