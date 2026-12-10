// useState stores values; useEffect runs code when the page appears
import { useEffect, useState } from 'react'
// useParams reads the :id from the address; useNavigate moves to another page; Link is a link
import { useParams, useNavigate, Link } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'
// Helper functions
import { todayString, cleanTerm } from '../utils/format.js'

// An empty form (used when adding a new resident)
const emptyForm = {
  first_name: '',
  middle_name: '',
  last_name: '',
  suffix: '',
  sex: 'Male',
  birth_date: '',
  civil_status: 'Single',
  purok: '',
  address: '',
  contact_number: '',
  occupation: '',
}

// One page used for BOTH adding and editing a resident
export default function ResidentForm() {
  // If the address has an :id we are editing, otherwise we are adding
  const { id } = useParams()
  // true when editing
  const isEdit = Boolean(id)
  // The page-moving tool
  const navigate = useNavigate()
  // The values typed in the form
  const [form, setForm] = useState(emptyForm)
  // True while saving
  const [saving, setSaving] = useState(false)
  // True while loading an existing resident
  const [loading, setLoading] = useState(isEdit)
  // An error message (empty means none)
  const [error, setError] = useState('')

  // When editing, load the resident's current data into the form
  useEffect(() => {
    // Do nothing when adding
    if (!isEdit) return
    // Helper function to load the data
    async function load() {
      // Get the one resident with this id
      const { data, error: err } = await supabase.from('residents').select('*').eq('id', id).single()
      // Show the error or fill the form
      if (err) {
        setError(err.message)
      } else {
        // Turn empty (null) values into empty text so the boxes work
        setForm({
          ...emptyForm,
          ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? ''])),
        })
      }
      // Loading is finished
      setLoading(false)
    }
    load()
  }, [id, isEdit])

  // This runs each time the user types in any box
  function handleChange(e) {
    // Copy the old form and replace only the box that changed
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  // This runs when the form is submitted
  async function handleSubmit(e) {
    // Stop the browser from reloading the page
    e.preventDefault()
    // Show the saving state and clear the old error
    setSaving(true)
    setError('')

    // Build the data to save: remove extra spaces and turn empty optional boxes into null
    const payload = {
      first_name: form.first_name.trim(),
      middle_name: form.middle_name.trim() || null,
      last_name: form.last_name.trim(),
      suffix: form.suffix.trim() || null,
      sex: form.sex,
      birth_date: form.birth_date,
      civil_status: form.civil_status,
      purok: form.purok.trim(),
      address: form.address.trim() || null,
      contact_number: form.contact_number.trim() || null,
      occupation: form.occupation.trim() || null,
    }

    // DUPLICATE CHECK: look for another resident with the same name and birth date
    let dupQuery = supabase
      .from('residents')
      .select('id')
      .ilike('first_name', cleanTerm(payload.first_name))
      .ilike('last_name', cleanTerm(payload.last_name))
      .eq('birth_date', payload.birth_date)
    // When editing, do not count the resident being edited
    if (isEdit) dupQuery = dupQuery.neq('id', id)
    // Ask the database
    const { data: duplicates, error: dupError } = await dupQuery.limit(1)
    // If the check failed, show the error and stop
    if (dupError) {
      setError(dupError.message)
      setSaving(false)
      return
    }
    // If a duplicate exists, warn the user and stop
    if (duplicates.length > 0) {
      setError('A resident with the same name and birth date is already saved. Search for that resident instead of adding a new one.')
      setSaving(false)
      return
    }

    // Save the data: update the old row when editing, insert a new row when adding
    const result = isEdit
      ? await supabase.from('residents').update(payload).eq('id', id).select('id').single()
      : await supabase.from('residents').insert(payload).select('id').single()

    // Saving is finished
    setSaving(false)
    // If the database refused, show its message and stop
    if (result.error) {
      setError(result.error.message)
      return
    }
    // Open the resident's profile with a success message
    navigate(`/residents/${result.data.id}`, { state: { message: 'Resident saved successfully.' } })
  }

  // While loading an existing resident, show a short message
  if (loading) return <p>Loading...</p>

  return (
    // The page content
    <div>
      {/* Title changes between Add and Edit */}
      <h1>{isEdit ? 'Edit Resident' : 'Add Resident'}</h1>

      {/* Error box */}
      {error && <div className="alert alert-error">{error}</div>}

      {/* The form */}
      <form className="card" onSubmit={handleSubmit}>
        {/* The boxes are placed in a flexible grid */}
        <div className="form-grid">
          {/* First name */}
          <div>
            <label htmlFor="first_name">First name *</label>
            <input id="first_name" name="first_name" required value={form.first_name} onChange={handleChange} />
          </div>
          {/* Middle name */}
          <div>
            <label htmlFor="middle_name">Middle name</label>
            <input id="middle_name" name="middle_name" value={form.middle_name} onChange={handleChange} />
          </div>
          {/* Last name */}
          <div>
            <label htmlFor="last_name">Last name *</label>
            <input id="last_name" name="last_name" required value={form.last_name} onChange={handleChange} />
          </div>
          {/* Suffix */}
          <div>
            <label htmlFor="suffix">Suffix (Jr., Sr., III)</label>
            <input id="suffix" name="suffix" value={form.suffix} onChange={handleChange} />
          </div>
          {/* Sex */}
          <div>
            <label htmlFor="sex">Sex *</label>
            <select id="sex" name="sex" value={form.sex} onChange={handleChange}>
              <option>Male</option>
              <option>Female</option>
            </select>
          </div>
          {/* Birth date (cannot be in the future) */}
          <div>
            <label htmlFor="birth_date">Birth date *</label>
            <input id="birth_date" name="birth_date" type="date" required max={todayString()} value={form.birth_date} onChange={handleChange} />
          </div>
          {/* Civil status */}
          <div>
            <label htmlFor="civil_status">Civil status *</label>
            <select id="civil_status" name="civil_status" value={form.civil_status} onChange={handleChange}>
              <option>Single</option>
              <option>Married</option>
              <option>Widowed</option>
              <option>Separated</option>
            </select>
          </div>
          {/* Purok */}
          <div>
            <label htmlFor="purok">Purok *</label>
            <input id="purok" name="purok" required placeholder="Example: Purok 3" value={form.purok} onChange={handleChange} />
          </div>
          {/* Street or sitio */}
          <div>
            <label htmlFor="address">Street / Sitio</label>
            <input id="address" name="address" value={form.address} onChange={handleChange} />
          </div>
          {/* Contact number */}
          <div>
            <label htmlFor="contact_number">Contact number</label>
            <input id="contact_number" name="contact_number" value={form.contact_number} onChange={handleChange} />
          </div>
          {/* Occupation */}
          <div>
            <label htmlFor="occupation">Occupation</label>
            <input id="occupation" name="occupation" value={form.occupation} onChange={handleChange} />
          </div>
        </div>

        {/* Save and Cancel buttons */}
        <div className="button-row">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Resident'}
          </button>
          <Link className="btn btn-secondary" to={isEdit ? `/residents/${id}` : '/residents'}>Cancel</Link>
        </div>
      </form>
    </div>
  )
}