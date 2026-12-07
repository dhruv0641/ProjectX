import { useEffect, useState } from "react";
import { LayoutGrid, CheckSquare2, CalendarDays } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import App from "./App";
import { supabase } from "./supabase";

export default function Entry() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const client = supabase;
    let active = true;
    void client.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error && error.name !== "AuthSessionMissingError")
        setError(error.message);
      setUser(data.user);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  async function signIn() {
    if (!supabase) return;
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message);
  }
  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setError(error.message);
  }
  if (loading)
    return (
      <main className="entry-page">
        <div className="entry-content">
          <h1>Opening your workspace…</h1>
        </div>
      </main>
    );
  if (user)
    return (
      <App
        key={user.id}
        userId={user.id}
        onExit={() => void signOut()}
        profileName={
          user.user_metadata?.full_name || user.email || "My workspace"
        }
      />
    );
  return (
    <main className="entry-page">
      <div className="entry-content">
        <div className="entry-brand">
          <span className="brand-mark">
            <LayoutGrid size={22} />
          </span>
          Project<span className="brand-x">X</span>
        </div>
        <div className="entry-kicker">YOUR PERSONAL WORKSPACE</div>
        <h1>
          Make space for
          <br />
          <em>what matters.</em>
        </h1>
        <p>
          Projects, tasks, and a clear plan for today. Your work follows your
          Google account.
        </p>
        {supabase ? (
          <button
            className="primary entry-google"
            onClick={() => void signIn()}
          >
            <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.23 5.48-4.72 7.18l7.73 6C44.46 38.03 46.98 31.68 46.98 24.55z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59A14.41 14.41 0 0 1 9.75 24c0-1.6.27-3.15.76-4.59l-7.98-6.2A23.89 23.89 0 0 0 0 24c0 3.87.93 7.51 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.96-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.23 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            Continue with Google
          </button>
        ) : (
          <div className="storage-error">
            Supabase is not configured. Add the VITE_SUPABASE_URL and
            VITE_SUPABASE_PUBLISHABLE_KEY environment variables.
          </div>
        )}
        {error && (
          <div className="storage-error" role="alert">
            {error}
          </div>
        )}
        <div className="entry-note">
          Your projects are available only after you sign in.
        </div>
      </div>
      <div className="entry-aside">
        <div className="entry-visual">
          <span className="entry-visual-label">
            A LITTLE STRUCTURE, A LOT OF CLARITY
          </span>
          <div className="entry-preview-card">
            <div>
              <span className="entry-preview-icon">
                <CheckSquare2 size={24} />
              </span>
              <strong>Keep your momentum</strong>
            </div>
            <span>One task at a time, all in one place.</span>
            <div className="entry-preview-progress">
              <span />
            </div>
          </div>
          <div className="entry-preview-card secondary-preview">
            <CalendarDays size={23} />
            <div>
              <strong>Focus on today</strong>
              <span>Know what needs your attention.</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
