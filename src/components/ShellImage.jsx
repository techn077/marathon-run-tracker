import { useState } from 'react'
import { supabase } from '../supabase'

// Tries each extension in order until one loads.
// Looks first in the Supabase Storage bucket "shells" (drop files in via the
// Supabase dashboard, no deploy needed), then in the site's /public/shells/ folder.
// File names: <shellname>.<ext> in lowercase, e.g. bishop.png

const EXTENSIONS = ['webp', 'png', 'jpg', 'jpeg']

// Remembers which extension worked (or that none did) per shell, so every
// copy of the same shell on screen starts from the right place.
const resolved = {}

function sourcesFor(shell) {
  const name = shell.toLowerCase().replace(/ /g, '_')
  const remote = EXTENSIONS.map(ext => {
    const { data } = supabase.storage.from('shells').getPublicUrl(`${name}.${ext}`)
    return data.publicUrl
  })
  const local = EXTENSIONS.map(ext => `/shells/${name}.${ext}`)
  return [...remote, ...local]
}

function Inner({ shell, size }) {
  const [extIndex, setExtIndex] = useState(() => resolved[shell] ?? 0)

  const sources = sourcesFor(shell)

  if (extIndex >= sources.length) {
    return (
      <div style={{
        width: size, height: size, flexShrink: 0,
        border: '1px solid var(--border2)',
        background: 'var(--surface2)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 4,
      }}>
        <div style={{
          fontSize: Math.round(size * 0.38),
          color: 'var(--dim)', fontFamily: 'var(--font)',
          lineHeight: 1, letterSpacing: 2,
        }}>
          {shell[0].toUpperCase()}
        </div>
        {size >= 60 && (
          <div style={{
            fontSize: 9, letterSpacing: 1, textTransform: 'uppercase',
            color: 'var(--dim)', fontFamily: 'var(--font)',
          }}>
            No Image
          </div>
        )}
      </div>
    )
  }

  return (
    <img
      key={extIndex}
      src={sources[extIndex]}
      alt={shell}
      width={size}
      height={size}
      onLoad={() => { resolved[shell] = extIndex }}
      onError={() => {
        const next = extIndex + 1
        if (next >= sources.length) resolved[shell] = next
        setExtIndex(next)
      }}
      style={{
        width: size, height: size, flexShrink: 0,
        objectFit: 'cover',
        border: '1px solid var(--border2)',
        display: 'block',
      }}
    />
  )
}

// key={shell} gives each shell a fresh component, so a previous shell's
// "tried every extension" state can never carry over to a different shell.
export default function ShellImage({ shell, size = 100 }) {
  if (!shell) return null
  return <Inner key={shell} shell={shell} size={size} />
}
