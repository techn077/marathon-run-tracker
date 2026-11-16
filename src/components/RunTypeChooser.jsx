const s = {
  title: {
    fontSize: 16, letterSpacing: 4, textTransform: 'uppercase',
    color: 'var(--green)', marginBottom: 14, paddingBottom: 6,
    borderBottom: '1px solid var(--border)',
  },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 },
  card: {
    border: '1px solid var(--border2)', padding: 18, cursor: 'pointer',
    background: 'var(--bg)', color: 'var(--white)', textAlign: 'left',
    fontFamily: 'var(--font)', transition: 'border-color 0.1s',
  },
  cardTitle: { fontSize: 26, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--green)', marginBottom: 6 },
  cardText: { fontSize: 16, color: 'var(--off)', lineHeight: 1.3 },
  cancel: {
    fontFamily: 'var(--font)', fontSize: 16, letterSpacing: 2, textTransform: 'uppercase',
    padding: '5px 16px', background: 'transparent', border: '1px solid var(--border2)',
    color: 'var(--off)', cursor: 'pointer', marginTop: 16,
  },
}

export default function RunTypeChooser({ onChoose, onCancel }) {
  const hover = e => { e.currentTarget.style.borderColor = 'var(--green)' }
  const leave = e => { e.currentTarget.style.borderColor = 'var(--border2)' }

  return (
    <div>
      <div style={s.title}>New Run</div>
      <div style={s.grid}>
        <button style={s.card} onClick={() => onChoose('extraction')} onMouseEnter={hover} onMouseLeave={leave}>
          <div style={s.cardTitle}>Extraction</div>
          <div style={s.cardText}>Single run. Credits, map, outcome, shell, modes, and notes.</div>
        </button>
        <button style={s.card} onClick={() => onChoose('expedition')} onMouseEnter={hover} onMouseLeave={leave}>
          <div style={s.cardTitle}>Expedition</div>
          <div style={s.cardText}>Three-map series with a critical incident. Tracked by run score.</div>
        </button>
      </div>
      <button style={s.cancel} onClick={onCancel}>Cancel</button>
    </div>
  )
}
