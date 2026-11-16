import { useState, useMemo } from 'react'
import ExpeditionBadge from './ExpeditionBadge'
import ExpeditionForm from './ExpeditionForm'
import ShellImage from './ShellImage'
import { NOT_COMPLETED as NC, expById, expeditionTotal, chainOf, fmtScore } from '../expeditions'

const s = {
  card: {
    border: '1px solid var(--border)', padding: '16px 18px', marginBottom: 14,
    display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'start',
  },
  title: { fontSize: 28, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--white)', marginBottom: 6 },
  meta: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  metaItem: { fontSize: 15, color: 'var(--dim)', letterSpacing: 0.5 },
  score: { fontSize: 48, textAlign: 'right', lineHeight: 1 },
  scoreSub: { fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)', textAlign: 'right', marginTop: 4 },
  kvRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 },
  kv: { border: '1px solid var(--border)', padding: '10px 14px' },
  kvLabel: { fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)', marginBottom: 6 },
  kvVal: { fontSize: 22, color: 'var(--white)' },
  block: { border: '1px solid var(--border)', padding: '12px 16px', marginBottom: 10 },
  blockLabel: { fontSize: 14, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--dim)', marginBottom: 8 },
  seriesRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
    padding: '5px 0', borderBottom: '1px solid #111', fontSize: 18,
  },
  seriesKey: { fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)' },
  chainRow: {
    display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap',
    padding: '6px 8px', borderBottom: '1px solid #111', fontSize: 16,
  },
  actionsRow: { display: 'flex', gap: 8, marginTop: 20 },
  editBtn: {
    fontFamily: 'var(--font)', fontSize: 18, letterSpacing: 2, textTransform: 'uppercase',
    background: 'transparent', border: '1px solid var(--green)', color: 'var(--green)',
    padding: '7px 0', cursor: 'pointer', transition: 'all 0.15s', flex: 1,
  },
  deleteSection: { marginTop: 24, borderTop: '1px solid var(--border)', paddingTop: 16 },
  deleteLabel: { fontSize: 13, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)', marginBottom: 10 },
  delBtn: {
    fontFamily: 'var(--font)', fontSize: 18, letterSpacing: 2, textTransform: 'uppercase',
    background: 'transparent', border: '1px solid var(--neg)', color: 'var(--neg)',
    padding: '7px 20px', cursor: 'pointer', transition: 'all 0.15s', display: 'block', width: '100%',
  },
  delBtnConfirm: {
    fontFamily: 'var(--font)', fontSize: 18, letterSpacing: 2, textTransform: 'uppercase',
    background: 'var(--neg)', border: '1px solid var(--neg)', color: '#000',
    padding: '7px 20px', cursor: 'pointer', display: 'block', width: '100%',
  },
  cancelBtn: {
    fontFamily: 'var(--font)', fontSize: 16, letterSpacing: 2, textTransform: 'uppercase',
    background: 'transparent', border: '1px solid var(--border2)', color: 'var(--dim)',
    padding: '5px 16px', cursor: 'pointer', marginTop: 8, display: 'block', width: '100%',
  },
  confirmMsg: { fontSize: 16, color: 'var(--neg)', letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase' },
  lockedMsg: { fontSize: 15, color: 'var(--off)', letterSpacing: 0.5, lineHeight: 1.3 },
}

const teamLabel = ts => ({ '3': '3 — Trio', '2': '2 — Duo', '1': '1 — Solo' }[ts] || ts || '—')
const outcomeColor = o => o === 'Cashed out' ? 'var(--pos)' : o === 'Killed' ? 'var(--neg)' : 'var(--warn)'

