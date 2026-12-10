// Import React itself
import React from 'react'
// Import the tool that draws React inside the web page
import ReactDOM from 'react-dom/client'
// Import the tool that lets the app have many pages with different addresses
import { BrowserRouter } from 'react-router-dom'
// Import the main App component
import App from './App.jsx'
// Import the design (colors, sizes, layout) for the whole app
import './styles.css'

// Find the empty box with id="root" in index.html and draw the app inside it
ReactDOM.createRoot(document.getElementById('root')).render(
  // StrictMode shows extra warnings while you develop (it does nothing in the final website)
  <React.StrictMode>
    {/* BrowserRouter turns on page navigation for everything inside it */}
    <BrowserRouter>
      {/* The main App component */}
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)