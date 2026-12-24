export const EXP_OUTCOMES = ['Cashed out', 'Killed', 'In progress']
export const IN_PROGRESS = 'In progress'
// In-progress expeditions have not paid out yet, so they stay out of payout totals
export const isPaid = e => e?.outcome !== IN_PROGRESS
export const CRITICAL_INCIDENTS = ['Upper Complex', 'Pinwheel', 'Tick Queen', 'Cryo Compiler']

export const fmtScore = n => Number(n || 0).toLocaleString()

export const runsOf = e => (Array.isArray(e?.runs) ? e.runs : [])
export const startRunOf = e => e?.start_run || 1
export const lastRunOf = e => startRunOf(e) + Math.max(runsOf(e).length, 1) - 1

export const runRange = e => {
  const a = startRunOf(e), b = lastRunOf(e)
  return a === b ? `Run ${a}` : `Runs ${a}–${b}`
}

export const uniq = arr => [...new Set(arr.filter(Boolean))]
export const shellsUsed = e => uniq(runsOf(e).map(r => r.shell))
export const mapsPlayed = e => uniq(runsOf(e).map(r => r.map))

export const expeditionHas = (e, key, value) => runsOf(e).some(r => r[key] === value)

export function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
