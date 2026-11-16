import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'
import Header from './components/Header'
import StatsBar from './components/StatsBar'
import Sidebar from './components/Sidebar'
import RunDetail from './components/RunDetail'
import RunForm from './components/RunForm'
import ChartView from './components/ChartView'
import EmptyState from './components/EmptyState'
import AuthForm from './components/AuthForm'
import ResetManager from './components/ResetManager'
import RunTypeChooser from './components/RunTypeChooser'
import ExpeditionForm from './components/ExpeditionForm'
import ExpeditionDetail from './components/ExpeditionDetail'
import ExpeditionSidebar from './components/ExpeditionSidebar'
import ExpeditionStats from './components/ExpeditionStats'
import ExpeditionChart from './components/ExpeditionChart'
import useIsMobile from './hooks/useIsMobile'
import { localToday } from './expeditions'

const styles = {
  app: { display: 'flex', flexDirection: 'column', height: '100dvh', background: 'var(--bg)', overflow: 'hidden' },
  body: { display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' },
  content: { display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, overflow: 'hidden' },
  toolbar: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '8px 18px',
    borderBottom: '1px solid var(--border)', background: 'var(--bg)', flexShrink: 0,
  },
  spacer: { flex: 1 },
  panel: { flex: 1, overflowY: 'auto', padding: 18, WebkitOverflowScrolling: 'touch' },
  btn: {
    fontFamily: 'var(--font)', fontSize: 16, letterSpacing: 2, textTransform: 'uppercase', padding: '5px 16px',
    background: 'transparent', border: '1px solid var(--border2)', color: 'var(--off)', transition: 'all 0.1s',
    cursor: 'pointer',
  },
  btnPrimary: { borderColor: 'var(--green)', color: 'var(--green)' },
  loading: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100dvh',
    fontSize: 20, letterSpacing: 4, textTransform: 'uppercase', color: 'var(--dim)', fontFamily: 'var(--font)',
  },
  mobileNav: { display: 'flex', borderTop: '1px solid var(--border)', background: 'var(--bg)', flexShrink: 0 },
  mobileNavBtn: {
    flex: 1, fontFamily: 'var(--font)', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase',
    padding: '10px 4px 8px', background: 'transparent', border: 'none', color: 'var(--dim)',
    cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
    transition: 'color 0.1s',
  },
  mobileNavIcon: { fontSize: 18, lineHeight: 1 },
  toggle: { display: 'flex', border: '1px solid var(--border2)' },
  toggleBtn: {
    fontFamily: 'var(--font)', fontSize: 15, letterSpacing: 2, textTransform: 'uppercase',
    padding: '4px 14px', background: 'transparent', border: 'none', color: 'var(--off)', cursor: 'pointer',
  },
  toggleOn: { background: 'var(--green)', color: 'var(--bg)' },
  mobileToggle: { display: 'flex', borderBottom: '1px solid var(--border)', flexShrink: 0 },
}

