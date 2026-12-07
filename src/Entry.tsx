import { useState, type FormEvent } from 'react';
import { LayoutGrid, ArrowRight, CheckSquare2, CalendarDays } from 'lucide-react';
import App from './App';

const SESSION_KEY = 'projectx.local-entry';

export default function Entry() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(SESSION_KEY) === 'yes');
  const [name, setName] = useState(() => localStorage.getItem('projectx.profile-name') || '');
  function enter(event: FormEvent) {
    event.preventDefault();
    localStorage.setItem('projectx.profile-name', name.trim() || 'My workspace');
    sessionStorage.setItem(SESSION_KEY, 'yes');
    setEntered(true);
  }
  if (entered) return <App onExit={() => { sessionStorage.removeItem(SESSION_KEY); setEntered(false); }} profileName={name.trim() || 'My workspace'} />;
  return <main className="entry-page"><div className="entry-content"><div className="entry-brand"><span className="brand-mark"><LayoutGrid size={22}/></span>Project<span className="brand-x">X</span></div><div className="entry-kicker">YOUR PERSONAL WORKSPACE</div><h1>Make space for<br/><em>what matters.</em></h1><p>Projects, tasks, and a clear plan for today. A simple place to turn your ideas into progress.</p><form className="entry-form" onSubmit={enter}><label htmlFor="profile-name">What should we call your workspace?</label><input id="profile-name" autoFocus maxLength={50} placeholder="e.g. Dhruv’s workspace" value={name} onChange={e => setName(e.target.value)}/><button className="primary" type="submit">Enter workspace <ArrowRight size={18}/></button></form><div className="entry-note">Local access on this browser. No Google account or password required.</div></div><div className="entry-aside"><div className="entry-visual"><span className="entry-visual-label">A LITTLE STRUCTURE, A LOT OF CLARITY</span><div className="entry-preview-card"><div><span className="entry-preview-icon"><CheckSquare2 size={24}/></span><strong>Keep your momentum</strong></div><span>One task at a time, all in one place.</span><div className="entry-preview-progress"><span/></div></div><div className="entry-preview-card secondary-preview"><CalendarDays size={23}/><div><strong>Focus on today</strong><span>Know what needs your attention.</span></div></div></div></div></main>;
}
