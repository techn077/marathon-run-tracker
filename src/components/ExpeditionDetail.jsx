import { useState, Fragment } from 'react'
import ExpeditionBadge from './ExpeditionBadge'
import ExpeditionForm from './ExpeditionForm'
import ShellImage from './ShellImage'
import IncidentImage from './IncidentImage'
import useIsMobile from '../hooks/useIsMobile'
import { IN_PROGRESS, runsOf, startRunOf, runNumbers, runRange, fmtScore } from '../expeditions'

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

export default function ExpeditionDetail({ expedition: e, onDelete, onEdit }) {
  const [confirming, setConfirming] = useState(false)
  const [editing, setEditing] = useState(false)
  const isMobile = useIsMobile()

  const runs = runsOf(e)
  const start = startRunOf(e)
  const nums = runNumbers(e)

  if (editing) {
    return (
      <ExpeditionForm
        initialValues={e}
        isEditing
        onSubmit={data => { onEdit(e.id, data); setEditing(false) }}
        onCancel={() => setEditing(false)}
      />
    )
  }

  return (
    <div>
      <div style={s.card}>
        <div>
          <div style={s.title}>Expedition</div>
          <div style={s.meta}>
            <ExpeditionBadge outcome={e.outcome} />
            <span style={s.metaItem}>{e.date}</span>
            <span style={s.metaItem}>{runRange(e)}</span>
            {e.runner && <span style={s.metaItem}>// {e.runner}</span>}
          </div>
        </div>
        <div>
          <div style={{ ...s.score, color: outcomeColor(e.outcome) }}>{fmtScore(e.score)}</div>
          <div style={s.scoreSub}>{e.outcome === IN_PROGRESS ? 'Score so far' : 'Payout'}</div>
        </div>
      </div>

      {start > 1 && (
        <div style={{ ...s.lockedMsg, marginBottom: 10 }}>
          Joined in progress. Moved to run {start}.
        </div>
      )}

      <div style={s.block}>
        <div style={s.blockLabel}>Runs</div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'repeat(auto-fill, minmax(150px, 1fr))' : 'repeat(auto-fill, minmax(230px, 1fr))',
          gap: 12,
        }}>
          {runs.map((r, i) => (
            <Fragment key={i}>
            {i > 0 && nums[i] !== nums[i - 1] + 1 && (
              <div style={{ gridColumn: '1 / -1', color: 'var(--warn)', fontSize: 16, letterSpacing: 1, padding: '2px 0' }}>
                ⇢ Joined a team: moved from run {nums[i - 1]} to run {nums[i]}
              </div>
            )}
            <div style={{ border: '1px solid var(--border)', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ color: 'var(--green)', fontSize: 20, letterSpacing: 3, textTransform: 'uppercase' }}>Run {nums[i]}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <ShellImage shell={r.shell} size={isMobile ? 130 : 210} />
              </div>
              <div>
                <div style={{ fontSize: 22, color: 'var(--white)' }}>{r.shell}</div>
                <div style={{ fontSize: 16, color: 'var(--off)' }}>{r.map}</div>
                <div style={{ fontSize: 14, color: 'var(--dim)' }}>{teamLabel(r.team_size)}</div>
              </div>
              {r.critical_incident && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                  <IncidentImage incident={r.critical_incident} size={isMobile ? 48 : 64} />
                  <div>
                    <div style={{ fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)' }}>Critical incident</div>
                    <div style={{ fontSize: 18, color: 'var(--warn)' }}>{r.critical_incident}</div>
                  </div>
                </div>
              )}
            </div>
            </Fragment>
          ))}
        </div>
        {runs.length === 0 && <div style={s.lockedMsg}>No runs recorded.</div>}
      </div>

      <div style={s.block}>
        <div style={s.blockLabel}>{e.outcome === IN_PROGRESS ? 'Current Score' : 'Payout'}</div>
        <div style={{ ...s.seriesRow, borderBottom: 'none', color: outcomeColor(e.outcome) }}>
          <span style={s.seriesKey}>{e.outcome === IN_PROGRESS ? 'Not paid out yet' : e.outcome === 'Killed' ? 'Paid out on death' : 'Cashed out'}</span>
          <span style={{ fontSize: 24 }}>{fmtScore(e.score)}</span>
        </div>
        {e.outcome === 'Killed' && (
          <div style={s.lockedMsg}>Points banked up to the run you died in are still paid out.</div>
        )}
      </div>

      <div style={s.actionsRow}>
        <button style={s.editBtn} onClick={() => setEditing(true)}
          onMouseEnter={ev => { ev.target.style.background = 'var(--green)'; ev.target.style.color = 'var(--bg)' }}
          onMouseLeave={ev => { ev.target.style.background = 'transparent'; ev.target.style.color = 'var(--green)' }}
        >{e.outcome === IN_PROGRESS ? '▶ Resume Expedition' : '✎ Edit Expedition'}</button>
      </div>

      <div style={s.deleteSection}>
        <div style={s.deleteLabel}>Danger Zone</div>
        {!confirming ? (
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
