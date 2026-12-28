import { useLayoutEffect, useRef, useState } from 'react'
import { opening as lay } from './ease.js'

const CUT = { up: [3.5, 3.2], wide: [4.4, 3.4] } // how much of the scene the opening's picture holds, in the film's units; scripts/screens/stills.mjs cuts it to this

/** A film's own picture, so there is something to see before the film can be drawn (and where it cannot be). `opening` is laid exactly where the film draws its first scene. */
export default function Still({ opening, frame, name }) {
  const box = useRef(null)
  const [size, setSize] = useState([innerWidth, innerHeight])
  useLayoutEffect(() => { const see = () => setSize([box.current.clientWidth, box.current.clientHeight]); see(); const o = new ResizeObserver(see); o.observe(box.current); return () => o.disconnect() }, [])
  const kind = size[0] < size[1] ? 'up' : 'wide', { x, y, unit } = lay(...size, frame[kind]), [w, h] = CUT[kind].map((v) => v * unit)
  return (
    <div className="story-still" ref={box} aria-hidden="true">
      {opening ? <img key="open" className="story-first" src={`/story/open-${opening}-${kind}.webp`} alt="" fetchPriority="high" style={{ left: x - w / 2, top: y - h / 2, width: w, height: h }} />
        : <img key={name} src={`/story/${name}${kind === 'up' ? '-up' : ''}.webp`} alt="" />}
    </div>
  )
}
