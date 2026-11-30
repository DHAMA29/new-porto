import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles/main.css'
import './styles/sections.css'
/* v45: sections.css dipecah 3 file (ukuran aman untuk git web) — urutan
   import dipertahankan sehingga cascade CSS identik dengan sebelumnya. */
import './styles/sections-2.css'
import './styles/sections-3.css'

/* mulai selalu dari atas — splash menunggu scroll pertama */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