export default function App() {
  const [session, setSession]       = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [runs, setRuns]             = useState([])
  const [expeditions, setExpeditions] = useState([])
  const [resets, setResets]         = useState([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [section, setSection]       = useState('runs') // 'runs' | 'expeditions'
  const [view, setView]             = useState('list')
  const isMobile                    = useIsMobile()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session); setAuthLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session)
      if (!session) { setRuns([]); setExpeditions([]); setResets([]); setSelectedId(null); setView('list') }
    })
    return () => subscription.unsubscribe()
  }, [])

  const runner = session?.user?.user_metadata?.runner_name || session?.user?.email?.split('@')[0] || ''

  const fetchData = useCallback(async () => {
    if (!session) return
    setLoading(true); setError(null)
    const [runsRes, resetsRes, expRes] = await Promise.all([
      supabase.from('runs').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('resets').select('*').order('reset_date', { ascending: true }),
      supabase.from('expeditions').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }),
    ])
    if (runsRes.error)   setError(runsRes.error.message)
    else setRuns(runsRes.data || [])
    if (!resetsRes.error) setResets(resetsRes.data || [])
    // If the expeditions table has not been created yet, just show none
    if (!expRes.error) setExpeditions(expRes.data || [])
    setLoading(false)
  }, [session])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Run stats (unchanged) ──
  const today = localToday()
  const pastResets = resets.filter(r => r.reset_date <= today).sort((a,b) => a.reset_date.localeCompare(b.reset_date))
  const lastReset  = pastResets[pastResets.length - 1] || null
  const sinceResetRuns = lastReset ? runs.filter(r => r.date >= lastReset.reset_date) : null
  const sinceReset = sinceResetRuns ? sinceResetRuns.reduce((s,r) => s + (r.credits||0), 0) : null

  const stats = {
    total:       runs.length,
    net:         runs.reduce((s,r) => s + (r.credits||0), 0),
    extractions: runs.filter(r => r.outcome === 'Extracted').length,
    deaths:      runs.filter(r => r.outcome === 'Died').length,
    rate:        runs.length > 0 ? Math.round(runs.filter(r=>r.outcome==='Extracted').length / runs.length * 100) : null,
    sinceReset,
    lastResetDate:           lastReset?.reset_date || null,
    sinceResetTotal:         sinceResetRuns ? sinceResetRuns.length : null,
    sinceResetExtractions:   sinceResetRuns ? sinceResetRuns.filter(r => r.outcome === 'Extracted').length : null,
    sinceResetDeaths:        sinceResetRuns ? sinceResetRuns.filter(r => r.outcome === 'Died').length : null,
    sinceResetRate:          sinceResetRuns && sinceResetRuns.length > 0
      ? Math.round(sinceResetRuns.filter(r => r.outcome === 'Extracted').length / sinceResetRuns.length * 100)
      : sinceResetRuns ? 0 : null,
  }

  // ── Run handlers ──
  const handleNewRun = async (formData) => {
    const payload = { ...formData, runner, user_id: session.user.id }
    const { data, error } = await supabase.from('runs').insert([payload]).select().single()
    if (error) { alert('Error saving run: ' + error.message); return }
    setRuns(prev => [data, ...prev]); setSelectedId(data.id); setView('detail')
  }

  const handleDeleteRun = async (id) => {
    const { error } = await supabase.from('runs').delete().eq('id', id)
    if (error) { alert('Error deleting run: ' + error.message); return }
    setRuns(prev => prev.filter(r => r.id !== id)); setSelectedId(null); setView('list')
  }

  const handleEditRun = async (id, formData) => {
    const { error } = await supabase.from('runs').update(formData).eq('id', id)
    if (error) { alert('Error updating run: ' + error.message); return }
    setRuns(prev => prev.map(r => r.id === id ? { ...r, ...formData } : r))
    setView('empty'); setSelectedId(id); setTimeout(() => setView('detail'), 0)
  }

  // ── Expedition handlers ──
  const handleNewExpedition = async (formData) => {
    const payload = { ...formData, runner, user_id: session.user.id }
    const { data, error } = await supabase.from('expeditions').insert([payload]).select().single()
    if (error) { alert('Error saving expedition: ' + error.message); return }
    setExpeditions(prev => [data, ...prev]); setSelectedId(data.id); setView('detail')
  }

  const handleEditExpedition = async (id, formData) => {
    const { error } = await supabase.from('expeditions').update(formData).eq('id', id)
    if (error) { alert('Error updating expedition: ' + error.message); return }
    setExpeditions(prev => prev.map(e => e.id === id ? { ...e, ...formData } : e))
    setView('empty'); setSelectedId(id); setTimeout(() => setView('detail'), 0)
  }

  const handleDeleteExpedition = async (id) => {
    if (expeditions.some(e => e.continues_from === id)) {
      alert('A later expedition continues this one. Delete that one first.'); return
    }
    const { error } = await supabase.from('expeditions').delete().eq('id', id)
    if (error) { alert('Error deleting expedition: ' + error.message); return }
    setExpeditions(prev => prev.filter(e => e.id !== id)); setSelectedId(null); setView('list')
  }

  const handleChoose = (type) => {
    setSelectedId(null)
    if (type === 'expedition') { setSection('expeditions'); setView('expForm') }
    else { setSection('runs'); setView('form') }
  }

  const switchSection = (next) => {
    if (next === section) return
    setSection(next); setSelectedId(null)
    if (view === 'detail' || view === 'form' || view === 'expForm') setView('list')
  }

  const handleSelect = (id) => { setSelectedId(id); setView('detail') }
  const handleSignOut = async () => { await supabase.auth.signOut() }

  const selectedRun = runs.find(r => r.id === selectedId) || null
  const selectedExpedition = expeditions.find(e => e.id === selectedId) || null
  const isExp = section === 'expeditions'

  if (authLoading) return <div style={styles.loading}>Initializing...</div>
  if (!session)    return <AuthForm />

  const renderPanel = () => {
    if (error) return <div style={{ color: 'var(--neg)', fontSize: 16, marginBottom: 12 }}>Error: {error}</div>
    switch (view) {
      case 'chooser':
        return <RunTypeChooser onChoose={handleChoose} onCancel={() => setView('list')} />
      case 'form':
        return <RunForm onSubmit={handleNewRun} onCancel={() => setView('list')} />
      case 'expForm':
        return <ExpeditionForm expeditions={expeditions} onSubmit={handleNewExpedition} onCancel={() => setView('list')} />
      case 'detail':
        if (isExp) {
          return selectedExpedition
            ? <ExpeditionDetail expedition={selectedExpedition} expeditions={expeditions}
                onDelete={handleDeleteExpedition} onEdit={handleEditExpedition} />
            : <EmptyState />
        }
        return selectedRun
          ? <RunDetail run={selectedRun} onDelete={handleDeleteRun} onEdit={handleEditRun} />
          : <EmptyState />
      case 'chart':
        return isExp
          ? <ExpeditionChart expeditions={expeditions} resets={resets} onBack={() => setView('list')} />
          : <ChartView runs={runs} resets={resets} onBack={() => setView('list')} />
      case 'resets':
        return <ResetManager resets={resets} onResetsChange={setResets} userId={session.user.id} />
      default:
        return <EmptyState />
    }
  }

  const statsBlock = isExp
    ? <ExpeditionStats expeditions={expeditions} resets={resets} isMobile={isMobile} />
    : <StatsBar stats={stats} isMobile={isMobile} />

  const sidebar = isExp
    ? <ExpeditionSidebar expeditions={expeditions} selectedId={selectedId} onSelect={handleSelect} loading={loading} isMobile={isMobile} />
    : <Sidebar runs={runs} selectedId={selectedId} onSelect={handleSelect} loading={loading} isMobile={isMobile} />

  const headerCount = isExp ? expeditions.length : runs.length

  // ── MOBILE ──
  if (isMobile) {
    const navItems = [
      { id: 'list',    icon: '≡', label: isExp ? 'Expeds' : 'Runs' },
      { id: 'chooser', icon: '+', label: 'New' },
      { id: 'chart',   icon: '◈', label: 'Chart' },
      { id: 'resets',  icon: '⟳', label: 'Resets' },
    ]
    const navActive = id => view === id || (id === 'chooser' && (view === 'form' || view === 'expForm'))
    return (
      <div style={styles.app}>
        <Header runner={runner} runCount={headerCount} onSignOut={handleSignOut} isMobile />
        {statsBlock}
        <div style={styles.mobileToggle}>
          {[['runs', 'Runs'], ['expeditions', 'Expeditions']].map(([id, label]) => (
            <button key={id} onClick={() => switchSection(id)} style={{
              ...styles.toggleBtn, flex: 1, padding: '8px 0',
              ...(section === id ? styles.toggleOn : {}),
            }}>{label}</button>
          ))}
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {view === 'list' ? sidebar : (
            <div style={{ padding: 16 }}>
              {!['chooser', 'form', 'expForm', 'resets'].includes(view) && (
                <button style={{ ...styles.btn, marginBottom: 14, fontSize: 14 }} onClick={() => setView('list')}>← Back</button>
              )}
              {renderPanel()}
            </div>
          )}
        </div>
        <nav style={styles.mobileNav}>
          {navItems.map((item, i) => (
            <button key={item.id} style={{
              ...styles.mobileNavBtn,
              borderRight: i < navItems.length - 1 ? '1px solid var(--border)' : 'none',
              color: navActive(item.id) ? 'var(--green)' : 'var(--dim)',
              borderTop: navActive(item.id) ? '2px solid var(--green)' : '2px solid transparent',
            }}
              onClick={() => { setView(item.id); setSelectedId(null) }}
            >
              <span style={styles.mobileNavIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    )
  }

  // ── DESKTOP ──
  return (
    <div style={styles.app}>
      <Header runner={runner} runCount={headerCount} onSignOut={handleSignOut} />
      {statsBlock}
      <div style={styles.body}>
        {sidebar}
        <div style={styles.content}>
          <div style={styles.toolbar}>
            <button style={{ ...styles.btn, ...styles.btnPrimary }}
              onClick={() => { setView('chooser'); setSelectedId(null) }}
              onMouseEnter={e => { e.target.style.background='var(--green)'; e.target.style.color='var(--bg)' }}
              onMouseLeave={e => { e.target.style.background='transparent'; e.target.style.color='var(--green)' }}
            >+ New Run</button>
            <div style={styles.toggle}>
              {[['runs', 'Runs'], ['expeditions', 'Expeditions']].map(([id, label]) => (
                <button key={id} onClick={() => switchSection(id)}
                  style={{ ...styles.toggleBtn, ...(section === id ? styles.toggleOn : {}) }}>{label}</button>
              ))}
            </div>
            <div style={styles.spacer} />
            <button style={{ ...styles.btn, ...(view==='resets' ? styles.btnPrimary : {}) }}
              onClick={() => setView('resets')}
              onMouseEnter={e => { e.target.style.borderColor='var(--white)'; e.target.style.color='var(--white)' }}
              onMouseLeave={e => {
                e.target.style.borderColor = view==='resets' ? 'var(--green)' : 'var(--border2)'
                e.target.style.color = view==='resets' ? 'var(--green)' : 'var(--off)'
              }}
            >Resets</button>
            <button style={styles.btn}
              onClick={() => setView('chart')}
              onMouseEnter={e => { e.target.style.borderColor='var(--white)'; e.target.style.color='var(--white)' }}
              onMouseLeave={e => { e.target.style.borderColor='var(--border2)'; e.target.style.color='var(--off)' }}
            >Chart</button>
          </div>
          <div style={styles.panel}>{renderPanel()}</div>
        </div>
      </div>
    </div>
  )
}
