import { useState } from 'react'
import { Settings, TrendingUp, Calendar, Percent, Save } from 'lucide-react'
import { formatPrice } from '../../services/api'

/**
 * Composant de configuration des paramètres de tarification
 */
const PricingSettings = ({ propertyId, pricingData, competitorData }) => {
  const [settings, setSettings] = useState({
    base_price: 150,
    weekend_multiplier: 1.3,
    holiday_multiplier: 1.6,
    last_minute_multiplier: 0.8,
    occupancy_threshold_low: 30,
    occupancy_threshold_high: 80,
    low_occupancy_discount: 0.9,
    high_occupancy_premium: 1.15,
    dynamic_pricing_enabled: true,
    competitor_analysis_enabled: true
  })

  const [activeTab, setActiveTab] = useState('basic')

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleSave = () => {
    console.log('Sauvegarde des paramètres:', settings)
    // Ici on enverrait les données à l'API
    alert('Paramètres sauvegardés ! (Mode démo)')
  }

  const tabs = [
    { id: 'basic', label: 'Paramètres de base', icon: Settings },
    { id: 'multipliers', label: 'Multiplicateurs', icon: Percent },
    { id: 'occupancy', label: 'Occupation', icon: TrendingUp },
    { id: 'preview', label: 'Aperçu', icon: Calendar }
  ]

  // Calcul d'aperçu des prix
  const previewPrices = {
    normal: settings.base_price,
    weekend: Math.round(settings.base_price * settings.weekend_multiplier),
    holiday: Math.round(settings.base_price * settings.holiday_multiplier),
    lastMinute: Math.round(settings.base_price * settings.last_minute_multiplier),
    lowOccupancy: Math.round(settings.base_price * settings.low_occupancy_discount),
    highOccupancy: Math.round(settings.base_price * settings.high_occupancy_premium)
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Configuration de la tarification dynamique</h2>
        
        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div>
            <h3 className="font-medium text-blue-900">Tarification automatique</h3>
            <p className="text-sm text-blue-700">
              Les prix sont ajustés automatiquement selon vos paramètres
            </p>
          </div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.dynamic_pricing_enabled}
              onChange={(e) => handleSettingChange('dynamic_pricing_enabled', e.target.checked)}
              className="sr-only"
            />
            <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.dynamic_pricing_enabled ? 'bg-blue-600' : 'bg-gray-300'
            }`}>
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.dynamic_pricing_enabled ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </div>
          </label>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => {
              const IconComponent = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <IconComponent className="w-4 h-4 mr-2" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* Onglet Paramètres de base */}
          {activeTab === 'basic' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prix de base (€/nuit)
                </label>
                <input
                  type="number"
                  value={settings.base_price}
                  onChange={(e) => handleSettingChange('base_price', parseFloat(e.target.value) || 0)}
                  className="form-input w-32"
                  min="0"
                  step="5"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Prix de référence utilisé pour tous les calculs
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.competitor_analysis_enabled}
                      onChange={(e) => handleSettingChange('competitor_analysis_enabled', e.target.checked)}
                      className="form-checkbox"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-700">
                      Analyse concurrentielle automatique
                    </span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1 ml-6">
                    Ajuste les prix selon la concurrence
                  </p>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={true}
                      disabled
                      className="form-checkbox"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-700">
                      Synchronisation multi-plateformes
                    </span>
                  </label>
                  <p className="text-xs text-gray-500 mt-1 ml-6">
                    Toujours activé pour éviter les sur-réservations
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Onglet Multiplicateurs */}
          {activeTab === 'multipliers' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Multiplicateur weekend
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="range"
                      min="1"
                      max="2"
                      step="0.1"
                      value={settings.weekend_multiplier}
                      onChange={(e) => handleSettingChange('weekend_multiplier', parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <span className="w-16 text-sm font-medium">x{settings.weekend_multiplier}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Vendredi et samedi: {formatPrice(previewPrices.weekend)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Multiplicateur jours fériés
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.1"
                      value={settings.holiday_multiplier}
                      onChange={(e) => handleSettingChange('holiday_multiplier', parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <span className="w-16 text-sm font-medium">x{settings.holiday_multiplier}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Jours fériés: {formatPrice(previewPrices.holiday)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Réduction last-minute
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="range"
                      min="0.5"
                      max="1"
                      step="0.05"
                      value={settings.last_minute_multiplier}
                      onChange={(e) => handleSettingChange('last_minute_multiplier', parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <span className="w-16 text-sm font-medium">x{settings.last_minute_multiplier}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Moins de 7 jours: {formatPrice(previewPrices.lastMinute)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Onglet Occupation */}
          {activeTab === 'occupancy' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Seuil occupation faible (%)
                  </label>
                  <input
                    type="number"
                    value={settings.occupancy_threshold_low}
                    onChange={(e) => handleSettingChange('occupancy_threshold_low', parseInt(e.target.value) || 0)}
                    className="form-input w-24"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    En dessous: réduction à {formatPrice(previewPrices.lowOccupancy)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Seuil occupation élevée (%)
                  </label>
                  <input
                    type="number"
                    value={settings.occupancy_threshold_high}
                    onChange={(e) => handleSettingChange('occupancy_threshold_high', parseInt(e.target.value) || 0)}
                    className="form-input w-24"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Au dessus: premium à {formatPrice(previewPrices.highOccupancy)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Réduction faible occupation
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="range"
                      min="0.7"
                      max="1"
                      step="0.05"
                      value={settings.low_occupancy_discount}
                      onChange={(e) => handleSettingChange('low_occupancy_discount', parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <span className="w-16 text-sm font-medium">x{settings.low_occupancy_discount}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Premium forte occupation
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="range"
                      min="1"
                      max="1.5"
                      step="0.05"
                      value={settings.high_occupancy_premium}
                      onChange={(e) => handleSettingChange('high_occupancy_premium', parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <span className="w-16 text-sm font-medium">x{settings.high_occupancy_premium}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Onglet Aperçu */}
          {activeTab === 'preview' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900">Aperçu des prix selon les scénarios</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Prix normal</div>
                  <div className="text-xl font-bold text-gray-900">{formatPrice(previewPrices.normal)}</div>
                  <div className="text-xs text-gray-500">Semaine standard</div>
                </div>

                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="text-sm text-blue-600 mb-1">Weekend</div>
                  <div className="text-xl font-bold text-blue-900">{formatPrice(previewPrices.weekend)}</div>
                  <div className="text-xs text-blue-500">Vendredi & samedi</div>
                </div>

                <div className="bg-purple-50 rounded-lg p-4">
                  <div className="text-sm text-purple-600 mb-1">Jours fériés</div>
                  <div className="text-xl font-bold text-purple-900">{formatPrice(previewPrices.holiday)}</div>
                  <div className="text-xs text-purple-500">Périodes spéciales</div>
                </div>

                <div className="bg-orange-50 rounded-lg p-4">
                  <div className="text-sm text-orange-600 mb-1">Last-minute</div>
                  <div className="text-xl font-bold text-orange-900">{formatPrice(previewPrices.lastMinute)}</div>
                  <div className="text-xs text-orange-500">Moins de 7 jours</div>
                </div>

                <div className="bg-red-50 rounded-lg p-4">
                  <div className="text-sm text-red-600 mb-1">Faible occupation</div>
                  <div className="text-xl font-bold text-red-900">{formatPrice(previewPrices.lowOccupancy)}</div>
                  <div className="text-xs text-red-500">{"<"} {settings.occupancy_threshold_low}% occupé</div>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <div className="text-sm text-green-600 mb-1">Forte occupation</div>
                  <div className="text-xl font-bold text-green-900">{formatPrice(previewPrices.highOccupancy)}</div>
                  <div className="text-xs text-green-500">{">"} {settings.occupancy_threshold_high}% occupé</div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-800 mb-2">Impact estimé</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Revenus supplémentaires estimés: +{Math.round((previewPrices.weekend / previewPrices.normal - 1) * 100)}% les weekends</li>
                  <li>• Optimisation automatique selon la demande</li>
                  <li>• Ajustements en temps réel basés sur la concurrence</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Bouton de sauvegarde */}
        <div className="border-t bg-gray-50 px-6 py-4 rounded-b-xl">
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={!settings.dynamic_pricing_enabled}
              className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4 mr-2" />
              Sauvegarder les paramètres
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PricingSettings