// useState stores values; useEffect runs code when something changes
import { useEffect, useState } from 'react'
// Link is a clickable link; useLocation lets us read a message sent from another page
import { Link, useLocation } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'
// Helper functions
import { listName, calcAge, cleanTerm } from '../utils/format.js'

// The page that lists and searches residents
export default function Residents() {
  // A success message sent by another page (for example "Resident deleted.")
  const flash = useLocation().state?.message
  // What the user typed in the search box
  const [search, setSearch] = useState('')
  // The residents found
  const [rows, setRows] = useState([])
  // How many residents match in total
  const [total, setTotal] = useState(0)
  // True while loading
  const [loading, setLoading] = useState(true)
  // An error message (empty means none)
  const [error, setError] = useState('')

  // Run every time the search text changes
  useEffect(() => {
    // "ignore" becomes true if a newer search started, so old answers are thrown away
    let ignore = false
    // Wait 300 milliseconds after the last key press before searching
    const timer = setTimeout(async () => {
      // Show loading and clear the old error
      setLoading(true)
      setError('')
      // Start building the database question: all columns, count them, sort by name, max 50 rows
      let query = supabase
        .from('residents')
        .select('*', { count: 'exact' })
        .order('last_name')
        .order('first_name')
        .limit(50)
      // Split what the user typed into words, for example "juan cruz" becomes ["juan", "cruz"]
      const words = cleanTerm(search).toLowerCase().split(/\s+/).filter(Boolean)
      // For each word, keep only residents whose search_text contains that word
      for (const word of words) {
        query = query.ilike('search_text', `%${word}%`)
      }
      // Send the question to the database and wait for the answer
      const { data, count, error: err } = await query
      // If a newer search already started, do nothing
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
    // Cleanup: cancel the waiting timer and ignore old answers
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [search])

  return (
    // The page content
    <div>
      {/* Title and Add button on one line */}
      <div className="page-head">
        <h1>Residents</h1>
        <Link className="btn btn-primary" to="/residents/new">+ Add Resident</Link>
      </div>

      {/* Success message and error message */}
      {flash && <div className="alert alert-success">{flash}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* The search box */}
      <div className="card">
        <label htmlFor="search">Search by name, purok or contact number</label>
        <input
          id="search"
          type="search"
          placeholder="Example: juan cruz"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* The results table */}
      <div className="card">
        {/* How many were found */}
        <p className="muted">
          {loading ? 'Searching...' : `Showing ${rows.length} of ${total} resident(s).`}
          {!loading && total > rows.length && ' Type more letters to narrow the list.'}
        </p>
        {/* Table or empty message */}
        {!loading && rows.length === 0 ? (
          <p>No resident found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Sex</th>
                  <th>Age</th>
                  <th>Purok</th>
                  <th>Contact</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {/* One table row for each resident */}
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{listName(r)}</td>
                    <td>{r.sex}</td>
                    <td>{calcAge(r.birth_date)}</td>
                    <td>{r.purok}</td>
                    <td>{r.contact_number || '-'}</td>
                    <td className="actions">
                      <Link className="btn btn-small btn-secondary" to={`/residents/${r.id}`}>View</Link>
                      <Link className="btn btn-small btn-secondary" to={`/residents/${r.id}/edit`}>Edit</Link>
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