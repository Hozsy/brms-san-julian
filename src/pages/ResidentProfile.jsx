// useState stores values; useEffect runs code when the page appears
import { useEffect, useState } from 'react'
// useParams reads the :id; Link is a link; useNavigate moves to another page; useLocation reads sent messages
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'
// Helper functions
import { fullName, calcAge, formatDate, refNo, statusClass } from '../utils/format.js'

// The page that shows one resident and all of that resident's requests
export default function ResidentProfile() {
  // The resident's id from the address
  const { id } = useParams()
  // The page-moving tool
  const navigate = useNavigate()
  // A success message sent by another page
  const flash = useLocation().state?.message
  // The resident's data
  const [resident, setResident] = useState(null)
  // The resident's past requests
  const [history, setHistory] = useState([])
  // True while loading
  const [loading, setLoading] = useState(true)
  // An error message (empty means none)
  const [error, setError] = useState('')

  // Run when the page appears (or when the id changes)
  useEffect(() => {
    // Helper function to load the data
    async function load() {
      // Ask for the resident and the resident's requests at the same time
      const [r, h] = await Promise.all([
        // The resident
        supabase.from('residents').select('*').eq('id', id).single(),
        // The requests, newest first, with the document type name
        supabase
          .from('requests')
          .select('id, ref_number, status, purpose, requested_at, document_types(name)')
          .eq('resident_id', id)
          .order('requested_at', { ascending: false }),
      ])
      // Show an error or save the data
      if (r.error) setError(r.error.message)
      else setResident(r.data)
      if (h.data) setHistory(h.data)
      // Loading is finished
      setLoading(false)
    }
    load()
  }, [id])

  // This runs when the Delete button is clicked
  async function handleDelete() {
    // Ask "Are you sure?" and stop if the user says no
    if (!window.confirm('Delete this resident permanently? This cannot be undone.')) return
    // Ask the database to delete the resident
    const { error: err } = await supabase.from('residents').delete().eq('id', id)
    // If it failed, explain why
    if (err) {
      // Code 23503 means the resident still has requests linked to them
      setError(
        err.code === '23503'
          ? 'This resident has request records, so the resident cannot be deleted.'
          : err.message,
      )
      return
    }
    // Go back to the list with a message
    navigate('/residents', { state: { message: 'Resident deleted.' } })
  }

  // While loading, show a short message
  if (loading) return <p>Loading...</p>
  // If the resident was not found, show the error
  if (!resident) return <div className="alert alert-error">{error || 'Resident not found.'}</div>

  return (
    // The page content
    <div>
      {/* Title and action buttons */}
      <div className="page-head">
        <h1>{fullName(resident)}</h1>
        <div className="button-row">
          <Link className="btn btn-primary" to={`/requests/new?resident=${resident.id}`}>+ New Request</Link>
          <Link className="btn btn-secondary" to={`/residents/${resident.id}/edit`}>Edit</Link>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>

      {/* Messages */}
      {flash && <div className="alert alert-success">{flash}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* The resident's details */}
      <div className="card">
        <h2>Resident Information</h2>
        <dl className="details">
          <div><dt>Sex</dt><dd>{resident.sex}</dd></div>
          <div><dt>Birth date</dt><dd>{formatDate(resident.birth_date)}</dd></div>
          <div><dt>Age</dt><dd>{calcAge(resident.birth_date)}</dd></div>
          <div><dt>Civil status</dt><dd>{resident.civil_status}</dd></div>
          <div><dt>Purok</dt><dd>{resident.purok}</dd></div>
          <div><dt>Street / Sitio</dt><dd>{resident.address || '-'}</dd></div>
          <div><dt>Contact number</dt><dd>{resident.contact_number || '-'}</dd></div>
          <div><dt>Occupation</dt><dd>{resident.occupation || '-'}</dd></div>
        </dl>
      </div>

      {/* The resident's request history */}
      <div className="card">
        <h2>Request History</h2>
        {history.length === 0 ? (
          <p className="muted">This resident has no requests yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ref. No.</th>
                  <th>Document</th>
                  <th>Purpose</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {/* One row for each past request */}
                {history.map((q) => (
                  <tr key={q.id}>
                    <td>{refNo(q)}</td>
                    <td>{q.document_types.name}</td>
                    <td>{q.purpose}</td>
                    <td>{formatDate(q.requested_at)}</td>
                    <td><span className={statusClass(q.status)}>{q.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Back link */}
      <p><Link to="/residents">Back to residents</Link></p>
    </div>
  )
}