export default function ExpeditionDetail({ expedition: e, expeditions, onDelete, onEdit }) {
  const [confirming, setConfirming] = useState(false)
  const [editing, setEditing] = useState(false)

  const byId = useMemo(() => expById(expeditions), [expeditions])
  const hasChild = expeditions.some(x => x.continues_from === e.id)
  const parent = e.continues_from ? byId.get(e.continues_from) : null
  const chain = useMemo(() => chainOf(e, expeditions), [e, expeditions])
  const total = expeditionTotal(e, byId)
  const carry = parent && e.outcome !== 'Killed' ? expeditionTotal(parent, byId) : 0

  if (editing) {
    return (
      <ExpeditionForm
        initialValues={e}
        expeditions={expeditions}
        hasChild={hasChild}
        isEditing
        onSubmit={data => { onEdit(e.id, data); setEditing(false) }}
        onCancel={() => setEditing(false)}
      />
    )
  }

  const series = [
    ['Map 1', e.map_1], ['Map 2', e.map_2], ['Map 3', e.map_3], ['Critical incident', e.critical_incident],
  ]

  return (
    <div>
      <div style={s.card}>
        <div>
          <div style={s.title}>Expedition</div>
          <div style={s.meta}>
            <ExpeditionBadge outcome={e.outcome} />
            <span style={s.metaItem}>{e.date}</span>
            {e.runner && <span style={s.metaItem}>// {e.runner}</span>}
          </div>
        </div>
        <div>
          <div style={{ ...s.score, color: outcomeColor(e.outcome) }}>{fmtScore(total)}</div>
          <div style={s.scoreSub}>Total score</div>
        </div>
      </div>

      <div style={s.kvRow}>
        <div style={s.kv}>
          <div style={s.kvLabel}>Runner Shell</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ShellImage shell={e.shell} size={100} />
            <div style={s.kvVal}>{e.shell || '—'}</div>
          </div>
        </div>
        <div style={s.kv}>
          <div style={s.kvLabel}>Team Size</div>
          <div style={{ ...s.kvVal, marginTop: 4 }}>{teamLabel(e.team_size)}</div>
        </div>
      </div>

      <div style={s.block}>
        <div style={s.blockLabel}>Series</div>
        {series.map(([key, val]) => (
          <div key={key} style={s.seriesRow}>
            <span style={s.seriesKey}>{key}</span>
            <span style={{ color: val === NC ? 'var(--dim)' : 'var(--white)' }}>{val}</span>
          </div>
        ))}
      </div>

      <div style={s.block}>
        <div style={s.blockLabel}>Score</div>
        <div style={{ ...s.seriesRow }}><span style={s.seriesKey}>Carried in</span><span>{fmtScore(carry)}</span></div>
        <div style={{ ...s.seriesRow }}>
          <span style={s.seriesKey}>This expedition</span>
          <span>{e.outcome === 'Killed' ? '0' : fmtScore(e.score)}</span>
        </div>
        <div style={{ ...s.seriesRow, borderBottom: 'none', color: outcomeColor(e.outcome) }}>
          <span style={s.seriesKey}>Total recorded</span>
          <span style={{ fontSize: 24 }}>{fmtScore(total)}</span>
        </div>
        {e.outcome === 'Killed' && (
          <div style={s.lockedMsg}>Killed wipes the whole chain, including any score carried in.</div>
        )}
      </div>

      {chain.length > 1 && (
        <div style={s.block}>
          <div style={s.blockLabel}>Chain</div>
          {chain.map((c, i) => (
            <div key={c.id} style={{
              ...s.chainRow,
              background: c.id === e.id ? 'var(--surface2)' : 'transparent',
              borderLeft: c.id === e.id ? '2px solid var(--green)' : '2px solid transparent',
            }}>
              <span style={{ color: 'var(--dim)' }}>{i + 1}</span>
              <span>{c.date}</span>
              <span style={{ color: 'var(--off)' }}>{c.shell}</span>
              <ExpeditionBadge outcome={c.outcome} />
              <span style={{ marginLeft: 'auto', color: outcomeColor(c.outcome) }}>
                {c.outcome === 'Killed' ? '0' : '+' + fmtScore(c.score)}
              </span>
            </div>
          ))}
        </div>
      )}

      <div style={s.actionsRow}>
        <button style={s.editBtn} onClick={() => setEditing(true)}
          onMouseEnter={ev => { ev.target.style.background = 'var(--green)'; ev.target.style.color = 'var(--bg)' }}
          onMouseLeave={ev => { ev.target.style.background = 'transparent'; ev.target.style.color = 'var(--green)' }}
        >✎ Edit Expedition</button>
      </div>

      <div style={s.deleteSection}>
        <div style={s.deleteLabel}>Danger Zone</div>
        {hasChild ? (
          <div style={s.lockedMsg}>
            A later expedition continues this one. Delete the later expedition first.
          </div>
        ) : !confirming ? (
          <button style={s.delBtn} onClick={() => setConfirming(true)}
            onMouseEnter={ev => { ev.target.style.background = '#1f0a08' }}
            onMouseLeave={ev => { ev.target.style.background = 'transparent' }}
          >⚠ Delete This Expedition</button>
        ) : (
          <>
            <div style={s.confirmMsg}>Are you sure? This cannot be undone.</div>
            <button style={s.delBtnConfirm} onClick={() => onDelete(e.id)}>Yes, Delete It</button>
            <button style={s.cancelBtn} onClick={() => setConfirming(false)}
              onMouseEnter={ev => { ev.target.style.color = 'var(--white)'; ev.target.style.borderColor = 'var(--white)' }}
              onMouseLeave={ev => { ev.target.style.color = 'var(--dim)'; ev.target.style.borderColor = 'var(--border2)' }}
            >Cancel</button>
          </>
        )}
      </div>
    </div>
  )
}
