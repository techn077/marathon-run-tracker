import { useState, useMemo } from 'react'
import { MAPS, SHELLS, TEAM_SIZES } from '../constants'
import { EXP_OUTCOMES, CRITICAL_INCIDENTS, expById, expeditionTotal, fmtScore } from '../expeditions'

const s = {
  head: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 },
  title: { fontSize: 16, letterSpacing: 4, textTransform: 'uppercase', color: 'var(--green)', flex: 1 },
  btn: {
    fontFamily: 'var(--font)', fontSize: 14, letterSpacing: 2, textTransform: 'uppercase',
    padding: '4px 12px', background: 'transparent', border: '1px solid var(--border2)',
    color: 'var(--off)', cursor: 'pointer',
  },
  filters: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8, marginBottom: 14 },
  fLabel: { fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)', marginBottom: 3 },
  input: {
    background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--white)',
    fontFamily: 'var(--font)', fontSize: 16, padding: '5px 8px', width: '100%',
    borderRadius: 0, colorScheme: 'dark', outline: 'none',
  },
  stats: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8, marginBottom: 14 },
  stat: { border: '1px solid var(--border)', padding: '8px 12px' },
  statLabel: { fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)' },
  statVal: { fontSize: 24, marginTop: 2 },
  box: { border: '1px solid var(--border)', padding: 12, marginBottom: 14, overflowX: 'auto' },
  empty: { fontSize: 16, color: 'var(--dim)', letterSpacing: 2, textTransform: 'uppercase', padding: 24, textAlign: 'center' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 16 },
  th: { textAlign: 'left', fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)', padding: '4px 8px', borderBottom: '1px solid var(--border)' },
  td: { padding: '4px 8px', borderBottom: '1px solid #111', color: 'var(--off)' },
}

const colorOf = o => o === 'Cashed out' ? '#c8ff00' : o === 'Killed' ? '#ff4f3b' : '#ffe566'
const textColor = o => o === 'Cashed out' ? 'var(--pos)' : o === 'Killed' ? 'var(--neg)' : 'var(--warn)'

const EMPTY = { shell: '', map: '', incident: '', outcome: '', team: '', from: '', to: '' }

