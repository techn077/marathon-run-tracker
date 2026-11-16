import { useState, useMemo } from 'react'
import { MAPS, SHELLS, TEAM_SIZES } from '../constants'
import {
  EXP_OUTCOMES, CRITICAL_INCIDENTS, NOT_COMPLETED as NC,
  expById, expeditionTotal, availableParents, fmtScore, localToday,
} from '../expeditions'
import useIsMobile from '../hooks/useIsMobile'

const base = {
  title: {
    fontSize: 16, letterSpacing: 4, textTransform: 'uppercase',
    color: 'var(--green)', marginBottom: 14, paddingBottom: 6,
    borderBottom: '1px solid var(--border)',
  },
  group: { display: 'flex', flexDirection: 'column', gap: 5 },
  label: { fontSize: 14, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--dim)' },
  input: {
    background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--white)',
    fontFamily: 'var(--font)', fontSize: 18, padding: '8px 12px', outline: 'none',
    width: '100%', borderRadius: 0, appearance: 'none', WebkitAppearance: 'none',
    transition: 'border-color 0.1s', colorScheme: 'dark',
  },
  hint: { fontSize: 13, color: 'var(--dim)' },
  sep: { height: 1, background: 'var(--border)', margin: '16px 0' },
  actions: { display: 'flex', gap: 8, marginTop: 18 },
  btn: {
    fontFamily: 'var(--font)', fontSize: 16, letterSpacing: 2, textTransform: 'uppercase',
    padding: '7px 16px', background: 'transparent', border: '1px solid var(--border2)',
    color: 'var(--off)', cursor: 'pointer', flex: 1,
  },
  sum: { border: '1px solid var(--border)', padding: '10px 14px', marginTop: 14 },
  sumRow: { display: 'flex', justifyContent: 'space-between', fontSize: 18, color: 'var(--off)', padding: '2px 0' },
  sumTotal: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
    fontSize: 18, color: 'var(--green)', padding: '6px 0 2px',
    marginTop: 4, borderTop: '1px solid var(--border)',
  },
  sumNote: { fontSize: 15, color: 'var(--off)', marginTop: 6, letterSpacing: 0.5 },
  error: { fontSize: 16, color: 'var(--neg)', letterSpacing: 1, marginTop: 14 },
}

const selectStyle = {
  ...base.input,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5'%3E%3Cpath d='M0 0l4 5 4-5z' fill='%23555'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
  paddingRight: 28, cursor: 'pointer',
}

// Rook is always solo. Stopping at a map marks everything after it as not completed.
function normalize(f) {
  const n = { ...f }
  if (n.shell === 'Rook') n.team_size = '1'
  if (n.map_1 === NC) n.map_2 = NC
  if (n.map_2 === NC) n.map_3 = NC
  if (n.map_3 === NC) n.critical_incident = NC
  return n
}

