// useState stores values; useEffect runs code when something changes
import { useEffect, useState } from 'react'
// useNavigate moves to another page; useSearchParams reads ?resident=... from the address; Link is a link
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'
// Helper functions
import { listName, fullName, calcAge, formatDate, refNo, cleanTerm } from '../utils/format.js'

// The page for creating a new document request
export default function RequestForm() {
  // The page-moving tool
  const navigate = useNavigate()
  // Reads the optional ?resident=ID part of the address
  const [params] = useSearchParams()
  // The text typed in the resident search box
  const [search, setSearch] = useState('')
  // The residents found by the search
  const [results, setResults] = useState([])
  // The resident the staff picked (null means none yet)
  const [selected, setSelected] = useState(null)
  // The list of document types for the dropdown
  const [docTypes, setDocTypes] = useState([])
  // The document type the staff picked
  const [docTypeId, setDocTypeId] = useState('')
  // The purpose typed by the staff
  const [purpose, setPurpose] = useState('')
  // True while saving
  const [saving, setSaving] = useState(false)
  // An error message (empty means none)
  const [error, setError] = useState('')

  // Run once: load the document types, and load the resident if the address has ?resident=ID
  useEffect(() => {
    // Helper function
    async function load() {
      // Get only active document types, sorted by name
      const { data, error: err } = await supabase
        .from('document_types')
        .select('id, name')
        .eq('is_active', true)
        .order('name')
      // Show an error or save the list
      if (err) setError(err.message)
      else setDocTypes(data)

      // Check if the address contains ?resident=ID
      const residentId = params.get('resident')
      if (residentId) {
        // Load that resident and select them automatically
        const { data: res } = await supabase.from('residents').select('*').eq('id', residentId).single()
        if (res) setSelected(res)
      }
    }
    load()
  }, [params])

  // Run every time the search text changes (only while no resident is selected)
  useEffect(() => {
    // Do nothing if a resident is already chosen or fewer than 2 letters were typed
    if (selected || search.trim().length < 2) {
      setResults([])
      return
    }
    // "ignore" throws away old answers
    let ignore = false
    // Wait 300 milliseconds after the last key press
    const timer = setTimeout(async () => {
      // Start the database question: max 8 residents sorted by name
      let query = supabase.from('residents').select('*').order('last_name').limit(8)
      // Every typed word must appear in search_text
      for (const word of cleanTerm(search).toLowerCase().split(/\s+/).filter(Boolean)) {
        query = query.ilike('search_text', `%${word}%`)
      }
      // Ask the database
      const { data } = await query
      // Save the answer unless a newer search started
      if (!ignore && data) setResults(data)
    }, 300)
    // Cleanup
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [search, selected])

  // This runs when the form is submitted
  async function handleSubmit(e) {
    // Stop the browser from reloading the page
    e.preventDefault()
    // A resident must be chosen
    if (!selected) {
      setError('Please search for and select a resident first.')
      return
    }
    // Show the saving state and clear the old error
    setSaving(true)
    setError('')
    // Save the new request (status becomes Pending automatically)
    const { data, error: err } = await supabase
      .from('requests')
      .insert({ resident_id: selected.id, document_type_id: docTypeId, purpose: purpose.trim() })
      .select('ref_number, requested_at')
      .single()
    // Saving is finished
    setSaving(false)
    // If the database refused, show its message and stop
    if (err) {
      setError(err.message)
      return
    }
    // Open the Requests page with a success message that includes the new reference number
    navigate('/requests', {
      state: { message: `Request saved. Reference number: ${refNo(data)}. Status: Pending.` },
    })
  }

  return (
    // The page content
    <div>
      <h1>New Request</h1>

      {/* Error box */}
      {error && <div className="alert alert-error">{error}</div>}

      {/* STEP 1: choose the resident */}
      <div className="card">
        <h2>Step 1: Select the resident</h2>
        {selected ? (
          // A resident is chosen: show the details that will be used automatically
          <div>
            <p><strong>{fullName(selected)}</strong></p>
            <p className="muted">
              {calcAge(selected.birth_date)} years old, {selected.civil_status}, {selected.purok}
              {selected.address ? `, ${selected.address}` : ''}. Birth date: {formatDate(selected.birth_date)}
            </p>
            {/* Button to pick a different resident */}
            <button className="btn btn-secondary btn-small" type="button" onClick={() => setSelected(null)}>
              Change resident
            </button>
          </div>
        ) : (
          // No resident chosen yet: show the search box and the results
          <div>
            <label htmlFor="search">Type the resident's name</label>
            <input
              id="search"
              type="search"
              placeholder="Example: juan cruz"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {/* Each found resident is a big button */}
            {results.map((r) => (
              <button
                key={r.id}
                type="button"
                className="result-item"
                onClick={() => {
                  setSelected(r)
                  setSearch('')
                }}
              >
                {listName(r)} <span className="muted">| {r.purok} | born {formatDate(r.birth_date)}</span>
              </button>
            ))}
            {/* Shortcut to add a resident who is not saved yet */}
            <p>
              Resident not found? <Link to="/residents/new">Add a new resident</Link>
            </p>
          </div>
        )}
      </div>

      {/* STEP 2: document type and purpose */}
      <form className="card" onSubmit={handleSubmit}>
        <h2>Step 2: Choose the document</h2>
        {/* Document type dropdown */}
        <label htmlFor="doctype">Document type *</label>
        <select id="doctype" required value={docTypeId} onChange={(e) => setDocTypeId(e.target.value)}>
          <option value="">-- Select a document --</option>
          {docTypes.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        {/* Purpose box */}
        <label htmlFor="purpose">Purpose *</label>
        <input
          id="purpose"
          required
          placeholder="Example: employment requirement"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
        />
        {/* Save and Cancel buttons */}
        <div className="button-row">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Request'}
          </button>
          <Link className="btn btn-secondary" to="/requests">Cancel</Link>
        </div>
      </form>
    </div>
  )
}