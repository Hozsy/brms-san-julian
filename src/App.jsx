// Import the tools that define pages (Routes), one page (Route) and redirects (Navigate)
import { Routes, Route, Navigate } from 'react-router-dom'
// Import the guard that only lets logged-in staff through
import ProtectedRoute from './components/ProtectedRoute.jsx'
// Import the frame (sidebar + content area) shared by most pages
import Layout from './components/Layout.jsx'
// Import every page of the application
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Residents from './pages/Residents.jsx'
import ResidentForm from './pages/ResidentForm.jsx'
import ResidentProfile from './pages/ResidentProfile.jsx'
import Requests from './pages/Requests.jsx'
import RequestForm from './pages/RequestForm.jsx'
import PrintCertificate from './pages/PrintCertificate.jsx'
import Settings from './pages/Settings.jsx'

// The App component lists which address shows which page
export default function App() {
  return (
    // Routes picks the one Route that matches the address in the browser
    <Routes>
      {/* /login is open to everyone */}
      <Route path="/login" element={<Login />} />

      {/* Every route inside this group needs a logged-in user */}
      <Route element={<ProtectedRoute />}>
        {/* Pages inside this group get the sidebar from Layout */}
        <Route element={<Layout />}>
          {/* "/" is the Dashboard */}
          <Route path="/" element={<Dashboard />} />
          {/* List and search residents */}
          <Route path="/residents" element={<Residents />} />
          {/* Add a new resident */}
          <Route path="/residents/new" element={<ResidentForm />} />
          {/* View one resident (:id is replaced by the resident's ID) */}
          <Route path="/residents/:id" element={<ResidentProfile />} />
          {/* Edit one resident */}
          <Route path="/residents/:id/edit" element={<ResidentForm />} />
          {/* List and update requests */}
          <Route path="/requests" element={<Requests />} />
          {/* Create a new request */}
          <Route path="/requests/new" element={<RequestForm />} />
          {/* Barangay details used on certificates */}
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* The print page has NO sidebar, so it is outside Layout */}
        <Route path="/requests/:id/print" element={<PrintCertificate />} />
      </Route>

      {/* Any unknown address goes back to the Dashboard */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}