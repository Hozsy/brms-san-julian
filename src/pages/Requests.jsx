// useState stores values; useEffect runs code when something changes
import { useEffect, useState } from 'react'
// Link is a link; useLocation reads a message sent from another page
import { Link, useLocation } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'
// Helper functions
import { listName, formatDate, refNo, cleanTerm, statusClass } from '../utils/format.js'

// The page that lists requests, filters them and updates their status
export default function Requests() {
  // A success message sent by another page
  const initialFlash = useLocation().state?.message || ''
  // The message currently shown (starts with the sent message)
  const [flash, setFlash] = useState(initialFlash)
  // The text typed in the search box
  const [search, setSearch] = useState('')
  // The chosen status filter ('' means all)
  const [status, setStatus] = useState('')
  // The chosen document type filter ('' means all)
  const [typeId, setTypeId] = useState('')
  // All document types (for the filter dropdown)
  const [docTypes, setDocTypes] = useState([])
  // The requests found
  const [rows, setRows] = useState([])
  // How many requests match in total
  const [total, setTotal] = useState(0)
  // True while loading
  const [loading, setLoading] = useState(true)
  // An error message (empty means none)
  const [error, setError] = useState('')
  // A counter that we increase to make the list reload after a status change
  const [reloadKey, setReloadKey] = useState(0)

  // Load the document types once for the filter dropdown
  useEffect(() => {
    supabase
      .from('document_types')
      .select('id, name')
      .order('name')
      .then(({ data }) => data && setDocTypes(data))
  }, [])

  // Load the requests whenever the search, filters or reloadKey change
  useEffect(() => {
    // "ignore" throws away old answers
    let ignore = false
    // Wait 300 milliseconds after the last key press
    const timer = setTimeout(async () => {
      // Show loading and clear the old error
      setLoading(true)
      setError('')
      // Build the database question. "residents!inner" means each request must have a matching resident,
      // which allows us to search by the resident's name.
      let query = supabase
        .from('requests')
        .select(
          '*, residents!inner(id, first_name, middle_name, last_name, suffix, search_text), document_types(name)',
          { count: 'exact' },
        )
        .order('requested_at', { ascending: false })
        .limit(50)
      // Apply the status filter if one is chosen
      if (status) query = query.eq('status', status)
      // Apply the document type filter if one is chosen
      if (typeId) query = query.eq('document_type_id', typeId)
      // Every typed word must appear in the resident's search_text
      for (const word of cleanTerm(search).toLowerCase().split(/\s+/).filter(Boolean)) {
        query = query.ilike('residents.search_text', `%${word}%`)
      }
      // Ask the database
      const { data, count, error: err } = await query
      // Throw the answer away if a newer search started
      if (ignore) return
      // Show the error or save the rows
      if (err) {
        setError(err.message)
      } else {
        setRows(data)
        setTotal(count ?? data.length)
      }
      // Loading is finished
      setLoading(false)
    }, 300)
    // Cleanup
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [search, status, typeId, reloadKey])

  // Change the status of one request
  async function changeStatus(row, newStatus) {
    // Rejecting needs a confirmation
    if (newStatus === 'Rejected' && !window.confirm('Reject this request?')) return
    // Clear the old messages
    setError('')
    setFlash('')
    // Update the status and the "updated" time in the database
    const { error: err } = await supabase
      .from('requests')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', row.id)
    // If it failed, show the error and stop
    if (err) {
      setError(err.message)
      return
    }
    // Show a success message and reload the list
    setFlash(`${refNo(row)} is now ${newStatus}.`)
    setReloadKey((k) => k + 1)
  }

  return (
    // The page content
    <div>
      {/* Title and New Request button */}
      <div className="page-head">
        <h1>Requests</h1>
        <Link className="btn btn-primary" to="/requests/new">+ New Request</Link>
      </div>

      {/* Messages */}
      {flash && <div className="alert alert-success">{flash}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Search and filters */}
      <div className="card">
        <div className="form-grid">
          {/* Search box */}
          <div>
            <label htmlFor="search">Search by resident name</label>
            <input id="search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {/* Status filter */}
          <div>
            <label htmlFor="status">Status</label>
            <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              <option>Pending</option>
              <option>Approved</option>
              <option>Released</option>
              <option>Rejected</option>
            </select>
          </div>
          {/* Document type filter */}
          <div>
            <label htmlFor="type">Document type</label>
            <select id="type" value={typeId} onChange={(e) => setTypeId(e.target.value)}>
              <option value="">All</option>
              {docTypes.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* The requests table */}
      <div className="card">
        <p className="muted">
          {loading ? 'Loading...' : `Showing ${rows.length} of ${total} request(s).`}
        </p>
        {!loading && rows.length === 0 ? (
          <p>No request found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ref. No.</th>
                  <th>Resident</th>
                  <th>Document</th>
                  <th>Purpose</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {/* One row for each request */}
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{refNo(r)}</td>
                    <td><Link to={`/residents/${r.residents.id}`}>{listName(r.residents)}</Link></td>
                    <td>{r.document_types.name}</td>
                    <td>{r.purpose}</td>
                    <td>{formatDate(r.requested_at)}</td>
                    <td><span className={statusClass(r.status)}>{r.status}</span></td>
                    <td className="actions">
                      {/* Pending: can be approved or rejected */}
                      {r.status === 'Pending' && (
                        <>
                          <button className="btn btn-small btn-primary" onClick={() => changeStatus(r, 'Approved')}>Approve</button>
                          <button className="btn btn-small btn-danger" onClick={() => changeStatus(r, 'Rejected')}>Reject</button>
                        </>
                      )}
                      {/* Approved: can be printed or marked as released */}
                      {r.status === 'Approved' && (
                        <>
                          <Link className="btn btn-small btn-secondary" to={`/requests/${r.id}/print`}>Print</Link>
                          <button className="btn btn-small btn-primary" onClick={() => changeStatus(r, 'Released')}>Mark Released</button>
                        </>
                      )}
                      {/* Released: can be printed again */}
                      {r.status === 'Released' && (
                        <Link className="btn btn-small btn-secondary" to={`/requests/${r.id}/print`}>Print again</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}