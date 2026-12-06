import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { LangProvider } from './lib/i18n.jsx'
import './index.css'
import './worship-theme.css'
import './pwa-theme.css'
import './components/layout/productCraft.css'
import './styles/motion.css'
import './styles/kdec.css'
import { PwaProvider } from './components/pwa/PwaProvider.jsx'
import { observePhoneViewport } from './lib/phoneViewport.js'
import { MotionProvider } from './motion'

observePhoneViewport(window)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LangProvider>
        <MotionProvider><PwaProvider><App /></PwaProvider></MotionProvider>
      </LangProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)
