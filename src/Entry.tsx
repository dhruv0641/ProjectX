import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check, Columns3, LayoutGrid, Moon, Sun } from "lucide-react";
import App from "./App";
import "./entry.css";
import { signIn, signOut, signUp, supabase } from "./supabase";

const SESSION_KEY = "projectx.local-entry";

export default function Entry() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(SESSION_KEY) === "yes");
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [name, setName] = useState(() => localStorage.getItem("projectx.profile-name") || "");
  const [darkMode, setDarkMode] = useState(() => document.documentElement.dataset.theme === "dark");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  useEffect(() => { void supabase?.auth.getUser().then(({ data }) => { if (data.user) { setUser(data.user); setEntered(true); } }); }, []);

  function toggleTheme() {
    const theme = darkMode ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", darkMode ? "#f7f9f7" : "#101715");
    setDarkMode(!darkMode);
    try { localStorage.setItem("projectx.theme", theme); } catch { /* Keep the choice for this visit. */ }
  }

  async function enter(event: FormEvent) {
    event.preventDefault();
    setAuthBusy(true); setAuthError("");
    try { const account = await signIn(email.trim(), password); setUser(account); setEntered(true); sessionStorage.setItem(SESSION_KEY, "yes"); localStorage.setItem("projectx.profile-name", name.trim() || email.split("@")[0]); }
    catch (error) { setAuthError(error instanceof Error ? error.message : "Could not sign in."); }
    finally { setAuthBusy(false); }
  }
  async function createAccount() {
    setAuthBusy(true); setAuthError("");
    try { const account = await signUp(email.trim(), password); if (!account) throw new Error("Check your email to confirm your account, then sign in."); setUser(account); setEntered(true); sessionStorage.setItem(SESSION_KEY, "yes"); }
    catch (error) { setAuthError(error instanceof Error ? error.message : "Could not create account."); }
    finally { setAuthBusy(false); }
  }

  if (entered && user) return (
    <App userId={user.id} profileName={name.trim() || user.email?.split("@")[0] || "My workspace"} darkMode={darkMode} toggleTheme={toggleTheme}
      onExit={() => { void signOut(); sessionStorage.removeItem(SESSION_KEY); setEntered(false); setUser(null); }}
    />
  );

  return (
    <main className="entry-page">
      <div className="entry-content">
        <div className="entry-top">
          <div className="brand"><span className="brand-mark"><LayoutGrid size={21} /></span>Project<span className="brand-x">X</span></div>
          <button className="icon-button" onClick={toggleTheme} aria-label={darkMode ? "Use light theme" : "Use dark theme"}>
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
        <h1>Your personal<br /><em>workspace.</em></h1>
        <p>Plan projects, track tasks, and keep your notes together.</p>
        <form className="entry-form" onSubmit={enter}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" required placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" required minLength={6} placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} />
          <label htmlFor="profile-name">Workspace name</label>
          <input id="profile-name" maxLength={50} placeholder="My workspace" value={name} onChange={e => setName(e.target.value)} />
          {authError && <p className="auth-error" role="alert">{authError}</p>}
          <button className="primary" type="submit" disabled={authBusy}>Sign in <ArrowRight size={18} /></button>
          <button className="secondary" type="button" onClick={() => void createAccount()} disabled={authBusy}>Create account</button>
        </form>
        <small>Your workspace is saved in this browser on this device.</small>
      </div>
      <aside className="entry-preview" aria-label="Example project board">
        <div className="example-board">
          <div className="example-head"><Columns3 size={19} /> Project board</div>
          <div className="example-lanes">
            <div><strong>To do</strong><span>Plan the week</span></div>
            <div><strong>In progress</strong><span>Draft proposal</span></div>
            <div><strong>Done</strong><span><Check size={15} /> Set goals</span></div>
          </div>
        </div>
      </aside>
    </main>
  );
}