export default function ExpeditionChart({ expeditions, resets, onBack }) {
  const [f, setF] = useState(EMPTY)
  const [hover, setHover] = useState(null)
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }))

  const byId = useMemo(() => expById(expeditions), [expeditions])

  // oldest first
  const filtered = useMemo(() => {
    return [...expeditions]
      .filter(e =>
        (!f.shell || e.shell === f.shell) &&
        (!f.map || [e.map_1, e.map_2, e.map_3].includes(f.map)) &&
        (!f.incident || e.critical_incident === f.incident) &&
        (!f.outcome || e.outcome === f.outcome) &&
        (!f.team || e.team_size === f.team) &&
        (!f.from || e.date >= f.from) &&
        (!f.to || e.date <= f.to))
      .sort((a, b) => a.date.localeCompare(b.date) || (a.created_at || '').localeCompare(b.created_at || ''))
  }, [expeditions, f])

  const rows = filtered.map(e => ({ e, total: expeditionTotal(e, byId) }))
  const cashed = rows.filter(r => r.e.outcome === 'Cashed out')
  const sum = {
    count: rows.length,
    cashed: cashed.length,
    killed: rows.filter(r => r.e.outcome === 'Killed').length,
    best: cashed.length ? Math.max(...cashed.map(r => r.total)) : 0,
    banked: cashed.reduce((a, r) => a + r.total, 0),
  }

  // chart geometry
  const W = Math.max(520, rows.length * 38 + 70)
  const H = 260
  const padL = 56, padR = 12, padT = 26, padB = 30
  const max = Math.max(100, ...rows.map(r => r.total))
  const niceMax = Math.ceil(max / 100) * 100
  const innerW = W - padL - padR
  const innerH = H - padT - padB
  const slot = rows.length ? innerW / rows.length : innerW
  const barW = Math.min(28, slot * 0.7)
  const y = v => padT + innerH - (v / niceMax) * innerH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => Math.round(niceMax * t))

  // reset markers: boundary before first expedition on/after the reset date
  const markers = resets.map(r => {
    const idx = rows.findIndex(x => x.e.date >= r.reset_date)
    return idx > 0 ? { idx, label: r.label || r.reset_date } : null
  }).filter(Boolean)

  const hasFilters = Object.values(f).some(Boolean)

  const select = (key, label, options) => (
    <div>
      <div style={s.fLabel}>{label}</div>
      <select style={s.input} value={f[key]} onChange={set(key)}>
        <option value="">All</option>
        {options.map(o => typeof o === 'string'
          ? <option key={o} value={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )

  return (
    <div>
      <div style={s.head}>
        <div style={s.title}>Expedition Scores</div>
        {hasFilters && <button style={s.btn} onClick={() => setF(EMPTY)}>Clear</button>}
        <button style={s.btn} onClick={onBack}>← Back</button>
      </div>

      <div style={s.filters}>
        {select('shell', 'Shell', SHELLS)}
        {select('map', 'Map', MAPS)}
        {select('incident', 'Critical incident', CRITICAL_INCIDENTS)}
        {select('outcome', 'Outcome', EXP_OUTCOMES)}
        {select('team', 'Team size', TEAM_SIZES)}
        <div>
          <div style={s.fLabel}>Date from</div>
          <input type="date" style={s.input} value={f.from} onChange={set('from')} />
        </div>
        <div>
          <div style={s.fLabel}>Date to</div>
          <input type="date" style={s.input} value={f.to} onChange={set('to')} />
        </div>
      </div>

      <div style={s.stats}>
        {[
          ['Expeditions', sum.count, 'var(--white)'],
          ['Cashed out', sum.cashed, 'var(--pos)'],
          ['Killed', sum.killed, 'var(--neg)'],
          ['Best total', fmtScore(sum.best), 'var(--warn)'],
          ['Banked', fmtScore(sum.banked), 'var(--pos)'],
        ].map(([l, v, c]) => (
          <div key={l} style={s.stat}>
            <div style={s.statLabel}>{l}</div>
            <div style={{ ...s.statVal, color: c }}>{v}</div>
          </div>
        ))}
      </div>

      <div style={s.box}>
        {rows.length === 0 ? (
          <div style={s.empty}>No expeditions match</div>
        ) : (
          <svg width={W} height={H} style={{ display: 'block', fontFamily: 'var(--font)' }}>
            {ticks.map(t => (
              <g key={t}>
                <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#1a1a1a" />
                <text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="13" fill="#777">{fmtScore(t)}</text>
              </g>
            ))}
            {rows.map((r, i) => {
              const cx = padL + slot * i + slot / 2
              const h = r.e.outcome === 'Killed' ? 3 : Math.max(2, innerH - (y(r.total) - padT))
              return (
                <g key={r.e.id} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={cx - barW / 2} y={padT + innerH - h} width={barW} height={h}
                    fill={colorOf(r.e.outcome)} opacity={hover === null || hover === i ? 1 : 0.5} />
                  <rect x={cx - slot / 2} y={padT} width={slot} height={innerH} fill="transparent" />
                  {(rows.length <= 14 || i % Math.ceil(rows.length / 14) === 0) && (
                    <text x={cx} y={H - 10} textAnchor="middle" fontSize="12" fill="#777">{r.e.date.slice(5)}</text>
                  )}
                </g>
              )
            })}
            {markers.map((m, i) => {
              const x = padL + slot * m.idx
              return (
                <g key={i}>
                  <line x1={x} x2={x} y1={padT - 6} y2={padT + innerH} stroke="#ffe566" strokeDasharray="4 4" />
                  <text x={x + 4} y={padT - 10} fontSize="13" fill="#ffe566">{m.label}</text>
                </g>
              )
            })}
            {hover !== null && rows[hover] && (() => {
              const r = rows[hover]
              const cx = padL + slot * hover + slot / 2
              const tx = Math.min(Math.max(cx, padL + 70), W - 80)
              return (
                <g pointerEvents="none">
                  <rect x={tx - 68} y={padT} width={136} height={44} fill="#0a0a0a" stroke="#333" />
                  <text x={tx} y={padT + 17} textAnchor="middle" fontSize="14" fill="#fff">{r.e.date} · {r.e.shell}</text>
                  <text x={tx} y={padT + 35} textAnchor="middle" fontSize="16" fill={colorOf(r.e.outcome)}>
                    {fmtScore(r.total)} · {r.e.outcome}
                  </text>
                </g>
              )
            })()}
          </svg>
        )}
        <div style={{ display: 'flex', gap: 14, fontSize: 13, color: 'var(--dim)', marginTop: 6, flexWrap: 'wrap' }}>
          {['Cashed out', 'Continued', 'Killed'].map(o => (
            <span key={o}><span style={{ color: colorOf(o) }}>■</span> {o}</span>
          ))}
          <span style={{ color: '#ffe566' }}>┆ reset</span>
        </div>
      </div>

      {rows.length > 0 && (
        <div style={s.box}>
          <table style={s.table}>
            <thead>
              <tr>{['Date', 'Shell', 'Outcome', 'Score', 'Total'].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {[...rows].reverse().map(r => (
                <tr key={r.e.id}>
                  <td style={s.td}>{r.e.date}</td>
                  <td style={s.td}>{r.e.shell}</td>
                  <td style={{ ...s.td, color: textColor(r.e.outcome) }}>{r.e.outcome}</td>
                  <td style={s.td}>{r.e.outcome === 'Killed' ? '0' : fmtScore(r.e.score)}</td>
                  <td style={{ ...s.td, color: textColor(r.e.outcome) }}>{fmtScore(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
