import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownWideNarrow,
  CalendarDays,
  Check,
  CheckCheck,
  CheckSquare2,
  Circle,
  CircleCheck,
  CircleDashed,
  ClipboardList,
  Download,
  FileText,
  Folder,
  LayoutGrid,
  List,
  Menu,
  Moon,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  COLORS,
  PRIORITIES,
  STATUSES,
  STORAGE_KEY,
  isToday,
  loadWorkspace,
  localDate,
  validateWorkspace,
  type Priority,
  type Project,
  type Status,
  type Task,
  type Workspace,
} from "./model";
import { loadCloudWorkspace, saveCloudWorkspace, subscribeToWorkspace, supabase } from "./supabase";
import { shouldSeedCloud } from "./sync";
import InstallApp from "./InstallApp";

type View = "overview" | "today" | "all" | string;
const statusIcons = [CircleDashed, Circle, CircleDashed, CircleCheck];
const statusClass = (s: string) => s.toLowerCase().replaceAll(" ", "-");
const dateLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
function Navigation({ open, close, children }: {
  open: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const [compact, setCompact] = useState(() => matchMedia("(max-width: 960px)").matches);
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const media = matchMedia("(max-width: 960px)");
    const changed = () => {
      setCompact(media.matches);
      if (!media.matches) close();
    };
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, [close]);
  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog || !open) return;
    dialog.showModal();
    return () => dialog.close();
  }, [compact, open]);

  if (!compact) return <aside className="sidebar">{children}</aside>;
  return (
    <dialog id="workspace-drawer" ref={drawer} className="sidebar drawer"
      aria-label="Workspace navigation" onCancel={close}
      onClick={event => {
        if (event.target === event.currentTarget && event.clientX >= event.currentTarget.getBoundingClientRect().right) close();
      }}
    >
      <button className="icon-button drawer-close" aria-label="Close navigation" onClick={close}><X size={20} /></button>
      {children}
    </dialog>
  );
}

