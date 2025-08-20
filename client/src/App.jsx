import { Routes, Route } from 'react-router-dom'
import { useState } from 'react'
import HomePage from './pages/HomePage'
import BookingPage from './pages/BookingPage'
import ConfirmationPage from './pages/ConfirmationPage'
import AdminDashboard from './pages/AdminDashboard'
import Header from './components/Header'
import Footer from './components/Footer'

function App() {
  const [isAdmin, setIsAdmin] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header isAdmin={isAdmin} setIsAdmin={setIsAdmin} />
      
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/booking" element={<BookingPage />} />
          <Route path="/confirmation/:reservationId" element={<ConfirmationPage />} />
          {isAdmin && (
            <Route path="/admin" element={<AdminDashboard />} />
          )}
        </Routes>
      </main>
      
      <Footer />
    </div>
  )
}

export default App