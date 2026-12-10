// useState stores values that change; useEffect runs code when the page appears
import { useEffect, useState } from 'react'
// Navigate redirects to another page; Outlet shows the page inside this guard
import { Navigate, Outlet } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'

// This component checks if someone is logged in
export default function ProtectedRoute() {
  // session holds the login information (or null when nobody is logged in)
  const [session, setSession] = useState(null)
  // loading is true until we finish checking the login
  const [loading, setLoading] = useState(true)

  // Run this block once when the guard first appears
  useEffect(() => {
    // Ask Supabase if there is a saved login in this browser
    supabase.auth.getSession().then(({ data }) => {
      // Remember the answer
      setSession(data.session)
      // We finished checking
      setLoading(false)
    })
    // Also listen for later logins and logouts
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      // Update the stored session whenever it changes
      setSession(newSession)
    })
    // When the guard disappears, stop listening
    return () => listener.subscription.unsubscribe()
  }, [])

  // While checking, show a short message
  if (loading) return <p className="center-message">Loading...</p>
  // If nobody is logged in, send the visitor to the login page
  if (!session) return <Navigate to="/login" replace />
  // Otherwise show the requested page
  return <Outlet />
}