// useState stores values; useEffect runs code when the page appears
import { useEffect, useState } from 'react'
// useParams reads the :id from the address; Link is a link
import { useParams, Link } from 'react-router-dom'
// The shared connection to Supabase
import { supabase } from '../supabaseClient.js'
// Helper functions
import { fullName, calcAge, formatDate, refNo } from '../utils/format.js'

// Replace every {{placeholder}} in the template with the real value
function fillTemplate(template, values) {
  // Start with the original text
  let text = template
  // Go through every placeholder name and value
  for (const [key, value] of Object.entries(values)) {
    // Split the text at the placeholder and join it back using the real value
    text = text.split(`{{${key}}}`).join(value)
  }
  // Give back the finished text
  return text
}

// The printable certificate page
export default function PrintCertificate() {
  // The request id from the address
  const { id } = useParams()
  // The request (with resident and document type)
  const [req, setReq] = useState(null)
  // The barangay settings row
  const [settings, setSettings] = useState(null)
  // An error message (empty means none)
  const [error, setError] = useState('')

  // Run when the page appears
  useEffect(() => {
    // Helper function to load the data
    async function load() {
      // Get the request together with the full resident row and the document template
      const r = await supabase
        .from('requests')
        .select('*, residents(*), document_types(name, body_template)')
        .eq('id', id)
        .single()
      // Get the one settings row
      const s = await supabase.from('barangay_settings').select('*').eq('id', 1).single()
      // Show an error or save the data
      if (r.error) setError(r.error.message)
      else setReq(r.data)
      if (s.data) setSettings(s.data)
    }
    load()
  }, [id])

  // Show an error if something went wrong
  if (error) return <div className="alert alert-error">{error}</div>
  // Show a loading message until everything arrives
  if (!req || !settings) return <p className="center-message">Loading...</p>

  // Shortcut names
  const resident = req.residents
  // Only Approved or Released requests may be printed
  const canPrint = req.status === 'Approved' || req.status === 'Released'

  // Build "Barangay San Julian, Municipality, Province" and skip empty parts
  const barangayAddress = [`Barangay ${settings.barangay_name}`, settings.municipality, settings.province]
    .filter(Boolean)
    .join(', ')
  // Build the resident's address from purok and street, skipping empty parts
  const residentAddress = [resident.purok, resident.address].filter(Boolean).join(', ')

  // Fill the template with the real values
  const body = fillTemplate(req.document_types.body_template, {
    full_name: fullName(resident),
    age: String(calcAge(resident.birth_date)),
    civil_status: resident.civil_status.toLowerCase(),
    resident_address: residentAddress,
    barangay_address: barangayAddress,
    purpose: req.purpose,
    date_issued: formatDate(new Date().toISOString()),
  })

  // Check if the settings are still incomplete
  const settingsIncomplete = !settings.municipality || !settings.province || !settings.punong_barangay

  return (
    // The whole page
    <div className="print-page">
      {/* This bar is hidden when printing (class "no-print") */}
      <div className="no-print print-bar">
        {/* Back link */}
        <Link className="btn btn-secondary" to="/requests">Back to requests</Link>
        {/* Print button: opens the browser print window */}
        <button className="btn btn-primary" onClick={() => window.print()} disabled={!canPrint}>
          Print certificate
        </button>
      </div>

      {/* Warning when the request is not approved yet */}
      {!canPrint && (
        <div className="alert alert-error no-print">
          This request is {req.status}. Only Approved or Released requests can be printed.
        </div>
      )}
      {/* Warning when the barangay details are incomplete */}
      {settingsIncomplete && (
        <div className="alert alert-error no-print">
          The barangay details are incomplete. Open Settings and fill in the municipality, province and Punong Barangay.
        </div>
      )}

      {/* The certificate paper */}
      <div className="certificate">
        {/* Header lines (empty ones are skipped) */}
        <div className="cert-header">
          <p>Republic of the Philippines</p>
          {settings.province && <p>Province of {settings.province}</p>}
          {settings.municipality && <p>Municipality of {settings.municipality}</p>}
          <p><strong>Barangay {settings.barangay_name}</strong></p>
          <p>OFFICE OF THE PUNONG BARANGAY</p>
        </div>

        {/* Title: the document type name in capital letters */}
        <h1 className="cert-title">{req.document_types.name.toUpperCase()}</h1>

        {/* Reference number */}
        <p className="cert-ref">Reference No.: {refNo(req)}</p>

        {/* The body: each blank-line-separated part becomes one paragraph */}
        <div className="cert-body">
          {body.split('\n\n').map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {/* Signature area */}
        <div className="cert-signatures">
          {/* Left: Barangay Secretary */}
          <div>
            <p className="sig-name">{settings.secretary_name.toUpperCase() || ' '}</p>
            <p>Barangay Secretary</p>
          </div>
          {/* Right: Punong Barangay */}
          <div>
            <p className="sig-name">{settings.punong_barangay.toUpperCase() || ' '}</p>
            <p>Punong Barangay</p>
          </div>
        </div>
      </div>
    </div>
  )
}