function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "modal wide" : "modal"}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
      aria-labelledby="modal-title"
    >
      <div className="modal-head">
        <h2 id="modal-title">{title}</h2>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function TaskEditor({
  task,
  projects,
  save,
  remove,
  close,
}: {
  task: Task;
  projects: Project[];
  save: (task: Task) => void;
  remove?: () => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState<Task>(structuredClone(task));
  const [subtask, setSubtask] = useState("");
  function addSubtask() {
    if (!subtask.trim()) return;
    setDraft({
      ...draft,
      subtasks: [
        ...draft.subtasks,
        { id: crypto.randomUUID(), title: subtask.trim(), done: false },
      ],
    });
    setSubtask("");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (draft.title.trim())
      save({
        ...draft,
        due: String(
          new FormData(e.currentTarget as HTMLFormElement).get("due") || "",
        ),
        title: draft.title.trim(),
        updatedAt: new Date().toISOString(),
      });
  }
  return (
    <Modal
      title={
        remove
          ? `PX-${task.number} · Task details`
          : "Make room for your next idea"
      }
      close={close}
      wide
    >
      <form onSubmit={submit}>
        <div className="modal-body">
          <label>
            Task title
            <input
              autoFocus
              required
              maxLength={200}
              placeholder="What needs to get done?"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              rows={3}
              placeholder="Add a little context, a link, or a plan…"
              value={draft.description}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
            />
          </label>
          <div className="form-grid">
            <label>
              Project
              <select
                value={draft.projectId}
                onChange={(e) =>
                  setDraft({ ...draft, projectId: e.target.value })
                }
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft({ ...draft, status: e.target.value as Status })
                }
              >
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Priority
              <select
                value={draft.priority}
                onChange={(e) =>
                  setDraft({ ...draft, priority: e.target.value as Priority })
                }
              >
                {PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Due date
              <input
                name="due"
                type="date"
                min="1900-01-01"
                max="9999-12-31"
                value={draft.due}
                onInput={(e) => {
                  const due = e.currentTarget.value;
                  setDraft((prev) => ({ ...prev, due }));
                }}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, due: e.target.value }))
                }
              />
            </label>
          </div>
          <div className="subtask-heading">
            <span>Subtasks</span>
            <span>
              {draft.subtasks.filter((s) => s.done).length}/
              {draft.subtasks.length}
            </span>
          </div>
          <div className="subtasks">
            {draft.subtasks.map((s) => (
              <div key={s.id} className="subtask">
                <label>
                  <input
                    type="checkbox"
                    checked={s.done}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        subtasks: draft.subtasks.map((x) =>
                          x.id === s.id ? { ...x, done: e.target.checked } : x,
                        ),
                      })
                    }
                  />
                  <span className={s.done ? "struck" : ""}>{s.title}</span>
                </label>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Remove subtask ${s.title}`}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      subtasks: draft.subtasks.filter((x) => x.id !== s.id),
                    })
                  }
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="subtask-input">
            <input
              aria-label="New subtask"
              placeholder="Break it into a smaller step…"
              value={subtask}
              onChange={(e) => setSubtask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubtask();
                }
              }}
            />
            <button
              type="button"
              className="secondary"
              onClick={addSubtask}
              disabled={!subtask.trim()}
            >
              <Plus size={17} />
              Add
            </button>
          </div>
        </div>
        <div className="modal-footer">
          {remove && (
            <button
              type="button"
              className="danger icon-button"
              onClick={remove}
              aria-label="Delete task"
            >
              <Trash2 size={19} />
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary" type="submit">
            {remove ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function ProjectEditor({
  project,
  save,
  remove,
  close,
}: {
  project: Project;
  save: (project: Project) => void;
  remove?: () => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState(project);
  return (
    <Modal
      title={project.id ? "Project settings" : "A new place to make progress"}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.name.trim()) save({ ...draft, name: draft.name.trim() });
        }}
      >
        <div className="modal-body">
          <label>
            Project name
            <input
              autoFocus
              required
              maxLength={70}
              value={draft.name}
              placeholder="e.g. Website redesign"
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              rows={3}
              value={draft.description}
              placeholder="What are you working towards?"
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
            />
          </label>
          <fieldset className="color-field">
            <legend>Project color</legend>
            {COLORS.map((c, i) => (
              <button
                key={c}
                type="button"
                className="color-option"
                style={{ backgroundColor: c }}
                aria-label={`Color ${i + 1}`}
                aria-pressed={draft.color === c}
                onClick={() => setDraft({ ...draft, color: c })}
              >
                {draft.color === c && <Check size={19} />}
              </button>
            ))}
          </fieldset>
          {remove && (
            <p className="small muted">
              Only empty projects can be deleted. Move their tasks to another
              project first.
            </p>
          )}
        </div>
        <div className="modal-footer">
          {remove && (
            <button
              type="button"
              className="danger icon-button"
              aria-label="Delete project"
              onClick={remove}
            >
              <Trash2 size={19} />
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary" type="submit">
            {project.id ? "Save project" : "Create project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export default function App({ onExit, profileName, userId, darkMode, toggleTheme }: {
  onExit: () => void;
  profileName: string;
  userId: string;
  darkMode: boolean;
  toggleTheme: () => void;
}) {
  const [initial] = useState(loadWorkspace);
  const [workspace, setWorkspace] = useState(initial.workspace);
  const [storageError, setStorageError] = useState(initial.error);
  const [paused, setPaused] = useState(!!initial.error);
  const [view, setView] = useState<View>("overview");
  const [layout, setLayout] = useState<"board" | "list" | "notes">("board");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("all");
  const [sort, setSort] = useState("newest");
  const [taskEditor, setTaskEditor] = useState<Task | null>(null);
  const [projectEditor, setProjectEditor] = useState<Project | null>(null);
  const [settings, setSettings] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const closeNav = useCallback(() => setMobileNav(false), []);
  const [phoneStatus, setPhoneStatus] = useState<Status>("To do");
  const [notice, setNotice] = useState("");
  const [undo, setUndo] = useState<Task | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<Status | null>(null);
  const [today, setToday] = useState(localDate());
  const [cloudStatus, setCloudStatus] = useState<"offline" | "syncing" | "synced" | "error">(supabase ? "syncing" : "offline");
  const [cloudError, setCloudError] = useState("");
  const pendingCloudWrites = useRef(0);
  const workspaceRef = useRef(initial.workspace);
  const localRevision = useRef(0);
  const pullRequest = useRef(0);
  const pendingSyncKey = `projectx.pending-sync.${userId}`;
  const unsynced = useRef((() => {
    try { return localStorage.getItem(pendingSyncKey) === "yes"; }
    catch { return false; }
  })());
  const writeQueue = useRef(Promise.resolve());
  const importRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const project = workspace.projects.find((p) => p.id === view);
  const active = workspace.tasks.filter((t) => t.status !== "Done");
  const done = workspace.tasks.length - active.length;
  const progress = workspace.tasks.length
    ? Math.round((done / workspace.tasks.length) * 100)
    : 0;
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDate()), 60000);
    return () => clearInterval(timer);
  }, []);
  function queueCloudSave(next: Workspace) {
    if (!supabase) return;
    pullRequest.current++;
    unsynced.current = true;
    try { localStorage.setItem(pendingSyncKey, "yes"); } catch { /* Browser storage may be unavailable. */ }
    setCloudStatus("syncing");
    pendingCloudWrites.current++;
    const write = writeQueue.current.then(() => saveCloudWorkspace(userId, next));
    writeQueue.current = write.catch(() => {});
    void write.then(() => {
      if (workspaceRef.current === next) {
        unsynced.current = false;
        try { localStorage.removeItem(pendingSyncKey); } catch { /* Keep the in-memory state. */ }
        setCloudError("");
        setCloudStatus("synced");
      }
    }).catch((error: unknown) => {
      if (workspaceRef.current === next) {
        setCloudError(error instanceof Error ? error.message : "Cloud save failed.");
        setCloudStatus("error");
      }
    }).finally(() => { pendingCloudWrites.current--; });
  }
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const pullCloudWorkspace = () => {
      const revisionAtStart = localRevision.current;
      const requestId = ++pullRequest.current;
      return loadCloudWorkspace(userId).then((remote) => {
        if (!active || pendingCloudWrites.current || revisionAtStart !== localRevision.current || requestId !== pullRequest.current) return;
        const local = workspaceRef.current;
        if (unsynced.current || shouldSeedCloud(local, remote?.workspace ?? null)) {
          queueCloudSave(local);
          return;
        }
        if (remote) {
          const checked = validateWorkspace(remote.workspace);
          workspaceRef.current = checked;
          setWorkspace(checked);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
        }
        setCloudError("");
        setCloudStatus("synced");
      }).catch((error: unknown) => {
        if (active && requestId === pullRequest.current && revisionAtStart === localRevision.current && !pendingCloudWrites.current) {
          setCloudError(error instanceof Error ? error.message : "Cloud load failed.");
          setCloudStatus("error");
        }
      });
    };
    void pullCloudWorkspace();
    const poll = window.setInterval(() => void pullCloudWorkspace(), 3000);
    const unsubscribe = subscribeToWorkspace(userId, () => { void pullCloudWorkspace(); });
    return () => { active = false; window.clearInterval(poll); unsubscribe(); };
  }, [userId]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 7000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== STORAGE_KEY) return;
      try {
        if (e.newValue) {
          const checked = validateWorkspace(JSON.parse(e.newValue));
          localRevision.current++;
          workspaceRef.current = checked;
          setWorkspace(checked);
          setPaused(false);
          setStorageError("");
        } else {
          setPaused(true);
          setStorageError(
            "Workspace storage changed in another tab. Export your work before restoring a backup.",
          );
        }
      } catch {
        setPaused(true);
        setStorageError(
          "Another tab saved unreadable data. Saving is paused to protect your work.",
        );
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  function commit(next: Workspace, force = false) {
    if (paused && !force) {
      setNotice("Saving is paused. Open Settings to recover your workspace.");
      return false;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      localRevision.current++;
      workspaceRef.current = next;
      setWorkspace(next);
      queueCloudSave(next);
      setStorageError("");
      setPaused(false);
      return true;
    } catch {
      setStorageError(
        "Your browser could not save this change. Free up storage or export a backup.",
      );
      return false;
    }
  }
  function navigate(next: View) {
    setView(next);
    setQuery("");
    setPriority("all");
    setMobileNav(false);
    if (layout === "notes") setLayout("board");
  }
  function newTask(status: Status = "To do") {
    const now = new Date().toISOString();
    setTaskEditor({
      id: crypto.randomUUID(),
      number: workspace.nextNumber,
      title: "",
      description: "",
      projectId: project?.id ?? workspace.projects[0].id,
      status,
      priority: "Medium",
      due: view === "today" ? today : "",
      subtasks: [],
      createdAt: now,
      updatedAt: now,
    });
  }
  function saveTask(task: Task) {
    const exists = workspace.tasks.some((t) => t.id === task.id);
    if (!workspace.projects.some((p) => p.id === task.projectId)) {
      setNotice("This project no longer exists. Choose another project.");
      return;
    }
    if (
      commit({
        ...workspace,
        nextNumber: exists ? workspace.nextNumber : workspace.nextNumber + 1,
        tasks: exists
          ? workspace.tasks.map((t) => (t.id === task.id ? task : t))
          : [...workspace.tasks, { ...task, number: workspace.nextNumber }],
      })
    ) {
      setTaskEditor(null);
      setPhoneStatus(task.status);
      setNotice(exists ? "Task updated." : "A little closer. Task created.");
    }
  }
  function moveTask(id: string, status: Status) {
    commit({
      ...workspace,
      tasks: workspace.tasks.map((t) =>
        t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t,
      ),
    });
  }
  function deleteTask(task: Task) {
    if (
      commit({
        ...workspace,
        tasks: workspace.tasks.filter((t) => t.id !== task.id),
      })
    ) {
      setTaskEditor(null);
      setUndo(task);
      setNotice("Task deleted.");
    }
  }
  function saveProject(p: Project) {
    const exists = workspace.projects.some((x) => x.id === p.id);
    const id = p.id || crypto.randomUUID();
    if (
      commit({
        ...workspace,
        projects: exists
          ? workspace.projects.map((x) => (x.id === p.id ? p : x))
          : [...workspace.projects, { ...p, id }],
      })
    ) {
      setProjectEditor(null);
      navigate(id);
      setNotice(exists ? "Project updated." : "Your new project is ready.");
    }
  }
  function deleteProject(p: Project) {
    if (
      workspace.projects.length === 1 ||
      workspace.tasks.some((t) => t.projectId === p.id)
    ) {
      setNotice(
        "Keep at least one project, and move its tasks before deleting.",
      );
      return;
    }
    if (!window.confirm(`Delete “${p.name}” and its project notes?`)) return;
    if (
      commit({
        ...workspace,
        projects: workspace.projects.filter((x) => x.id !== p.id),
      })
    ) {
      setProjectEditor(null);
      navigate("overview");
      setNotice("Project deleted.");
    }
  }
  function download(text: string, name: string) {
    const url = URL.createObjectURL(
      new Blob([text], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 10_000_000)
        throw new Error("Please choose a backup smaller than 10 MB.");
      const data = validateWorkspace(JSON.parse(await file.text()));
      if (
        !window.confirm(
          `Replace this workspace with ${data.projects.length} projects and ${data.tasks.length} tasks from the backup? Export your current workspace first if you want to keep it.`,
        )
      )
        return;
      if (commit(data, true)) {
        setSettings(false);
        setTaskEditor(null);
        setProjectEditor(null);
        setUndo(null);
        navigate("overview");
        setNotice("Workspace restored.");
      }
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Could not restore this backup.",
      );
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  }
  const scoped = workspace.tasks.filter(
    (t) =>
      (!project || t.projectId === project.id) &&
      (view !== "today" || isToday(t, today)),
  );
  const filtered = scoped
    .filter(
      (t) =>
        (priority === "all" || t.priority === priority) &&
        `${t.title} ${t.description} PX-${t.number}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "priority"
        ? PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority)
        : sort === "due"
          ? (a.due || "9999").localeCompare(b.due || "9999")
          : b.createdAt.localeCompare(a.createdAt),
    );
  const filteredActive = filtered.filter((t) => t.status !== "Done");
  const heading = project?.name ?? (view === "today" ? "Today" : view === "all" ? "All tasks" : "Workspace overview");
  function openProjectEditor() {
    closeNav();
    setProjectEditor({ id: "", name: "", description: "", color: COLORS[workspace.projects.length % COLORS.length], notes: "" });
  }
  function taskCard(t: Task, compact = false) {
    const p = workspace.projects.find((x) => x.id === t.projectId)!;
    const overdue = t.due && t.due < today && t.status !== "Done";
    return (
      <article
        key={t.id}
        className={`task-card ${compact ? "compact" : ""} ${dragging === t.id ? "dragging" : ""}`}
        draggable={!compact}
        onDragStart={(e) => {
          setDragging(t.id);
          e.dataTransfer.setData("text/plain", t.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragEnd={() => {
          setDragging(null);
          setDropTarget(null);
        }}
      >
        <div className="card-top">
          <span className="task-id">PX-{t.number}</span>
          <button
            className="icon-button card-menu"
            aria-label={`Edit ${t.title}`}
            onClick={() => setTaskEditor(t)}
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
        <button className="task-title" onClick={() => setTaskEditor(t)}>
          {t.title}
        </button>
        {!compact && t.description && (
          <p className="task-description">{t.description}</p>
        )}
        <div className="task-tags">
          <span className={`priority ${t.priority.toLowerCase()}`}>
            <span className="priority-bars">
              {t.priority === "Urgent" ? "!" : "▥"}
            </span>
            {t.priority}
          </span>
          <span className="project-tag">
            <span style={{ background: p.color }} />
            {p.name}
          </span>
        </div>
        <div className="card-bottom">
          <span className={overdue ? "due overdue" : "due"}>
            {t.due ? (
              <>
                <CalendarDays size={14} />
                {overdue ? "Overdue · " : ""}
                {t.due === today ? "Today" : dateLabel(t.due)}
              </>
            ) : (
              <span className="no-date">No due date</span>
            )}
          </span>
          {t.subtasks.length > 0 && (
            <span className="subtask-count">
              <CheckSquare2 size={14} />
              {t.subtasks.filter((s) => s.done).length}/{t.subtasks.length}
            </span>
          )}
          <select
            className={`task-status ${statusClass(t.status)}`}
            aria-label={`Status of ${t.title}`}
            value={t.status}
            onChange={(e) => moveTask(t.id, e.target.value as Status)}
          >
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </article>
    );
  }
  return (
    <div className="app-shell">
      <Navigation open={mobileNav} close={closeNav}>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("overview");
          }}
          className="brand"
        >
          <span className="brand-mark">
            <LayoutGrid size={22} />
          </span>
          Project<span className="brand-x">X</span>
          <span className="brand-dot" />
        </a>
        <div className="workspace-label"><span className="workspace-icon">P</span><div>{profileName}<span>Personal workspace</span></div></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav" aria-label="Workspace">
          <button
            className={view === "overview" ? "active" : ""}
            onClick={() => navigate("overview")}
          >
            <LayoutGrid size={19} />
            Overview
          </button>
          <button
            className={view === "today" ? "active" : ""}
            onClick={() => navigate("today")}
          >
            <Sun size={19} />
            Today
            <span className="nav-count">
              {workspace.tasks.filter((t) => isToday(t, today)).length}
            </span>
          </button>
          <button
            className={view === "all" ? "active" : ""}
            onClick={() => navigate("all")}
          >
            <ClipboardList size={19} />
            All tasks<span className="nav-count">{workspace.tasks.length}</span>
          </button>
        </nav>
        <div className="nav-caption project-caption">
          YOUR PROJECTS
          <button
            className="icon-button"
            aria-label="Create project"
            onClick={openProjectEditor}
          >
            <Plus size={17} />
          </button>
        </div>
        <nav className="project-nav" aria-label="Projects">
          {workspace.projects.map((p) => (
            <button
              key={p.id}
              className={view === p.id ? "active" : ""}
              onClick={() => navigate(p.id)}
            >
              <span
                className="project-square"
                style={{ background: p.color }}
              />
              <span className="truncate">{p.name}</span>
              <span className="project-count">
                {
                  workspace.tasks.filter(
                    (t) => t.projectId === p.id && t.status !== "Done",
                  ).length
                }
              </span>
            </button>
          ))}
        </nav>
        <button
          className="new-project"
          onClick={openProjectEditor}
        >
          <Plus size={17} />
          New project
        </button>
        <div className="sidebar-bottom">
          <button
            className="settings-nav"
            onClick={() => {
              setSettings(true);
              setMobileNav(false);
            }}
          >
            <Settings size={18} />
            Settings & backups
          </button>
          <div className="profile">
            <span className="avatar">ME</span>
            <div>
              {profileName}<span>Cloud sync {cloudStatus}</span>
            </div>
          </div>
        </div>
      </Navigation>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
              aria-controls="workspace-drawer"
              aria-expanded={mobileNav}
            >
              <Menu size={21} />
            </button>
            <span className="breadcrumb-home">Workspace</span>
            <span className="slash">/</span>
            <strong>
              {project?.name ??
                (view === "today"
                  ? "Today"
                  : view === "all"
                    ? "All tasks"
                    : "Overview")}
            </strong>
          </div>
          <div className="topbar-right">
            <InstallApp compact />
            <button className="icon-button quick-theme" onClick={toggleTheme}
              aria-label={darkMode ? "Use light theme" : "Use dark theme"} title={darkMode ? "Use light theme" : "Use dark theme"}>
              {darkMode ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button
              className="avatar small-avatar"
              aria-label="Workspace settings"
              onClick={() => setSettings(true)}
            >
              ME
            </button>
          </div>
        </header>
        <main>
          {storageError && (
            <div className="storage-error" role="alert">
              {storageError}
              <button onClick={() => setSettings(true)}>Open settings</button>
            </div>
          )}
          {cloudStatus === "error" && (
            <div className="storage-error" role="alert">
              Cloud sync failed: {cloudError || "Please try again."} Your work is still saved in this browser.
              <button onClick={() => setSettings(true)}>Open settings</button>
            </div>
          )}
          <section className="page-heading">
            <div>
              <h1>{heading}</h1>
              {project?.description && <p>{project.description}</p>}
              {view === "today" && <p>Due today and overdue</p>}
            </div>
            <div className="heading-actions">
              {project && (
                <button
                  className="secondary icon-button"
                  aria-label="Project settings"
                  onClick={() => setProjectEditor(project)}
                >
                  <Settings size={19} />
                </button>
              )}
              <button className="primary" onClick={() => newTask(layout === "board" && matchMedia("(max-width: 700px)").matches ? phoneStatus : undefined)}>
                <Plus size={18} />
                New task
              </button>
            </div>
          </section>
          {view === "overview" && (
            <>
              <section className="stats" aria-label="Workspace statistics">
                <div className="stat">
                  <span className="stat-icon green">
                    <Folder size={21} />
                  </span>
                  <div>
                    <span>Active projects</span>
                    <strong>
                      {workspace.projects.length.toString().padStart(2, "0")}
                    </strong>
                  </div>
                </div>
                <div className="stat">
                  <span className="stat-icon purple">
                    <CircleDashed size={21} />
                  </span>
                  <div>
                    <span>In progress</span>
                    <strong>
                      {workspace.tasks
                        .filter((t) => t.status === "In progress")
                        .length.toString()
                        .padStart(2, "0")}
                    </strong>
                  </div>
                </div>
                <div className="stat">
                  <span className="stat-icon amber">
                    <CalendarDays size={21} />
                  </span>
                  <div>
                    <span>Due today</span>
                    <strong>
                      {active
                        .filter((t) => t.due === today)
                        .length.toString()
                        .padStart(2, "0")}
                    </strong>
                  </div>
                </div>
                <div className="stat">
                  <span className="stat-icon mint">
                    <CheckCheck size={21} />
                  </span>
                  <div>
                    <span>Completed</span>
                    <strong>{done.toString().padStart(2, "0")}</strong>
                  </div>
                </div>
              </section>
              <section className="momentum">
                <div className="momentum-copy">
                  <CheckCheck size={20} />
                  <strong>Task completion</strong>
                  <span>{done} of {workspace.tasks.length}</span>
                </div>
                <div className="momentum-progress">
                  <div>
                    <span>Complete</span>
                    <strong>{progress}%</strong>
                  </div>
                  <div className="progress-track">
                    <div style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </section>
            </>
          )}
          <section className="work-section">
            <div className="work-header">
              <div>
                <h2>
                  {project
                    ? "Project workspace"
                    : view === "today"
                      ? "Your focus for today"
                      : "Your work"}
                  <span className="heading-count">{scoped.length}</span>
                </h2>
              </div>
              <div className="view-tabs" aria-label="Task view">
                <button
                  className={layout === "board" ? "selected" : ""}
                  aria-pressed={layout === "board"}
                  onClick={() => setLayout("board")}
                >
                  <LayoutGrid size={16} />
                  Board
                </button>
                <button
                  className={layout === "list" ? "selected" : ""}
                  aria-pressed={layout === "list"}
                  onClick={() => setLayout("list")}
                >
                  <List size={17} />
                  List
                </button>
                {project && (
                  <button
                    className={layout === "notes" ? "selected" : ""}
                    aria-pressed={layout === "notes"}
                    onClick={() => setLayout("notes")}
                  >
                    <FileText size={16} />
                    Notes
                  </button>
                )}
              </div>
            </div>
            {layout === "notes" && project ? (
              <ProjectNotes
                key={project.id}
                project={project}
                save={(notes) => {
                  if (
                    commit({
                      ...workspace,
                      projects: workspace.projects.map((p) =>
                        p.id === project.id ? { ...p, notes } : p,
                      ),
                    })
                  ) {
                    setNotice("Project notes saved.");
                    return true;
                  }
                  return false;
                }}
              />
            ) : (
              <>
                <div className="toolbar">
                  <label className="search">
                    <Search size={17} />
                    <input
                      ref={searchRef}
                      aria-label="Search tasks"
                      placeholder="Search tasks…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    {query && (
                      <button
                        className="icon-button"
                        aria-label="Clear search"
                        onClick={() => setQuery("")}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </label>
                  <div className="filters">
                    <label className="filter-control">
                      <SlidersHorizontal size={16} />
                      <select
                        aria-label="Filter by priority"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                      >
                        <option value="all">All priorities</option>
                        {PRIORITIES.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                    <label className="filter-control sort-control">
                      <ArrowDownWideNarrow size={16} />
                      <select
                        aria-label="Sort tasks"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                      >
                        <option value="newest">Newest first</option>
                        <option value="due">Due date</option>
                        <option value="priority">Priority</option>
                      </select>
                    </label>
                  </div>
                </div>
                {(query || priority !== "all") && (
                  <div className="filter-summary">
                    {filtered.length} matching tasks
                    <button
                      onClick={() => {
                        setQuery("");
                        setPriority("all");
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                )}
                {layout === "board" ? (
                  <div className="board">
                    <div className="status-picker" role="group" aria-label="Board status">
                      {STATUSES.map(s => (
                        <button key={s} type="button" aria-pressed={phoneStatus === s}
                          onClick={() => setPhoneStatus(s)}>
                          {s}<span>{filtered.filter(task => task.status === s).length}</span>
                        </button>
                      ))}
                    </div>
                    {STATUSES.map((s, index) => {
                      const Icon = statusIcons[index];
                      const tasks = filtered.filter((t) => t.status === s);
                      return (
                        <section
                          key={s}
                          data-current={phoneStatus === s}
                          className={`board-column ${statusClass(s)} ${dropTarget === s ? "drop-target" : ""}`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragging) setDropTarget(s);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const id = e.dataTransfer.getData("text/plain");
                            if (workspace.tasks.some((t) => t.id === id))
                              moveTask(id, s);
                            setDropTarget(null);
                            setDragging(null);
                          }}
                        >
                          <div className="column-heading">
                            <span className={`status-icon ${statusClass(s)}`}>
                              <Icon size={17} />
                            </span>
                            <h3>{s}</h3>
                            <span className="column-count">{tasks.length}</span>
                            <button
                              className="icon-button"
                              aria-label={`Add task to ${s}`}
                              onClick={() => newTask(s)}
                            >
                              <Plus size={17} />
                            </button>
                          </div>
                          <div className="column-tasks">
                            {tasks.map((t) => taskCard(t))}
                            {!tasks.length && (
                              <div className="column-empty">
                                <Icon size={24} />
                                <span>
                                  {query || priority !== "all"
                                    ? "No matching tasks"
                                    : "No tasks yet"}
                                </span>
                              </div>
                            )}
                          </div>
                          <button
                            className="column-add"
                            onClick={() => newTask(s)}
                          >
                            <Plus size={16} />
                            Add task
                          </button>
                        </section>
                      );
                    })}
                  </div>
                ) : (
                  <div className="task-list">
                    {filtered.length ? (
                      <>
                        <div className="list-label">
                          <span>
                            {filteredActive.length} open ·{" "}
                            {filtered.length - filteredActive.length} completed
                          </span>
                          <span>
                            Change status directly or select a task to edit
                          </span>
                        </div>
                        {filtered.map((t) => taskCard(t, true))}
                      </>
                    ) : (
                      <div className="empty-list">
                        <CheckSquare2 size={32} />
                        <h3>
                          {query || priority !== "all"
                            ? "No tasks match those filters."
                            : view === "today"
                              ? "A clear day ahead."
                              : "Good things start with one task."}
                        </h3>
                        <p>
                          {view === "today"
                            ? "Tasks due today or earlier appear here."
                            : "Give your next idea a place to land."}
                        </p>
                        <button className="primary" onClick={() => newTask()}>
                          <Plus size={17} />
                          Create a task
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      </div>
      {taskEditor && (
        <TaskEditor
          key={taskEditor.id}
          task={taskEditor}
          projects={workspace.projects}
          save={saveTask}
          close={() => setTaskEditor(null)}
          remove={
            workspace.tasks.some((t) => t.id === taskEditor.id)
              ? () => deleteTask(taskEditor)
              : undefined
          }
        />
      )}
      {projectEditor && (
        <ProjectEditor
          project={projectEditor}
          save={saveProject}
          close={() => setProjectEditor(null)}
          remove={
            projectEditor.id ? () => deleteProject(projectEditor) : undefined
          }
        />
      )}
      {settings && (
        <Modal
          title="Your workspace, safely kept"
          close={() => setSettings(false)}
        >
          <div className="modal-body settings-body">
            <div className="settings-intro">
              <span className="stat-icon green">
                <Folder size={24} />
              </span>
              <div>
                <h3>A space of your own</h3>
                <p>
                  {workspace.projects.length} projects ·{" "}
                  {workspace.tasks.length} tasks
                </p>
              </div>
            </div>
            <p>Your work syncs through your account and keeps a copy in this browser. Export a backup for an extra copy.</p>
            <form onSubmit={(event) => {
              event.preventDefault();
              if (!supabase) return;
              setPasswordBusy(true);
              setPasswordMessage("");
              void supabase.auth.updateUser({ password: newPassword })
                .then(({ error }) => {
                  if (error) throw error;
                  setNewPassword("");
                  setPasswordMessage("Password updated. Use it to sign in on both devices.");
                })
                .catch((error: unknown) => setPasswordMessage(error instanceof Error ? error.message : "Could not update password."))
                .finally(() => setPasswordBusy(false));
            }}>
              <label htmlFor="account-password">Change account password
                <input id="account-password" type="password" autoComplete="new-password" minLength={6} required placeholder="New password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
              </label>
              <button className="secondary" type="submit" disabled={passwordBusy}>Update password</button>
              {passwordMessage && <p role="status">{passwordMessage}</p>}
            </form>
            <button
              className="backup-button"
              onClick={() => {
                download(
                  JSON.stringify(workspace, null, 2),
                  `projectx-backup-${today}.json`,
                );
                setNotice("Backup exported.");
              }}
            >
              <Download size={21} />
              <span>
                <strong>Export workspace</strong>
                <small>All projects, tasks, subtasks, and notes</small>
              </span>
            </button>
            <button
              className="backup-button"
              onClick={() => importRef.current?.click()}
            >
              <Upload size={21} />
              <span>
                <strong>Restore a backup</strong>
                <small>Replace this workspace with a ProjectX JSON file</small>
              </span>
            </button>
            <input
              type="file"
              ref={importRef}
              hidden
              accept=".json,application/json"
              onChange={(e) => void importFile(e.target.files?.[0])}
            />
            {paused && (
              <button
                className="secondary"
                onClick={() => {
                  try {
                    download(
                      localStorage.getItem(STORAGE_KEY) || "{}",
                      `projectx-recovery-${today}.json`,
                    );
                  } catch {
                    setNotice("Browser storage is unavailable.");
                  }
                }}
              >
                Export unreadable data for recovery
              </button>
            )}
            <button className="secondary" onClick={() => { setSettings(false); onExit(); }}>Leave workspace</button>
            <button className="secondary theme-toggle" onClick={toggleTheme}>
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              {darkMode ? "Use light theme" : "Use dark theme"}
            </button>
            <div className="settings-footnote">
              <Check size={17} />
              {supabase ? `Cloud sync ${cloudStatus}${cloudError ? `: ${cloudError}` : "."}` : "Local storage only."}
            </div>
          </div>
        </Modal>
      )}
      {(notice || undo) && (
        <div className="toast" role="status">
          <CircleCheck size={18} />
          <span>{notice || "Task deleted."}</span>
          {undo && (
            <button
              onClick={() => {
                if (!workspace.projects.some((p) => p.id === undo.projectId)) {
                  setNotice("The original project no longer exists.");
                  return;
                }
                if (
                  commit({ ...workspace, tasks: [...workspace.tasks, undo] })
                ) {
                  setUndo(null);
                  setNotice("Task restored.");
                }
              }}
            >
              Undo delete
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => {
              setNotice("");
              setUndo(null);
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
function ProjectNotes({
  project,
  save,
}: {
  project: Project;
  save: (notes: string) => boolean;
}) {
  const [notes, setNotes] = useState(project.notes);
  const dirty = notes !== project.notes;
  useEffect(() => {
    if (!dirty) setNotes(project.notes);
  }, [project.notes, dirty]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  return (
    <div className="notes-panel">
      <div>
        <h3>Ideas, decisions, and everything between.</h3>
        <p>
          A simple notebook for this project. Notes save automatically when you
          leave this field.
        </p>
      </div>
      <textarea
        aria-label="Project notes"
        rows={14}
        placeholder="Start thinking out loud…"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => {
          if (dirty) save(notes);
        }}
      />
      <div className="notes-footer">
        <span>{dirty ? "Unsaved changes" : "All notes saved"}</span>
        <button
          className="primary"
          disabled={!dirty}
          onClick={() => save(notes)}
        >
          <Check size={17} />
          Save notes
        </button>
      </div>
    </div>
  );
}
