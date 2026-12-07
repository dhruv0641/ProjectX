import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Columns3, LayoutGrid, Moon, Sun } from "lucide-react";
import App from "./App";
import "./entry.css";

const SESSION_KEY = "projectx.local-entry";

export default function Entry() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(SESSION_KEY) === "yes");
  const [name, setName] = useState(() => localStorage.getItem("projectx.profile-name") || "");
  const [darkMode, setDarkMode] = useState(() => document.documentElement.dataset.theme === "dark");

  function toggleTheme() {
    const theme = darkMode ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", darkMode ? "#f7f9f7" : "#101715");
    setDarkMode(!darkMode);
    try { localStorage.setItem("projectx.theme", theme); } catch { /* Keep the choice for this visit. */ }
  }

  function enter(event: FormEvent) {
    event.preventDefault();
    localStorage.setItem("projectx.profile-name", name.trim() || "My workspace");
    sessionStorage.setItem(SESSION_KEY, "yes");
    setEntered(true);
  }

  if (entered) return (
    <App profileName={name.trim() || "My workspace"} darkMode={darkMode} toggleTheme={toggleTheme}
      onExit={() => {
        sessionStorage.removeItem(SESSION_KEY);
        setEntered(false);
      }}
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
          <label htmlFor="profile-name">Workspace name</label>
          <input id="profile-name" maxLength={50} placeholder="My workspace" value={name} onChange={e => setName(e.target.value)} />
          <button className="primary" type="submit">Enter workspace <ArrowRight size={18} /></button>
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
