import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import TradesPage from './pages/TradesPage'
import './App.css'

function AppRoutes() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <div className="loading-screen">Loading…</div>
  return (
    <Routes>
      <Route
        path="/"
        element={user ? <TradesPage /> : <LandingPage />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <LoginPage />}
      />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
