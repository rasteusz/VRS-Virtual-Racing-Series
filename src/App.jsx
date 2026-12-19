import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, CircleHelp,
  Clock3, Flag, Globe2, Images, LayoutDashboard, LogIn, LogOut, Menu,
  Newspaper, ShieldCheck, Trophy, Users, X, MapPin, ChartNoAxesCombined,
  FileText, Settings, Plus, Trash2, Save, ExternalLink
} from 'lucide-react'
import { supabase } from './lib/supabase'

const copy = {
  pl: {
    community:'SPOŁECZNOŚĆ', championships:'MISTRZOSTWA', driverHub:'STREFA KIEROWCY',
    media:'CENTRUM MEDIALNE', dashboard:'PULPIT', next:'NAJBLIŻSZY WYŚCIG',
    news:'OSTATNIE AKTUALNOŚCI', viewAll:'Zobacz wszystkie', calendar:'Kalendarz wyścigów',
    drivers:'Klasyfikacja kierowców', teams:'Klasyfikacja zespołów', results:'Wyniki wyścigów',
    rules:'Regulaminy', stats:'Statystyki kierowców', circuits:'Informacje o torach',
    attendance:'Obecność na wyścigu', lineup:'Składy kierowców', paddock:'Paddock Bulletin',
    posters:'Plakaty wyścigowe', recap:'Podsumowania wyścigów', graphics:'Grafiki mistrzostw',
    login:'Zaloguj przez Discord', logout:'Wyloguj', admin:'ADMIN', adminPanel:'Panel administracyjny',
    loginHint:'Zaloguj się przez Discord, aby potwierdzić obecność na wyścigu.',
    noRace:'Brak zaplanowanego wyścigu', noNews:'Aktualności pojawią się tutaj.',
    status:'Twój status', present:'OBECNY', absent:'NIEOBECNY', unsure:'NIEPEWNY',
    save:'Zapisz obecność', roleNeeded:'Dostęp do obecności wymaga roli kierowcy na serwerze Discord.',
    adminOnly:'Ta sekcja jest dostępna wyłącznie dla administratorów VRS.',
    adminWelcome:'Zarządzaj treścią strony bez edytowania kodu.',
    addNews:'Dodaj aktualność', title:'Tytuł', body:'Treść', publish:'Opublikuj',
    noPermission:'Nie masz uprawnień do tej operacji.', loading:'Ładowanie…',
    social:'Oficjalne kanały VRS', choose:'Wybierz sekcję', upcoming:'NADCHODZĄCE WYDARZENIE',
    language:'Język', menu:'MENU', online:'SYSTEM ONLINE', footer:'VRS • VIRTUAL RACING SERIES',
    configured:'Połącz Supabase, aby uruchomić logowanie i dane dynamiczne.',
    raceDate:'Data wyścigu', circuit:'Tor', category:'Kategoria'
  },
  en: {
    community:'COMMUNITY', championships:'CHAMPIONSHIPS', driverHub:'DRIVER HUB',
    media:'MEDIA CENTER', dashboard:'DASHBOARD', next:'NEXT RACE',
    news:'LATEST NEWS', viewAll:'View all', calendar:'Race Calendar',
    drivers:'Driver Standings', teams:'Team Standings', results:'Race Results',
    rules:'Regulations', stats:'Driver Statistics', circuits:'Circuit Information',
    attendance:'Race Attendance', lineup:'Driver Line-ups', paddock:'Paddock Bulletin',
    posters:'Race Posters', recap:'Race Recap', graphics:'Championship Graphics',
    login:'Continue with Discord', logout:'Sign out', admin:'ADMIN', adminPanel:'Admin panel',
    loginHint:'Sign in with Discord to submit your race attendance.',
    noRace:'No race scheduled', noNews:'News will appear here.',
    status:'Your status', present:'PRESENT', absent:'ABSENT', unsure:'UNSURE',
    save:'Save attendance', roleNeeded:'Race attendance requires the driver role on the Discord server.',
    adminOnly:'This section is available to VRS administrators only.',
    adminWelcome:'Manage website content without editing code.',
    addNews:'Add news', title:'Title', body:'Content', publish:'Publish',
    noPermission:'You are not allowed to perform this action.', loading:'Loading…',
    social:'Official VRS channels', choose:'Choose a section', upcoming:'UPCOMING EVENT',
    language:'Language', menu:'MENU', online:'SYSTEM ONLINE', footer:'VRS • VIRTUAL RACING SERIES',
    configured:'Connect Supabase to enable authentication and live data.',
    raceDate:'Race date', circuit:'Circuit', category:'Category'
  }
}