export default function ExpeditionForm({
  onSubmit, onCancel, expeditions = [], initialValues = null, isEditing = false, hasChild = false,
}) {
  const isMobile = useIsMobile()
  const iv = initialValues
  const [form, setForm] = useState(() => normalize({
    date:              iv?.date || localToday(),
    team_size:         iv?.team_size || '',
    shell:             iv?.shell || '',
    outcome:           iv?.outcome || 'Cashed out',
    map_1:             iv?.map_1 || '',
    map_2:             iv?.map_2 || '',
    map_3:             iv?.map_3 || '',
    critical_incident: iv?.critical_incident || '',
    score:             iv ? String(iv.score ?? '') : '',
    continues_from:    iv?.continues_from || '',
  }))
  const [focused, setFocused] = useState(null)
  const [error, setError] = useState(null)

  const byId = useMemo(() => expById(expeditions), [expeditions])
  const parents = useMemo(() => availableParents(expeditions, iv?.id || null), [expeditions, iv])
  const currentParent = form.continues_from ? byId.get(form.continues_from) : null
  const parentMissing = currentParent && !parents.some(p => p.id === currentParent.id)

  const set = key => e => {
    setError(null)
    const value = e.target.value
    setForm(f => normalize({ ...f, [key]: value }))
  }
  const inp  = key => ({ ...base.input,  borderColor: focused === key ? 'var(--green)' : 'var(--border)' })
  const sel  = key => ({ ...selectStyle, borderColor: focused === key ? 'var(--green)' : 'var(--border)' })
  const foc  = key => () => setFocused(key)
  const blur = () => setFocused(null)

  const isRook = form.shell === 'Rook'
  const isKilled = form.outcome === 'Killed'
  const isContinued = form.outcome === 'Continued'

  const carry = currentParent ? expeditionTotal(currentParent, byId) : 0
  const runScore = isKilled ? 0 : (parseInt(form.score) || 0)
  const total = isKilled ? 0 : carry + runScore

  const notes = {
    'Cashed out': 'Cashed out: the final total is recorded and banked.',
    Continued: 'Continued: this total carries into your next expedition.',
    Killed: carry > 0
      ? `Killed: the ${fmtScore(carry)} carried in is wiped. Total recorded as 0.`
      : 'Killed: score wiped. Total recorded as 0.',
  }

  const validate = () => {
    if (!form.date) return 'Pick a date.'
    if (!form.shell) return 'Select a runner shell.'
    if (!form.team_size) return 'Select a team size.'
    if (!form.map_1) return 'Select Map 1.'
    if (!form.map_2) return 'Select Map 2 or mark it Not completed.'
    if (!form.map_3) return 'Select Map 3 or mark it Not completed.'
    if (!form.critical_incident) return 'Select a critical incident or mark it Not completed.'
    if (isContinued && [form.map_1, form.map_2, form.map_3].some(m => m === NC)) {
      return 'Continued needs all 3 maps completed.'
    }
    if (!isKilled && form.score === '') return 'Enter a run score.'
    return null
  }

  const handleSubmit = () => {
    const err = validate()
    if (err) { setError(err); return }
    onSubmit({
      date: form.date,
      team_size: form.team_size,
      shell: form.shell,
      outcome: form.outcome,
      map_1: form.map_1,
      map_2: form.map_2,
      map_3: form.map_3,
      critical_incident: form.critical_incident,
      score: runScore,
      continues_from: form.continues_from || null,
    })
  }

  const grid = {
    display: 'grid',
    gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
    gap: isMobile ? 12 : 14,
  }

  const mapSelect = (key, label, disabled) => (
    <div style={base.group}>
      <label style={base.label}>{label}</label>
      <select
        value={form[key]} onChange={set(key)}
        style={{ ...sel(key), opacity: disabled ? 0.4 : 1 }}
        onFocus={foc(key)} onBlur={blur} disabled={disabled}
      >
        <option value="">— Select —</option>
        {MAPS.map(m => <option key={m}>{m}</option>)}
        <option value={NC} disabled={isContinued}>{NC}</option>
      </select>
    </div>
  )

  return (
    <div>
      <div style={base.title}>{isEditing ? 'Edit Expedition' : 'Log Expedition'}</div>

      <div style={grid}>
        <div style={base.group}>
          <label style={base.label}>Date</label>
          <input type="date" value={form.date} onChange={set('date')}
            style={inp('date')} onFocus={foc('date')} onBlur={blur} />
        </div>

        <div style={base.group}>
          <label style={base.label}>Team Size</label>
          <select value={form.team_size} onChange={set('team_size')}
            style={{ ...sel('team_size'), opacity: isRook ? 0.4 : 1 }}
            onFocus={foc('team_size')} onBlur={blur} disabled={isRook}>
            <option value="">— Select —</option>
            {TEAM_SIZES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>

        <div style={base.group}>
          <label style={base.label}>Runner Shell</label>
          <select value={form.shell} onChange={set('shell')}
            style={sel('shell')} onFocus={foc('shell')} onBlur={blur}>
            <option value="">— Select —</option>
            {SHELLS.map(sh => <option key={sh}>{sh}</option>)}
          </select>
          {isRook && <span style={{ fontSize: 13, color: 'var(--green)', letterSpacing: 1 }}>✓ Rook is always Solo</span>}
        </div>

        <div style={base.group}>
          <label style={base.label}>Outcome</label>
          <select value={form.outcome} onChange={set('outcome')}
            style={{ ...sel('outcome'), opacity: hasChild ? 0.4 : 1 }}
            onFocus={foc('outcome')} onBlur={blur} disabled={hasChild}>
            {EXP_OUTCOMES.map(o => <option key={o}>{o}</option>)}
          </select>
          {hasChild && <span style={base.hint}>Locked: a later expedition continues this one.</span>}
        </div>
      </div>

      <div style={base.sep} />
      <div style={base.title}>Series</div>
      <div style={grid}>
        {mapSelect('map_1', 'Map 1', false)}
        {mapSelect('map_2', 'Map 2', form.map_1 === NC)}
        {mapSelect('map_3', 'Map 3', form.map_2 === NC)}
        <div style={base.group}>
          <label style={base.label}>Critical Incident</label>
          <select value={form.critical_incident} onChange={set('critical_incident')}
            style={{ ...sel('critical_incident'), opacity: form.map_3 === NC ? 0.4 : 1 }}
            onFocus={foc('critical_incident')} onBlur={blur} disabled={form.map_3 === NC}>
            <option value="">— Select —</option>
            {CRITICAL_INCIDENTS.map(c => <option key={c}>{c}</option>)}
            <option value={NC}>{NC}</option>
          </select>
        </div>
      </div>
      <div style={{ ...base.hint, marginTop: 6 }}>
        Set a map to Not completed if you stopped early. Everything after it follows automatically.
        {isContinued && ' Continued needs all 3 maps completed.'}
      </div>

      <div style={base.sep} />
      <div style={base.title}>Score</div>
      <div style={grid}>
        <div style={base.group}>
          <label style={base.label}>Continues From</label>
          <select value={form.continues_from} onChange={set('continues_from')}
            style={sel('continues_from')} onFocus={foc('continues_from')} onBlur={blur}>
            <option value="">None — new expedition</option>
            {parentMissing && currentParent && (
              <option value={currentParent.id}>
                {currentParent.date} · {currentParent.shell} · {fmtScore(expeditionTotal(currentParent, byId))} carried
              </option>
            )}
            {parents.map(p => (
              <option key={p.id} value={p.id}>
                {p.date} · {p.shell} · {fmtScore(expeditionTotal(p, byId))} carried
              </option>
            ))}
          </select>
          <span style={base.hint}>Lists Continued expeditions that haven't been continued yet.</span>
        </div>

        <div style={base.group}>
          <label style={base.label}>Run Score</label>
          <input type="number" min="0" value={isKilled ? '0' : form.score} onChange={set('score')}
            placeholder="e.g. 1200" disabled={isKilled}
            style={{ ...inp('score'), opacity: isKilled ? 0.4 : 1 }}
            onFocus={foc('score')} onBlur={blur} />
          <span style={base.hint}>{isKilled ? 'Score is wiped when killed' : 'Points for this expedition'}</span>
        </div>
      </div>

      <div style={base.sum}>
        <div style={base.sumRow}><span>Carried in</span><span style={{ color: 'var(--white)' }}>{fmtScore(carry)}</span></div>
        <div style={base.sumRow}><span>This expedition</span><span style={{ color: 'var(--white)' }}>{fmtScore(runScore)}</span></div>
        <div style={base.sumTotal}><span>Total recorded</span><span style={{ fontSize: 26 }}>{fmtScore(total)}</span></div>
        <div style={base.sumNote}>{notes[form.outcome]}</div>
      </div>

      {error && <div style={base.error}>{error}</div>}

      <div style={base.actions}>
        <button style={{ ...base.btn, borderColor: 'var(--green)', color: 'var(--green)' }}
          onClick={handleSubmit}
          onMouseEnter={e => { e.target.style.background = 'var(--green)'; e.target.style.color = 'var(--bg)' }}
          onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--green)' }}
        >{isEditing ? 'Save Changes' : 'Save Expedition'}</button>
        <button style={base.btn} onClick={onCancel}
          onMouseEnter={e => { e.target.style.borderColor = 'var(--white)'; e.target.style.color = 'var(--white)' }}
          onMouseLeave={e => { e.target.style.borderColor = 'var(--border2)'; e.target.style.color = 'var(--off)' }}
        >Cancel</button>
      </div>
    </div>
  )
}
