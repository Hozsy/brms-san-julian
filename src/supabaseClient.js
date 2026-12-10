// Import the function that creates the connection to Supabase
import { createClient } from '@supabase/supabase-js'

// Read the project address from the .env file
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
// Read the publishable key from the .env file
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// If either value is missing, stop with a clear message
if (!supabaseUrl || !supabaseKey) {
  // This message appears in the browser console (F12) to help you fix the .env file
  throw new Error('Missing Supabase settings. Check your .env file and restart npm run dev.')
}

// Create ONE connection and share it with every page that imports it
export const supabase = createClient(supabaseUrl, supabaseKey)