const nav = [
  { id:'dashboard', label:{pl:'PULPIT',en:'DASHBOARD'}, icon:LayoutDashboard },
  { id:'community', label:{pl:'SPOŁECZNOŚĆ',en:'COMMUNITY'}, icon:Users, children:[
    {id:'social',label:{pl:'Nasze sociale',en:'Social hub'}}
  ]},
  { id:'championships', label:{pl:'MISTRZOSTWA',en:'CHAMPIONSHIPS'}, icon:Trophy, children:[
    {id:'calendar',label:{pl:'Kalendarz wyścigów',en:'Race calendar'}},
    {id:'drivers',label:{pl:'Klasyfikacja kierowców',en:'Driver standings'}},
    {id:'teams',label:{pl:'Klasyfikacja zespołów',en:'Team standings'}},
    {id:'results',label:{pl:'Wyniki wyścigów',en:'Race results'}},
    {id:'rules',label:{pl:'Regulaminy',en:'Regulations'}},
    {id:'stats',label:{pl:'Statystyki kierowców',en:'Driver statistics'}},
    {id:'circuits',label:{pl:'Informacje o torach',en:'Circuit information'}}
  ]},
  { id:'driverHub', label:{pl:'STREFA KIEROWCY',en:'DRIVER HUB'}, icon:Flag, children:[
    {id:'attendance',label:{pl:'Obecność na wyścigu',en:'Race attendance'}}
  ]},
  { id:'media', label:{pl:'CENTRUM MEDIALNE',en:'MEDIA CENTER'}, icon:Images, children:[
    {id:'lineup',label:{pl:'Składy kierowców',en:'Driver line-ups'}},
    {id:'paddock',label:{pl:'Paddock Bulletin',en:'Paddock Bulletin'}},
    {id:'posters',label:{pl:'Plakaty wyścigowe',en:'Race posters'}},
    {id:'recap',label:{pl:'Podsumowania wyścigów',en:'Race recap'}},
    {id:'graphics',label:{pl:'Grafiki mistrzostw',en:'Championship graphics'}}
  ]}
]

