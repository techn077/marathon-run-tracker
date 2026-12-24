export const EXP_OUTCOMES = ['Cashed out', 'Killed', 'In progress']
export const IN_PROGRESS = 'In progress'
// In-progress expeditions have not paid out yet, so they stay out of payout totals
export const isPaid = e => e?.outcome !== IN_PROGRESS
export const CRITICAL_INCIDENTS = ['Upper Complex', 'Pinwheel', 'Tick Queen', 'Cryo Compiler']

export const fmtScore = n => Number(n || 0).toLocaleString()

export const runsOf = e => (Array.isArray(e?.runs) ? e.runs : [])
export const startRunOf = e => e?.start_run || 1

// Actual run number of every run. Joining a team mid-expedition moves you up to
// their run, so a run can carry its own number; otherwise it follows the previous run.
export function runNumbers(e) {
  const nums = []
  runsOf(e).forEach((r, i) => {
    const n = parseInt(r.run_number)
    nums.push(n > 0 ? n : i === 0 ? startRunOf(e) : nums[i - 1] + 1)
  })
  return nums
}

export const lastRunOf = e => {
  const nums = runNumbers(e)
  return nums.length ? nums[nums.length - 1] : startRunOf(e)
}

// "Run 5", "Runs 1–3", or "Runs 1–2, 5–7" when the expedition jumped ahead
export const runRange = e => {
  const nums = runNumbers(e)
  if (!nums.length) return `Run ${startRunOf(e)}`
  const parts = []
  let a = nums[0], b = nums[0]
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === b + 1) b = nums[i]
    else { parts.push([a, b]); a = b = nums[i] }
  }
  parts.push([a, b])
  const txt = parts.map(([x, y]) => (x === y ? `${x}` : `${x}–${y}`)).join(', ')
  return nums.length === 1 ? `Run ${txt}` : `Runs ${txt}`
}

export const uniq = arr => [...new Set(arr.filter(Boolean))]
export const shellsUsed = e => uniq(runsOf(e).map(r => r.shell))
export const mapsPlayed = e => uniq(runsOf(e).map(r => r.map))

export const expeditionHas = (e, key, value) => runsOf(e).some(r => r[key] === value)

export function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
