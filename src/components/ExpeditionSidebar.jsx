import { useMemo } from 'react'
import ExpeditionBadge from './ExpeditionBadge'
import { expById, expeditionTotal, fmtScore, seriesPath } from '../expeditions'

const s = {
  sidebar: {
    borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column',
    background: 'var(--bg)', overflow: 'hidden',
  },
  head: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '8px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0,
  },
  headLabel: { fontSize: 14, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--dim)' },
  headCount: { fontSize: 16, color: 'var(--green)' },
  list: { flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch' },
  msg: { padding: '24px 14px', fontSize: 14, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)', textAlign: 'center' },
  item: { padding: '12px 14px', borderBottom: '1px solid #111', cursor: 'pointer', transition: 'background 0.1s' },
  top: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 },
  meta: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
  small: { fontSize: 13, color: 'var(--dim)' },
}

const scoreColor = o => o === 'Cashed out' ? 'var(--pos)' : o === 'Killed' ? 'var(--neg)' : 'var(--warn)'

export default function ExpeditionSidebar({ expeditions, selectedId, onSelect, loading, isMobile }) {
  const byId = useMemo(() => expById(expeditions), [expeditions])
  const style = isMobile
    ? { ...s.sidebar, borderRight: 'none', height: '100%' }
    : { ...s.sidebar, width: 210, minWidth: 210, height: '100%' }

  return (
    <div style={style}>
      {!isMobile && (
        <div style={s.head}>
          <span style={s.headLabel}>Expeditions</span>
          <span style={s.headCount}>{expeditions.length}</span>
        </div>
      )}
      <div style={s.list}>
        {loading && <div style={s.msg}>Loading...</div>}
        {!loading && expeditions.length === 0 && <div style={s.msg}>No expeditions logged</div>}
        {!loading && expeditions.map(e => {
          const active = e.id === selectedId
          const { done, stopped } = seriesPath(e)
          return (
            <div
              key={e.id}
              style={{
                ...s.item,
                background: active ? 'var(--surface2)' : 'transparent',
                borderLeft: active ? '2px solid var(--green)' : '2px solid transparent',
                paddingLeft: active ? 12 : 14,
              }}
              onClick={() => onSelect(e.id)}
            >
              <div style={s.top}>
                <span style={{ fontSize: isMobile ? 18 : 16, color: 'var(--white)' }}>{e.date}</span>
                <span style={{ fontSize: isMobile ? 18 : 16, color: scoreColor(e.outcome) }}>
                  {fmtScore(expeditionTotal(e, byId))}
                </span>
              </div>
              <div style={s.meta}>
                <ExpeditionBadge outcome={e.outcome} />
                <span style={s.small}>{e.shell}</span>
              </div>
              {isMobile && (
                <div style={{ ...s.small, marginTop: 4 }}>
                  {done.join(' → ')}{stopped ? ' → ✕ rest not completed' : ''}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
