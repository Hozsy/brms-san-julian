// Name for TABLES. Example: "Cruz, Juan Dela Jr."
export function listName(r) {
  // Join first name, middle name and suffix with spaces and skip the empty ones
  const rest = [r.first_name, r.middle_name, r.suffix].filter(Boolean).join(' ')
  // Put the last name first, then a comma, then the rest
  return `${r.last_name}, ${rest}`
}

// Name for CERTIFICATES. Example: "JUAN DELA CRUZ JR."
export function fullName(r) {
  // Join all name parts in normal order, skip the empty ones, and make them capital letters
  return [r.first_name, r.middle_name, r.last_name, r.suffix].filter(Boolean).join(' ').toUpperCase()
}

// Work out the age from a birth date written as "YYYY-MM-DD"
export function calcAge(birthDate) {
  // Split the text into year, month and day numbers
  const [y, m, d] = birthDate.split('-').map(Number)
  // Get today's date
  const today = new Date()
  // Start with the difference between the years
  let age = today.getFullYear() - y
  // Check if the birthday already happened this year
  const hadBirthday =
    today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d)
  // If the birthday has not happened yet, subtract one year
  if (!hadBirthday) age -= 1
  // Give back the final age
  return age
}

// Turn a date into readable text. Example: "December 8, 2026"
export function formatDate(value) {
  // If there is no date, show nothing
  if (!value) return ''
  // This variable will hold the real date object
  let date
  // A date with 10 characters looks like "2026-12-08" (no time)
  if (value.length === 10) {
    // Split it into numbers
    const [y, m, d] = value.split('-').map(Number)
    // Build the date using local time so the day never shifts
    date = new Date(y, m - 1, d)
  } else {
    // Otherwise it is a full timestamp, so let JavaScript read it
    date = new Date(value)
  }
  // Show it in English with the full month name
  return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
}

// Build the request reference number. Example: "SJ-2026-00001"
export function refNo(req) {
  // Take the year from the date the request was made
  const year = new Date(req.requested_at).getFullYear()
  // Pad the counter with zeros so it always has 5 digits
  return `SJ-${year}-${String(req.ref_number).padStart(5, '0')}`
}

// Today's date as "YYYY-MM-DD" (used to stop future birth dates)
export function todayString() {
  // Get today's date
  const t = new Date()
  // Month number with a leading zero
  const mm = String(t.getMonth() + 1).padStart(2, '0')
  // Day number with a leading zero
  const dd = String(t.getDate()).padStart(2, '0')
  // Put the pieces together
  return `${t.getFullYear()}-${mm}-${dd}`
}

// Remove characters that can break a database search
export function cleanTerm(text) {
  // Delete % _ , ( ) and backslash, then remove spaces at the ends
  return text.replace(/[%_,()\\]/g, '').trim()
}

// Colors for the status badges (the names match the CSS classes)
export function statusClass(status) {
  // Return the CSS class for the given status
  return `badge badge-${status.toLowerCase()}`
}