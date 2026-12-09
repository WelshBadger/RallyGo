import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { isNative } from './lib/native'
import '@fontsource-variable/bricolage-grotesque/wdth.css'
import './index.css'

// The app-store build ships its files inside the app, so it needs no service worker.
if (!isNative && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => reg.update()).catch(() => {})
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster position="top-center" toastOptions={{ style: { background: '#2b2b2b', color: '#fff', borderRadius: '10px' } }} />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
