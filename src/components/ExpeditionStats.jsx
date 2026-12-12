import { useMemo } from 'react'
import { fmtScore, localToday } from '../expeditions'

const s = {
  bar: { borderBottom: '1px solid var(--border)', flexShrink: 0 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)' },
  statLabel: { fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--off)', marginBottom: 4 },
  subLabel: { fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--green)', opacity: 0.75, marginTop: 5, marginBottom: 2 },
  allLabel: { fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--dim)', marginTop: 2 },
  divider: { height: 1, background: 'var(--border)', margin: '5px 0' },
}

function compute(list) {
  const scores = list.map(e => e.score || 0)
  return {
    count: list.length,
    cashed: list.filter(e => e.outcome === 'Cashed out').length,
    killed: list.filter(e => e.outcome === 'Killed').length,
    best: scores.length ? Math.max(...scores) : 0,
    banked: scores.reduce((a, b) => a + b, 0),
  }
}

export default function ExpeditionStats({ expeditions, resets, isMobile }) {
  const today = localToday()
  const lastReset = useMemo(() => {
    const past = resets.filter(r => r.reset_date <= today).sort((a, b) => a.reset_date.localeCompare(b.reset_date))
    return past[past.length - 1] || null
  }, [resets, today])

  const all = useMemo(() => compute(expeditions), [expeditions])
  const since = useMemo(
    () => lastReset ? compute(expeditions.filter(e => e.date >= lastReset.reset_date)) : null,
    [expeditions, lastReset]
  )

  const vs = isMobile ? 18 : 24
  const rvs = isMobile ? 15 : 20

  const cols = [
    { label: 'Expeditions', all: all.count,            since: since && since.count,            color: 'var(--white)' },
    { label: 'Cashed out',  all: all.cashed,           since: since && since.cashed,           color: 'var(--pos)' },
    { label: 'Killed',      all: all.killed,           since: since && since.killed,           color: 'var(--neg)' },
    { label: 'Best payout',  all: fmtScore(all.best),   since: since && fmtScore(since.best),   color: 'var(--warn)' },
    { label: 'Total payout',      all: fmtScore(all.banked), since: since && fmtScore(since.banked), color: 'var(--pos)' },
  ]

  return (
    <div style={s.bar}>
      <div style={s.grid}>
        {cols.map((c, i) => (
          <div key={c.label} style={{
            padding: '8px 12px',
            borderRight: i < cols.length - 1 ? '1px solid var(--border)' : 'none',
          }}>
            <div style={s.statLabel}>{c.label}</div>
            <div style={{ fontSize: vs, lineHeight: 1, color: c.color }}>{c.all}</div>
            <div style={s.allLabel}>All Time</div>
            <div style={s.divider} />
            <div style={{ fontSize: rvs, lineHeight: 1, color: since ? c.color : 'var(--dim)' }}>
              {since ? c.since : '—'}
            </div>
            <div style={s.subLabel}>Since Last Reset</div>
          </div>
        ))}
      </div>
    </div>
  )
}
