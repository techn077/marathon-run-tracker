import { useState } from 'react'
import { supabase } from '../supabase'

// Critical incident thumbnail. Same idea as ShellImage:
// looks in the Supabase Storage bucket "incidents" first, then /public/incidents/.
// File names are lowercase with underscores: upper_complex.png, pinwheel.webp,
// tick_queen.jpg, cryo_compiler.png (webp, png, jpg, jpeg all work).

const EXTENSIONS = ['webp', 'png', 'jpg', 'jpeg']
const resolved = {}

function sourcesFor(name) {
  const file = name.toLowerCase().replace(/ /g, '_')
  const remote = EXTENSIONS.map(ext => supabase.storage.from('incidents').getPublicUrl(`${file}.${ext}`).data.publicUrl)
  const local = EXTENSIONS.map(ext => `/incidents/${file}.${ext}`)
  return [...remote, ...local]
}

function Inner({ incident, size }) {
  const [idx, setIdx] = useState(() => resolved[incident] ?? 0)
  const sources = sourcesFor(incident)

  if (idx >= sources.length) {
    return (
      <div style={{
        width: size, height: size, flexShrink: 0,
        border: '1px solid var(--border2)', background: 'var(--surface2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--warn)', fontFamily: 'var(--font)', fontSize: Math.round(size * 0.45),
      }}>⚠</div>
    )
  }

  return (
    <img
      key={idx}
      src={sources[idx]}
      alt={incident}
      width={size}
      height={size}
      onLoad={() => { resolved[incident] = idx }}
      onError={() => {
        const next = idx + 1
        if (next >= sources.length) resolved[incident] = next
        setIdx(next)
      }}
      style={{
        width: size, height: size, flexShrink: 0, objectFit: 'cover',
        border: '1px solid var(--border2)', display: 'block',
      }}
    />
  )
}

export default function IncidentImage({ incident, size = 64 }) {
  if (!incident) return null
  return <Inner key={incident} incident={incident} size={size} />
}
