import { Link } from 'react-router-dom'
import { Home, Settings } from 'lucide-react'

const Header = ({ isAdmin, setIsAdmin }) => {
  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo et titre */}
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Home className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Villa Direct</h1>
              <p className="text-xs text-gray-500 -mt-1">Réservation sans commission</p>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center space-x-6">
            <Link 
              to="/" 
              className="text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium"
            >
              Accueil
            </Link>

            {/* Bouton admin (développement uniquement) */}
            {process.env.NODE_ENV === 'development' && (
              <button
                onClick={() => setIsAdmin(!isAdmin)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isAdmin 
                    ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>{isAdmin ? 'Mode Admin' : 'Mode Client'}</span>
              </button>
            )}

            {isAdmin && (
              <Link 
                to="/admin" 
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Dashboard
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}

export default Header