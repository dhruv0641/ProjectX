import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check, Columns3, Eye, EyeOff, LayoutGrid, Moon, Sun } from "lucide-react";
import App from "./App";
import InstallApp from "./InstallApp";
import "./entry.css";
import { accountEmail, signIn, signOut, supabase } from "./supabase";

const SESSION_KEY = "projectx.local-entry";
const authLink = new URLSearchParams(window.location.hash.slice(1));

export default function Entry() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(SESSION_KEY) === "yes");
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [darkMode, setDarkMode] = useState(() => document.documentElement.dataset.theme === "dark");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recovery, setRecovery] = useState(authLink.get("type") === "recovery");
  const [resetRequested, setResetRequested] = useState(false);
  const [message, setMessage] = useState(authLink.get("error_code") === "otp_expired" ? "That email link has expired. Request a new password link below." : "");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authChecking, setAuthChecking] = useState(!!supabase);
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") { setRecovery(true); setEntered(false); }
    });
    void client.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      const cached = !data.user && !navigator.onLine ? await client.auth.getSession() : null;
      if (!active) return;
      const restoredUser = data.user ?? cached?.data.session?.user;
      if (restoredUser && restoredUser.email?.toLowerCase() === accountEmail?.toLowerCase()) {
        setUser(restoredUser);
        if (!recovery) setEntered(true);
      } else {
        setUser(null);
        setEntered(false);
        sessionStorage.removeItem(SESSION_KEY);
      }
    }).catch(() => {
      if (active) { setUser(null); setEntered(false); }
    }).finally(() => {
      if (active) setAuthChecking(false);
    });
    return () => { active = false; subscription?.unsubscribe(); };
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
    setAuthBusy(true); setAuthError("");
    try {
      if (!accountEmail) throw new Error("Account setup is incomplete.");
      const account = await signIn(accountEmail, password);
      setUser(account); setEntered(true); sessionStorage.setItem(SESSION_KEY, "yes");
      localStorage.setItem("projectx.profile-name", "Dhruv0641");
    }
    catch (error) { setAuthError(error instanceof Error && error.message === "Invalid login credentials" ? "Incorrect password. Use Reset password below if needed." : error instanceof Error ? error.message : "Could not sign in."); }
    finally { setAuthBusy(false); }
  }

  async function requestReset() {
    setAuthBusy(true); setAuthError(""); setMessage("");
    try {
      if (!supabase || !accountEmail) throw new Error("Account setup is incomplete.");
      const { error } = await supabase.auth.resetPasswordForEmail(accountEmail, { redirectTo: window.location.origin });
      if (error) throw error;
      setResetRequested(true);
      setMessage("Check your email and open the newest password reset link.");
    } catch (error) { setAuthError(error instanceof Error ? error.message : "Could not send reset email."); }
    finally { setAuthBusy(false); }
  }

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    setAuthBusy(true); setAuthError("");
    try {
      if (!supabase) throw new Error("Account setup is incomplete.");
      const current = await supabase.auth.getUser();
      if (current.data.user?.email?.toLowerCase() !== accountEmail?.toLowerCase()) throw new Error("This reset link belongs to another account.");
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setUser(data.user); setEntered(true); setRecovery(false);
      sessionStorage.setItem(SESSION_KEY, "yes");
      window.history.replaceState(null, "", window.location.pathname);
    } catch (error) { setAuthError(error instanceof Error ? error.message : "Could not update password."); }
    finally { setAuthBusy(false); }
  }

  if (authChecking) return (
    <main className="entry-loading" role="status" aria-live="polite">
      <div className="brand"><span className="brand-mark"><LayoutGrid size={21} /></span>Project<span className="brand-x">X</span></div>
      <p>Opening your workspace…</p>
    </main>
  );

  if (entered && user && !recovery) return (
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
        <form className="entry-form" onSubmit={recovery ? updatePassword : enter}>
          {!recovery && <><label>Username</label><div className="fixed-username">Dhruv0641</div></>}
          <label htmlFor="password">{recovery ? "New password" : "Password"}</label>
          <div className="password-field">
            <input id="password" type={showPassword ? "text" : "password"} autoComplete={recovery ? "new-password" : "current-password"} required minLength={6} placeholder={recovery ? "Choose a new password" : "Your password"} value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" className="password-visibility" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
          </div>
          {message && <p className="auth-message" role="status">{message}</p>}
          {authError && <p className="auth-error" role="alert">{authError}</p>}
          <button className="primary" type="submit" disabled={authBusy}>{recovery ? "Set new password" : "Sign in"} <ArrowRight size={18} /></button>
          {!recovery && <button className="reset-link" type="button" onClick={() => void requestReset()} disabled={authBusy || resetRequested}>Reset password by email</button>}
        </form>
        <InstallApp />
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
