// useState stores values that change while the page is open
import { useState } from 'react'
// useNavigate lets the code move to another page
import { useNavigate } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'

// The login page
export default function Login() {
  // The page-moving tool
  const navigate = useNavigate()
  // What the user typed in the email box
  const [email, setEmail] = useState('')
  // What the user typed in the password box
  const [password, setPassword] = useState('')
  // An error message to show (empty means no error)
  const [error, setError] = useState('')
  // True while we wait for Supabase to answer
  const [loading, setLoading] = useState(false)

  // This runs when the form is submitted
  async function handleSubmit(e) {
    // Stop the browser from reloading the page
    e.preventDefault()
    // Show the waiting state and clear the old error
    setLoading(true)
    setError('')
    // Ask Supabase to check the email and password
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
    // The check is finished
    setLoading(false)
    // If Supabase said no, show a friendly message and stop
    if (loginError) {
      setError('Wrong email or password. Please try again.')
      return
    }
    // If it said yes, open the Dashboard
    navigate('/')
  }

  return (
    // Full-screen background
    <div className="login-page">
      {/* The white login box */}
      <form className="login-card" onSubmit={handleSubmit}>
        {/* Titles */}
        <h1>Barangay San Julian</h1>
        <p className="muted">Records Management System</p>

        {/* Show the error box only when there is an error */}
        {error && <div className="alert alert-error">{error}</div>}

        {/* Email box */}
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {/* Password box */}
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {/* Login button (disabled while waiting) */}
        <button className="btn btn-primary btn-wide" type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </div>
  )
}