function App() {
  const [lang,setLang] = useState('pl')
  const [section,setSection] = useState('dashboard')
  const [session,setSession] = useState(null)
  const [profile,setProfile] = useState(null)
  const [isAdmin,setIsAdmin] = useState(false)
  const [canAttend,setCanAttend] = useState(false)
  const [mobileOpen,setMobileOpen] = useState(false)
  const [news,setNews] = useState([])
  const [races,setRaces] = useState([])
  const [attendance,setAttendance] = useState('unsure')
  const [selectedRace,setSelectedRace] = useState('')
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [newsTitle,setNewsTitle] = useState('')
  const [newsBody,setNewsBody] = useState('')
  const t = copy[lang]

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({data}) => setSession(data.session))
    const { data:{subscription} } = supabase.auth.onAuthStateChange((_event,s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session || !supabase) { setProfile(null); setIsAdmin(false); setCanAttend(false); return }
    setProfile(session.user)
    // All authorization decisions are made by server-side Edge Functions.
    Promise.all([
      supabase.functions.invoke('vrs-access', { body:{ action:'admin' } }),
      supabase.functions.invoke('vrs-access', { body:{ action:'driver' } })
    ]).then(([a,d]) => {
      setIsAdmin(Boolean(a.data?.allowed))
      setCanAttend(Boolean(d.data?.allowed))
    }).catch(() => { setIsAdmin(false); setCanAttend(false) })
  }, [session])

  async function loadContent() {
    if (!supabase) return
    const [n,r] = await Promise.all([
      supabase.from('news').select('*').order('created_at',{ascending:false}).limit(8),
      supabase.from('races').select('*').order('race_date',{ascending:true}).limit(12)
    ])
    if (!n.error) setNews(n.data || [])
    if (!r.error) setRaces(r.data || [])
  }
  useEffect(() => { loadContent() }, [session])

  async function login() {
    if (!supabase) { setNotice(t.configured); return }
    const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL || '/'}`
    const {error} = await supabase.auth.signInWithOAuth({
      provider:'discord',
      options:{redirectTo, scopes:'identify'}
    })
    if (error) setNotice(error.message)
  }
  async function logout() {
    await supabase?.auth.signOut()
    setSection('dashboard')
  }
  async function saveAttendance() {
    if (!supabase || !selectedRace) return
    setBusy(true); setNotice('')
    const {data,error} = await supabase.functions.invoke('vrs-attendance', {
      body:{race_id:selectedRace,status:attendance}
    })
    setBusy(false)
    setNotice(error ? (error.message || t.noPermission) : (data?.message || 'Zapisano.'))
  }
  async function publishNews(e) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setNotice('')
    const {error} = await supabase.functions.invoke('vrs-admin', {
      body:{action:'publish_news',title:newsTitle,body:newsBody}
    })
    setBusy(false)
    if (error) setNotice(error.message || t.noPermission)
    else { setNewsTitle(''); setNewsBody(''); setNotice('Opublikowano.'); loadContent() }
  }

  const nextRace = useMemo(() => races.find(r => new Date(r.race_date) >= new Date()),[races])
  const activeLabel = [...nav.flatMap(n=>[n,...(n.children||[])]),{id:'admin',label:{pl:'ADMIN',en:'ADMIN'}}].find(x=>x.id===section)?.label?.[lang] || section
  const go = id => { setSection(id); setMobileOpen(false); setNotice('') }

  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" onClick={()=>setMobileOpen(false)} aria-label="Close menu"/>}
    <aside className={`sidebar ${mobileOpen?'open':''}`}>
      <div className="brand">
        <div className="brand-mark">VRS<span>•</span></div>
        <div><strong>VIRTUAL RACING</strong><small>SERIES</small></div>
        <button className="close-menu" onClick={()=>setMobileOpen(false)}><X size={18}/></button>
      </div>
      <div className="side-status"><span className="pulse"/> {t.online}</div>
      <div className="nav-label">{t.menu}</div>
      <nav>
        {nav.map(item => <div className="nav-group" key={item.id}>
          <button className={`nav-main ${section===item.id?'selected':''}`} onClick={()=>go(item.id)}>
            <item.icon size={17}/><span>{item.label[lang]}</span>
            {item.children && <ChevronDown size={14} className="nav-chevron"/>}
          </button>
          {item.children && <div className="nav-children">
            {item.children.map(child=><button key={child.id} className={`nav-child ${section===child.id?'active':''}`} onClick={()=>go(child.id)}>{child.label[lang]}</button>)}
          </div>}
        </div>)}
        {isAdmin && <div className="admin-nav">
          <div className="nav-label">CONTROL</div>
          <button className={`nav-main admin-link ${section==='admin'?'selected':''}`} onClick={()=>go('admin')}>
            <ShieldCheck size={17}/><span>{t.admin}</span><span className="admin-dot"/>
          </button>
        </div>}
      </nav>
      <div className="sidebar-bottom">
        <div className="discord-card">
          <div className="discord-icon"><Users size={18}/></div>
          <div><strong>VRS DISCORD</strong><small>Join the community</small></div>
          <ArrowUpRight size={15}/>
        </div>
        <div className="profile-row">
          <div className="avatar">{profile?.user_metadata?.full_name?.[0] || profile?.email?.[0]?.toUpperCase() || 'V'}</div>
          <div className="profile-text"><strong>{profile?.user_metadata?.full_name || 'Guest Driver'}</strong><small>{isAdmin?'Administrator':profile?'Discord member':'Not signed in'}</small></div>
          {session ? <button className="icon-btn" onClick={logout} title={t.logout}><LogOut size={16}/></button> : <button className="icon-btn" onClick={login} title={t.login}><LogIn size={16}/></button>}
        </div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button>
        <div className="breadcrumbs">VRS <span>/</span> {activeLabel}</div>
        <div className="top-actions">
          <button className="lang-btn" onClick={()=>setLang(lang==='pl'?'en':'pl')}><Globe2 size={15}/>{lang.toUpperCase()}</button>
          {session ? <button className="user-chip" onClick={logout}><span className="online-dot"/>{profile?.user_metadata?.full_name || 'Discord'}<LogOut size={14}/></button> : <button className="discord-login" onClick={login}><LogIn size={15}/>{t.login}</button>}
        </div>
      </header>

      <div className="content">
        {notice && <div className="notice"><CircleHelp size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
        {section==='dashboard' && <>
          <div className="welcome-row">
            <div><div className="eyebrow"><span className="red-line"/> VIRTUAL RACING SERIES</div><h1>RACE BEYOND<br/><em>LIMITS.</em></h1><p className="lead">Platforma rywalizacji. Społeczność. Pasja do motorsportu.</p></div>
            <div className="season-tag"><span>VRS</span><small>OFFICIAL<br/>RACING PLATFORM</small></div>
          </div>
          <div className="hero-grid">
            <section className="race-hero">
              <div className="hero-bg"/>
              <div className="hero-content">
                <div className="eyebrow"><span className="red-line"/>{t.next}</div>
                <div className="race-kicker">{nextRace ? 'UPCOMING ROUND' : 'SEASON 01 • RACE CALENDAR'}</div>
                <h2>{nextRace?.name || t.noRace}</h2>
                <div className="race-meta"><span><MapPin size={14}/>{nextRace?.circuit || 'VRS Championship'}</span><span><CalendarDays size={14}/>{nextRace ? new Date(nextRace.race_date).toLocaleDateString(lang==='pl'?'pl-PL':'en-GB') : 'TBA'}</span></div>
                <button className="outline-btn" onClick={()=>go('calendar')}>{t.calendar}<ArrowUpRight size={15}/></button>
              </div>
              <div className="hero-watermark">VRS</div>
            </section>
            <section className="quick-panel">
              <div className="panel-heading"><span>RACE CONTROL</span><Activity size={17}/></div>
              <div className="quick-stat"><span>NEXT EVENT</span><strong>{nextRace ? new Date(nextRace.race_date).toLocaleDateString() : '— —'}</strong></div>
              <div className="quick-stat"><span>REGISTERED RACES</span><strong>{races.length.toString().padStart(2,'0')}</strong></div>
              <div className="quick-stat"><span>RECENT UPDATES</span><strong>{news.length.toString().padStart(2,'0')}</strong></div>
              <div className="panel-foot"><span className="pulse"/> {t.online}</div>
            </section>
          </div>
          <section className="section-block">
            <div className="section-heading"><div><div className="eyebrow"><span className="red-line"/> VRS JOURNAL</div><h3>{t.news}</h3></div><button className="text-btn" onClick={()=>go('paddock')}>{t.viewAll}<ArrowUpRight size={15}/></button></div>
            {news.length ? <div className="news-grid">{news.slice(0,3).map(n=><article className="news-card" key={n.id}><div className="news-image"><Newspaper size={26}/><span>VRS / NEWS</span></div><div className="news-info"><small>{new Date(n.created_at).toLocaleDateString()}</small><h4>{n.title}</h4><p>{n.body}</p></div></article>)}</div> : <div className="empty-state"><Newspaper size={24}/><span>{t.noNews}</span></div>}
          </section>
          <section className="section-block">
            <div className="section-heading"><div><div className="eyebrow"><span className="red-line"/> THE CHAMPIONSHIP</div><h3>{t.choose}</h3></div></div>
            <div className="shortcut-grid">
              {[['calendar',CalendarDays],['drivers',Trophy],['teams',Users],['results',Flag]].map(([id,Icon])=><button className="shortcut" key={id} onClick={()=>go(id)}><Icon size={20}/><span>{nav.flatMap(n=>n.children||[]).find(x=>x.id===id).label[lang]}</span><ArrowUpRight size={14}/></button>)}
            </div>
          </section>
        </>}

        {section==='admin' && <section className="section-block">
          <div className="eyebrow"><span className="red-line"/> VRS CONTROL ROOM</div><h1 className="page-title">{t.adminPanel}</h1><p className="lead">{t.adminWelcome}</p>
          {!isAdmin ? <div className="empty-state">{t.adminOnly}</div> : <div className="admin-form panel-card">
            <div className="panel-heading"><span>{t.addNews}</span><ShieldCheck size={17}/></div>
            <form onSubmit={publishNews}>
              <label>{t.title}<input required maxLength="120" value={newsTitle} onChange={e=>setNewsTitle(e.target.value)}/></label>
              <label>{t.body}<textarea required rows="5" maxLength="4000" value={newsBody} onChange={e=>setNewsBody(e.target.value)}/></label>
              <button className="primary-btn" disabled={busy}><Save size={16}/>{t.publish}</button>
            </form>
          </div>}
        </section>}

        {section==='attendance' && <section className="section-block">
          <div className="eyebrow"><span className="red-line"/> DRIVER HUB</div><h1 className="page-title">{t.attendance}</h1><p className="lead">{t.loginHint}</p>
          {!session ? <button className="discord-login large" onClick={login}><LogIn size={17}/>{t.login}</button> :
            !canAttend ? <div className="empty-state"><ShieldCheck size={24}/>{t.roleNeeded}</div> :
            <div className="attendance-card panel-card">
              <label>{t.raceDate}<select value={selectedRace} onChange={e=>setSelectedRace(e.target.value)}><option value="">—</option>{races.map(r=><option key={r.id} value={r.id}>{r.name} · {new Date(r.race_date).toLocaleDateString()}</option>)}</select></label>
              <div className="eyebrow">{t.status}</div>
              <div className="attendance-options">
                {[['present',t.present,'green'],['absent',t.absent,'red'],['unsure',t.unsure,'amber']].map(([v,label,c])=><button key={v} className={`attendance-option ${attendance===v?'chosen':''} ${c}`} onClick={()=>setAttendance(v)}>{label}</button>)}
              </div>
              <button className="primary-btn" onClick={saveAttendance} disabled={busy || !selectedRace}><Check size={16}/>{t.save}</button>
            </div>}
        </section>}

        {section!=='dashboard' && section!=='admin' && section!=='attendance' && <GenericSection section={section} lang={lang} t={t} news={news} races={races} go={go}/>}
      </div>
      <footer className="footer"><span>{t.footer}</span><span>DESIGNED FOR COMPETITION <b>●</b></span></footer>
    </main>
  </div>
}

function GenericSection({section,lang,t,news,races,go}) {
  const labels = {
    social:[t.social,'Official VRS channels and community links.'],
    calendar:[t.calendar,'Harmonogram nadchodzących rund mistrzostw.'],
    drivers:[t.drivers,'Oficjalna klasyfikacja kierowców.'],
    teams:[t.teams,'Oficjalna klasyfikacja zespołów.'],
    results:[t.results,'Rezultaty zakończonych wyścigów.'],
    rules:[t.rules,'Dokumenty i zasady rywalizacji VRS.'],
    stats:[t.stats,'Dane i statystyki zawodników.'],
    circuits:[t.circuits,'Charakterystyka torów w kalendarzu.'],
    lineup:[t.lineup,'Oficjalne składy kierowców.'],
    paddock:[t.paddock,'Komunikaty i wiadomości z padoku.'],
    posters:[t.posters,'Oficjalne plakaty wydarzeń VRS.'],
    recap:[t.recap,'Podsumowania rund i najważniejsze momenty.'],
    graphics:[t.graphics,'Materiały graficzne mistrzostw.']
  }
  const [title,desc]=labels[section] || [section,'']
  return <section className="section-block">
    <div className="eyebrow"><span className="red-line"/> VRS / {section.toUpperCase()}</div><h1 className="page-title">{title}</h1><p className="lead">{desc}</p>
    {section==='calendar' && (races.length ? <div className="data-list">{races.map(r=><div className="data-row" key={r.id}><div className="date-box">{new Date(r.race_date).toLocaleDateString(lang==='pl'?'pl-PL':'en-GB',{day:'2-digit',month:'short'})}</div><div><strong>{r.name}</strong><small>{r.circuit || 'TBA'}</small></div><span className="row-tag">SCHEDULED</span></div>)}</div> : <div className="empty-state"><CalendarDays/>{t.noRace}</div>)}
    {section==='paddock' && (news.length ? <div className="news-grid">{news.map(n=><article className="news-card" key={n.id}><div className="news-image"><Newspaper size={26}/><span>VRS / NEWS</span></div><div className="news-info"><small>{new Date(n.created_at).toLocaleDateString()}</small><h4>{n.title}</h4><p>{n.body}</p></div></article>)}</div> : <div className="empty-state">{t.noNews}</div>)}
    {!['calendar','paddock'].includes(section) && <div className="empty-state"><Images size={25}/><span>Treści zostaną dodane przez administratorów w panelu VRS.</span></div>}
  </section>
}
