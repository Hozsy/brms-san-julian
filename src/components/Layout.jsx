
// NavLink = a menu link that knows when it is the current page; Outlet = where the page appears
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'

// The frame shown around every normal page
export default function Layout() {
  // navigate lets the code move to another page
  const navigate = useNavigate()

  // This runs when the Log out button is clicked
  async function handleLogout() {
    // Tell Supabase to end the login
    await supabase.auth.signOut()

    // Go to the login page
    navigate('/login')
  }

  return (
    // The whole screen: top navigation and page content below
    <div className="app-shell">

      {/* The top navigation bar */}
      <header className="topbar">

        {/* Name of the system */}
        <div className="brand">
          <div className="brand-mark">SJ</div>

          <div className="brand-text">
            <strong>Barangay San Julian</strong>
            <span>Records Management System</span>
          </div>
        </div>

        {/* The 4 menu items */}
        <nav className="menu">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/residents">Residents</NavLink>
          <NavLink to="/requests">Requests</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>

        {/* Log out button */}
        <button className="btn btn-logout" onClick={handleLogout}>
          Log out
        </button>

      </header>

      {/* The area where each page is shown */}
      <main className="main">
        <Outlet />
      </main>

    </div>
  )
}
