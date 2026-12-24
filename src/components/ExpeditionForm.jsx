import { useState } from 'react'
import { MAPS, SHELLS, TEAM_SIZES } from '../constants'
import { EXP_OUTCOMES, IN_PROGRESS, CRITICAL_INCIDENTS, runsOf, startRunOf, runNumbers, fmtScore, localToday } from '../expeditions'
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
  runBox: { border: '1px solid var(--border)', padding: '10px 12px', marginBottom: 10 },
  runHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  runNum: { fontSize: 18, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--green)' },
  remove: {
    fontFamily: 'var(--font)', fontSize: 14, letterSpacing: 2, textTransform: 'uppercase',
    background: 'transparent', border: '1px solid var(--border2)', color: 'var(--dim)',
    padding: '2px 10px', cursor: 'pointer',
  },
  addBtn: {
    fontFamily: 'var(--font)', fontSize: 16, letterSpacing: 2, textTransform: 'uppercase',
    background: 'transparent', border: '1px dashed var(--green)', color: 'var(--green)',
    padding: '8px 0', cursor: 'pointer', width: '100%',
  },
  error: { fontSize: 16, color: 'var(--neg)', letterSpacing: 1, marginTop: 14 },
}

const selectStyle = {
  ...base.input,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5'%3E%3Cpath d='M0 0l4 5 4-5z' fill='%23555'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
  paddingRight: 28, cursor: 'pointer',
}

const blankRun = (prev) => ({
  map: '',
  shell: prev?.shell || '',
  team_size: prev?.team_size || '',
  critical_incident: '',
  override: '',
})

// Rook can't be played in expeditions
const EXP_SHELLS = SHELLS.filter(sh => sh !== 'Rook')
// Critical incidents can only happen on every 3rd run
const hasIncidentSlot = n => n % 3 === 0

