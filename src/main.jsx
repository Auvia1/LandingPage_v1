import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { MotionConfig } from 'motion/react'

import './site/site.css'
import Nexovai from './site/Nexovai.jsx'

const Auvia = lazy(() => import('./site/Auvia.jsx'))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={<div className="loading" />}>
          <Routes>
            <Route path="/auvia/*" element={<Auvia />} />
            <Route path="*" element={<Nexovai />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionConfig>
  </React.StrictMode>
)
