import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check, Columns3, LayoutGrid, Moon, Sun } from "lucide-react";
import App from "./App";
import "./entry.css";
import { accountEmail, signIn, signOut, signUp, supabase } from "./supabase";

const SESSION_KEY = "projectx.local-entry";

export default function Entry() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(SESSION_KEY) === "yes");
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [darkMode, setDarkMode] = useState(() => document.documentElement.dataset.theme === "dark");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  useEffect(() => {
    void supabase?.auth.getUser().then(({ data }) => {
      if (data.user?.email?.toLowerCase() === accountEmail?.toLowerCase()) {
        setUser(data.user);
        setEntered(true);
      }
    });
  }, []);

  function toggleTheme() {
    const theme = darkMode ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", darkMode ? "#f7f9f7" : "#101715");
    setDarkMode(!darkMode);
    try { localStorage.setItem("projectx.theme", theme); } catch { /* Keep the choice for this visit. */ }
  }

  async function enter(event: FormEvent) {
    event.preventDefault();
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    try {
      if (username.trim().toLowerCase() !== "dhruv0641" || !accountEmail) throw new Error("Check your username or account setup.");
      const account = await signIn(accountEmail, password);
      setUser(account); setEntered(true); sessionStorage.setItem(SESSION_KEY, "yes");
      localStorage.setItem("projectx.profile-name", "Dhruv0641");
    }
    catch (error) { setAuthError(error instanceof Error ? error.message : "Could not sign in."); }
    finally { setAuthBusy(false); }
  }
  async function createAccount() {
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    try {
      if (username.trim().toLowerCase() !== "dhruv0641" || !accountEmail) throw new Error("Enter Dhruv0641 as your username.");
      const result = await signUp(accountEmail, password);
      if (result.session && result.user) {
        setUser(result.user);
        setEntered(true);
        sessionStorage.setItem(SESSION_KEY, "yes");
      }
      else setAuthMessage("Check your email for a confirmation link. Then return here and sign in.");
    }
    catch (error) { setAuthError(error instanceof Error ? error.message : "Could not create account."); }
    finally { setAuthBusy(false); }
  }

  if (entered && user) return (
    <App userId={user.id} profileName="Dhruv0641" darkMode={darkMode} toggleTheme={toggleTheme}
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
          <label htmlFor="username">Username</label>
          <input id="username" autoComplete="username" required placeholder="Dhruv0641" value={username} onChange={e => setUsername(e.target.value)} />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" required minLength={6} placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} />
          {authError && <p className="auth-error" role="alert">{authError}</p>}
          {authMessage && <p role="status">{authMessage}</p>}
          <button className="primary" type="submit" disabled={authBusy}>Sign in <ArrowRight size={18} /></button>
          <button className="secondary" type="button" onClick={() => void createAccount()} disabled={authBusy}>Create account</button>
        </form>
        <small>Your work syncs through your account and keeps a copy in this browser.</small>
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
