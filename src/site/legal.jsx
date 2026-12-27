// The legal pages are plain HTML, so they can be read without scripts. This only makes the wordmark at the foot liquid.
import { createRoot } from 'react-dom/client'
import { LiquidMark } from './Liquid.jsx'

createRoot(document.querySelector('.footer-mark')).render(<LiquidMark />)
