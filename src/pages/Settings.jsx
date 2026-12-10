// useState stores values; useEffect runs code when the page appears
import { useEffect, useState } from 'react'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'

// The page for the barangay details printed on certificates
export default function Settings() {
  // The values in the form
  const [form, setForm] = useState({
    barangay_name: '',
    municipality: '',
    province: '',
    punong_barangay: '',
    secretary_name: '',
  })
  // True while loading
  const [loading, setLoading] = useState(true)
  // True while saving
  const [saving, setSaving] = useState(false)
  // A success message (empty means none)
  const [message, setMessage] = useState('')
  // An error message (empty means none)
  const [error, setError] = useState('')

  // Run once: load the settings row
  useEffect(() => {
    // Helper function
    async function load() {
      // Get the one row with id = 1
      const { data, error: err } = await supabase.from('barangay_settings').select('*').eq('id', 1).single()
      // Show an error or fill the form
      if (err) setError(err.message)
      else
        setForm({
          barangay_name: data.barangay_name,
          municipality: data.municipality,
          province: data.province,
          punong_barangay: data.punong_barangay,
          secretary_name: data.secretary_name,
        })
      // Loading is finished
      setLoading(false)
    }
    load()
  }, [])

  // This runs each time the user types in any box
  function handleChange(e) {
    // Copy the old form and replace only the box that changed
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  // This runs when the form is submitted
  async function handleSubmit(e) {
    // Stop the browser from reloading the page
    e.preventDefault()
    // Show the saving state and clear old messages
    setSaving(true)
    setMessage('')
    setError('')
    // Update the one settings row
    const { error: err } = await supabase
      .from('barangay_settings')
      .update({
        barangay_name: form.barangay_name.trim(),
        municipality: form.municipality.trim(),
        province: form.province.trim(),
        punong_barangay: form.punong_barangay.trim(),
        secretary_name: form.secretary_name.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
    // Saving is finished
    setSaving(false)
    // Show the result
    if (err) setError(err.message)
    else setMessage('Settings saved.')
  }

  // While loading, show a short message
  if (loading) return <p>Loading...</p>

  return (
    // The page content
    <div>
      <h1>Settings</h1>
      <p className="muted">These details are printed on every certificate.</p>

      {/* Messages */}
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* The form */}
      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          {/* Barangay name */}
          <div>
            <label htmlFor="barangay_name">Barangay name *</label>
            <input id="barangay_name" name="barangay_name" required value={form.barangay_name} onChange={handleChange} />
          </div>
          {/* Municipality */}
          <div>
            <label htmlFor="municipality">Municipality</label>
            <input id="municipality" name="municipality" value={form.municipality} onChange={handleChange} />
          </div>
          {/* Province */}
          <div>
            <label htmlFor="province">Province</label>
            <input id="province" name="province" value={form.province} onChange={handleChange} />
          </div>
          {/* Punong Barangay */}
          <div>
            <label htmlFor="punong_barangay">Punong Barangay (full name)</label>
            <input id="punong_barangay" name="punong_barangay" value={form.punong_barangay} onChange={handleChange} />
          </div>
          {/* Barangay Secretary */}
          <div>
            <label htmlFor="secretary_name">Barangay Secretary (full name)</label>
            <input id="secretary_name" name="secretary_name" value={form.secretary_name} onChange={handleChange} />
          </div>
        </div>
        {/* Save button */}
        <div className="button-row">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}