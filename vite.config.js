// Import the function that creates the Vite settings object
import { defineConfig } from 'vite'
// Import the plugin that lets Vite understand React (JSX) code
import react from '@vitejs/plugin-react'

// Export the settings so Vite can read them
export default defineConfig({
  // Turn on the React plugin
  plugins: [react()],
})