export default function ExpeditionForm({ onSubmit, onCancel, initialValues = null, isEditing = false }) {
  const isMobile = useIsMobile()
  const iv = initialValues
  const [date, setDate] = useState(iv?.date || localToday())
  const [outcome, setOutcome] = useState(iv?.outcome || 'Cashed out')
  const [startRun, setStartRun] = useState(String(startRunOf(iv)))
  const [score, setScore] = useState(iv ? String(iv.score ?? '') : '')
  const [runs, setRuns] = useState(() => {
    const existing = runsOf(iv)
    const stored = runNumbers(iv)
    return existing.length
      ? existing.map((r, i) => ({
          map: r.map || '', shell: r.shell || '', team_size: r.team_size || '',
          critical_incident: r.critical_incident || '',
          // a run that doesn't follow the previous one is a jump (joined a team)
          override: i > 0 && stored[i] !== stored[i - 1] + 1 ? String(stored[i]) : '',
        }))
      : [blankRun(null)]
  })
  const [focused, setFocused] = useState(null)
  const [error, setError] = useState(null)

  const first = Math.max(parseInt(startRun) || 1, 1)
  const nums = []
  runs.forEach((r, i) => {
    const o = parseInt(r.override)
    nums.push(i === 0 ? first : o > 0 ? o : nums[i - 1] + 1)
  })

  const inp = key => ({ ...base.input, borderColor: focused === key ? 'var(--green)' : 'var(--border)' })
  const sel = key => ({ ...selectStyle, borderColor: focused === key ? 'var(--green)' : 'var(--border)' })
  const foc = key => () => setFocused(key)
  const blur = () => setFocused(null)

  const updateRun = (i, patch) => {
    setError(null)
    setRuns(rs => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }
  const addRun = () => setRuns(rs => [...rs, blankRun(rs[rs.length - 1])])
  const removeRun = i => setRuns(rs => rs.filter((_, idx) => idx !== i))

  const validate = () => {
    if (!date) return 'Pick a date.'
    if (runs.length === 0) return 'Add at least one run.'
    for (let i = 0; i < runs.length; i++) {
      const n = nums[i]
      if (i > 0 && n <= nums[i - 1]) return `Run ${n}: run numbers can only go up, not back.`
      if (!runs[i].map) return `Run ${n}: select a map.`
      if (!runs[i].shell) return `Run ${n}: select a shell.`
      if (!runs[i].team_size) return `Run ${n}: select a team size.`
    }
    if (outcome !== IN_PROGRESS && (score === '' || isNaN(parseInt(score)))) return 'Enter the payout.'
    return null
  }

  const handleSubmit = () => {
    const err = validate()
    if (err) { setError(err); return }
    onSubmit({
      date,
      outcome,
      start_run: first,
      runs: runs.map((r, i) => ({
        run_number: nums[i],
        map: r.map, shell: r.shell, team_size: r.team_size,
        critical_incident: hasIncidentSlot(nums[i]) ? (r.critical_incident || '') : '',
      })),
      score: parseInt(score) || 0,
    })
  }

  const grid = { display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 12 : 14 }
  const runGrid = { display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: 10 }

  return (
    <div>
      <div style={base.title}>{isEditing ? 'Edit Expedition' : 'Log Expedition'}</div>

      <div style={grid}>
        <div style={base.group}>
          <label style={base.label}>Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={inp('date')} onFocus={foc('date')} onBlur={blur} />
        </div>
        <div style={base.group}>
          <label style={base.label}>Outcome</label>
          <select value={outcome} onChange={e => setOutcome(e.target.value)}
            style={sel('outcome')} onFocus={foc('outcome')} onBlur={blur}>
            {EXP_OUTCOMES.map(o => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div style={base.group}>
          <label style={base.label}>First Run You Played</label>
          <input type="number" min="1" value={startRun} onChange={e => setStartRun(e.target.value)}
            style={inp('start')} onFocus={foc('start')} onBlur={blur} />
          <span style={base.hint}>Joined a friend mid-expedition? Enter the run you were moved to.</span>
        </div>
      </div>

      <div style={base.sep} />
      <div style={base.title}>Runs</div>

      {runs.map((r, i) => (
        <div key={i} style={base.runBox}>
          <div style={base.runHead}>
            <span style={base.runNum}>Run {nums[i]}</span>
            {i > 0 && nums[i] > nums[i - 1] + 1 && (
              <span style={{ fontSize: 14, color: 'var(--warn)' }}>⇢ jumped from run {nums[i - 1]}</span>
            )}
            {runs.length > 1 && (
              <button type="button" style={base.remove} onClick={() => removeRun(i)}>Remove</button>
            )}
          </div>
          {i > 0 && (
            <div style={{ ...base.group, marginBottom: 10, maxWidth: 260 }}>
              <label style={base.label}>Jumped to run (optional)</label>
              <input type="number" min="1" value={r.override}
                placeholder={`auto: ${nums[i - 1] + 1}`}
                onChange={e => updateRun(i, { override: e.target.value })}
                style={inp(`jump${i}`)} onFocus={foc(`jump${i}`)} onBlur={blur} />
              <span style={base.hint}>Joined a team further along? Enter the run you were moved to.</span>
            </div>
          )}
          <div style={runGrid}>
            <div style={base.group}>
              <label style={base.label}>Map</label>
              <select value={r.map} onChange={e => updateRun(i, { map: e.target.value })}
                style={sel(`map${i}`)} onFocus={foc(`map${i}`)} onBlur={blur}>
                <option value="">— Select —</option>
                {MAPS.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div style={base.group}>
              <label style={base.label}>Shell</label>
              <select value={r.shell} onChange={e => updateRun(i, { shell: e.target.value })}
                style={sel(`shell${i}`)} onFocus={foc(`shell${i}`)} onBlur={blur}>
                <option value="">— Select —</option>
                {(r.shell === 'Rook' ? SHELLS : EXP_SHELLS).map(sh => <option key={sh}>{sh}</option>)}
              </select>
            </div>
            <div style={base.group}>
              <label style={base.label}>Team Size</label>
              <select value={r.team_size} onChange={e => updateRun(i, { team_size: e.target.value })}
                style={sel(`team${i}`)} onFocus={foc(`team${i}`)} onBlur={blur}>
                <option value="">— Select —</option>
                {TEAM_SIZES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            {hasIncidentSlot(first + i) && (
              <div style={base.group}>
                <label style={base.label}>Critical Incident</label>
                <select value={r.critical_incident} onChange={e => updateRun(i, { critical_incident: e.target.value })}
                  style={sel(`ci${i}`)} onFocus={foc(`ci${i}`)} onBlur={blur}>
                  <option value="">None</option>
                  {CRITICAL_INCIDENTS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>
      ))}

      <button type="button" style={base.addBtn} onClick={addRun}
        onMouseEnter={e => { e.target.style.background = 'var(--green)'; e.target.style.color = 'var(--bg)' }}
        onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--green)' }}
      >+ Add Run {nums[nums.length - 1] + 1}</button>
      <div style={{ ...base.hint, marginTop: 6 }}>
        A new run copies the previous run's shell and team size. If you joined a team that was further along, set "Jumped to run" on the next run. Critical incidents (optional) appear on every 3rd run.
      </div>

      <div style={base.sep} />
      <div style={base.title}>{outcome === IN_PROGRESS ? 'Current Score' : 'Payout'}</div>
      <div style={grid}>
        <div style={base.group}>
          <label style={base.label}>{outcome === IN_PROGRESS ? 'Run Score So Far' : 'Run Score Paid Out'}</label>
          <input type="number" min="0" value={score} onChange={e => { setScore(e.target.value); setError(null) }}
            placeholder="e.g. 10000" style={inp('score')} onFocus={foc('score')} onBlur={blur} />
          <span style={base.hint}>
            {outcome === IN_PROGRESS
              ? 'Optional. Not counted in payouts until you reopen this and set Cashed out or Killed.'
              : outcome === 'Killed'
                ? 'Dying still pays out the points banked up to the run you died in.'
                : 'Final score when you cashed out.'}
            {score !== '' && !isNaN(parseInt(score)) ? ` Recording ${fmtScore(parseInt(score))}.` : ''}
          </span>
        </div>
      </div>

      {error && <div style={base.error}>{error}</div>}

      <div style={base.actions}>
        <button style={{ ...base.btn, borderColor: 'var(--green)', color: 'var(--green)' }}
          onClick={handleSubmit}
          onMouseEnter={e => { e.target.style.background = 'var(--green)'; e.target.style.color = 'var(--bg)' }}
          onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--green)' }}
        >{outcome === IN_PROGRESS ? 'Save Progress' : isEditing ? 'Save Changes' : 'Save Expedition'}</button>
        <button style={base.btn} onClick={onCancel}
          onMouseEnter={e => { e.target.style.borderColor = 'var(--white)'; e.target.style.color = 'var(--white)' }}
          onMouseLeave={e => { e.target.style.borderColor = 'var(--border2)'; e.target.style.color = 'var(--off)' }}
        >Cancel</button>
      </div>
    </div>
  )
}
