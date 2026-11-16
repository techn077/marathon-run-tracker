export const EXP_OUTCOMES = ['Cashed out', 'Killed', 'Continued']
export const CRITICAL_INCIDENTS = ['Upper Complex', 'Pinwheel', 'Tick Queen']
export const NOT_COMPLETED = 'Not completed'

export const fmtScore = n => Number(n || 0).toLocaleString()

export const expById = list => new Map(list.map(e => [e.id, e]))

// Total score for an expedition. Killed wipes everything (including carried-in score).
// Otherwise: this expedition's score plus the total of the expedition it continues.
export function expeditionTotal(exp, byId, depth = 0) {
  if (!exp || depth > 200) return 0
  if (exp.outcome === 'Killed') return 0
  const parent = exp.continues_from ? byId.get(exp.continues_from) : null
  return (exp.score || 0) + (parent ? expeditionTotal(parent, byId, depth + 1) : 0)
}

// Walks upward from candidate; true if ancestorId is found (prevents loops)
export function descendsFrom(candidate, ancestorId, byId) {
  let cur = candidate
  let guard = 0
  while (cur && guard++ < 200) {
    if (cur.id === ancestorId) return true
    cur = cur.continues_from ? byId.get(cur.continues_from) : null
  }
  return false
}

// Expeditions that can be continued: marked Continued and not already continued by another one.
// editingId lets an expedition keep its own existing link while being edited.
export function availableParents(list, editingId = null) {
  const byId = expById(list)
  return list.filter(p => {
    if (p.outcome !== 'Continued') return false
    if (editingId && p.id === editingId) return false
    if (editingId && descendsFrom(p, editingId, byId)) return false
    return !list.some(x => x.continues_from === p.id && x.id !== editingId)
  })
}

// Full chain (oldest first) that the given expedition belongs to
export function chainOf(exp, list) {
  const byId = expById(list)
  const childOf = new Map(list.filter(x => x.continues_from).map(x => [x.continues_from, x]))
  let root = exp
  let guard = 0
  while (root.continues_from && byId.get(root.continues_from) && guard++ < 200) {
    root = byId.get(root.continues_from)
  }
  const chain = [root]
  let cur = root
  while (childOf.get(cur.id) && guard++ < 400) {
    cur = childOf.get(cur.id)
    chain.push(cur)
  }
  return chain
}

// Map/incident names up to the first "Not completed"; flag says the rest were not completed
export function seriesPath(e) {
  const all = [e.map_1, e.map_2, e.map_3, e.critical_incident]
  const done = []
  let stopped = false
  for (const item of all) {
    if (item === NOT_COMPLETED) { stopped = true; break }
    done.push(item)
  }
  return { done, stopped }
}

export function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
