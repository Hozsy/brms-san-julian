// useState stores values; useEffect runs code when the page appears
import { useEffect, useState } from 'react'
// Link is a clickable link to another page
import { Link } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'
// Helper functions for names, dates and reference numbers
import { listName, formatDate, refNo, statusClass } from '../utils/format.js'

// The Dashboard page
export default function Dashboard() {
  // The four numbers shown in the top cards
  const [stats, setStats] = useState({ residents: 0, pending: 0, approved: 0, released: 0 })
  // The 5 newest requests
  const [recent, setRecent] = useState([])
  // True while loading
  const [loading, setLoading] = useState(true)
  // An error message (empty means none)
  const [error, setError] = useState('')

  // Run once when the page appears
  useEffect(() => {
    // A helper function that loads everything
    async function load() {
      // Ask for all five things at the same time (faster than one by one)
      const [res, pen, app, rel, rec] = await Promise.all([
        // Count all residents (head:true means "only count, do not send the rows")
        supabase.from('residents').select('*', { count: 'exact', head: true }),
        // Count Pending requests
        supabase.from('requests').select('*', { count: 'exact', head: true }).eq('status', 'Pending'),
        // Count Approved requests
        supabase.from('requests').select('*', { count: 'exact', head: true }).eq('status', 'Approved'),
        // Count Released requests
        supabase.from('requests').select('*', { count: 'exact', head: true }).eq('status', 'Released'),
        // Get the 5 newest requests with the resident and document type names
        supabase
          .from('requests')
          .select('id, ref_number, status, requested_at, residents(first_name, middle_name, last_name, suffix), document_types(name)')
          .order('requested_at', { ascending: false })
          .limit(5),
      ])
      // If any of them failed, show the first error message
      const firstError = res.error || pen.error || app.error || rel.error || rec.error
      if (firstError) {
        setError(firstError.message)
      } else {
        // Save the numbers
        setStats({ residents: res.count, pending: pen.count, approved: app.count, released: rel.count })
        // Save the newest requests
        setRecent(rec.data)
      }
      // Loading is finished
      setLoading(false)
    }
    // Start loading
    load()
  }, [])

  return (
    // The page content
    <div>
      {/* Page title */}
      <h1>Dashboard</h1>

      {/* Two big shortcut buttons */}
      <div className="button-row">
        <Link className="btn btn-primary" to="/residents/new">+ Add Resident</Link>
        <Link className="btn btn-primary" to="/requests/new">+ New Request</Link>
      </div>

      {/* Error box */}
      {error && <div className="alert alert-error">{error}</div>}

      {/* The four number cards */}
      <div className="stats">
        <div className="card stat"><span>Total Residents</span><strong>{stats.residents}</strong></div>
        <div className="card stat"><span>Pending Requests</span><strong>{stats.pending}</strong></div>
        <div className="card stat"><span>Approved (ready to release)</span><strong>{stats.approved}</strong></div>
        <div className="card stat"><span>Released</span><strong>{stats.released}</strong></div>
      </div>

      {/* The recent requests table */}
      <div className="card">
        <h2>Recent Requests</h2>
        {/* Loading text, empty text, or the table */}
        {loading ? (
          <p>Loading...</p>
        ) : recent.length === 0 ? (
          <p className="muted">No requests yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ref. No.</th>
                  <th>Resident</th>
                  <th>Document</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {/* One table row for each request */}
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td>{refNo(r)}</td>
                    <td>{listName(r.residents)}</td>
                    <td>{r.document_types.name}</td>
                    <td>{formatDate(r.requested_at)}</td>
                    <td><span className={statusClass(r.status)}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {/* Link to the full list */}
        <p><Link to="/requests">View all requests</Link></p>
      </div>
    </div>
  )
}