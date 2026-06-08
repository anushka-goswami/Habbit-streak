import {
  Bell,
  CalendarDays,
  Check,
  Flame,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  User
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import HandwrittenPad from "./components/HandwrittenPad.jsx";
import { api } from "./lib/api.js";

const starterHabits = [
  { title: "Morning walk", planType: "daily", category: "health", color: "#0f766e", reminderTime: "07:00" },
  { title: "Study sprint", planType: "weekly", category: "study", color: "#7c3aed", reminderTime: "18:30" },
  { title: "Budget review", planType: "monthly", category: "finance", color: "#c2410c", reminderTime: "20:00" }
];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("habit-token"));
  const [user, setUser] = useState(null);
  const [habits, setHabits] = useState([]);
  const [notes, setNotes] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [mode, setMode] = useState("login");
  const [activePlan, setActivePlan] = useState("daily");
  const [message, setMessage] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    otp: ""
  });
  const [habitForm, setHabitForm] = useState({
    title: "",
    planType: "daily",
    category: "custom",
    reminderTime: "19:30",
    color: "#0f766e"
  });

  useEffect(() => {
    if (!token) return;
    async function loadDashboard() {
      try {
        const [profile, habitData, noteData, notificationData] = await Promise.all([
          api("/users/me"),
          api("/habits"),
          api("/notes"),
          api("/notifications")
        ]);
        setUser(profile.user);
        setHabits(habitData.habits);
        setNotes(noteData.notes);
        setNotifications(notificationData.notifications);
      } catch (error) {
        setMessage(error.message);
        localStorage.removeItem("habit-token");
        setToken(null);
        setUser(null);
      }
    }

    loadDashboard();
  }, [token]);

  async function submitAuth(event) {
    event.preventDefault();
    const path = mode === "login" ? "/auth/login" : "/auth/register";
    const payload = mode === "login"
      ? { email: form.email, password: form.password }
      : form;

    try {
      const data = await api(path, { method: "POST", body: JSON.stringify(payload) });
      localStorage.setItem("habit-token", data.token);
      setToken(data.token);
      setUser(data.user);
      setDevOtp(data.devOtp || "");
      setMessage(data.message || "Welcome back");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function verifyOtp() {
    try {
      const data = await api("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ otp: form.otp })
      });
      setUser(data.user);
      setDevOtp("");
      setMessage("OTP verified. Dashboard unlocked.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function createHabit(event, seed) {
    event?.preventDefault();
    const payload = seed || habitForm;
    try {
      const data = await api("/habits", { method: "POST", body: JSON.stringify(payload) });
      setHabits((current) => [data.habit, ...current]);
      setHabitForm({ ...habitForm, title: "" });
      setMessage("Habit added to your planner.");
      loadNotificationsOnly();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function toggleHabit(habit) {
    try {
      const data = await api(`/habits/${habit._id}/toggle`, { method: "POST", body: JSON.stringify({}) });
      setHabits((current) =>
        current.map((item) =>
          item._id === habit._id
            ? { ...data.habit, streak: data.streak, completedToday: data.completed }
            : item
        )
      );
      setMessage(data.completed ? "Habit marked complete." : "Habit marked incomplete.");
      loadNotificationsOnly();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function loadNotificationsOnly() {
    const data = await api("/notifications");
    setNotifications(data.notifications);
  }

  async function saveNote(note) {
    try {
      const data = await api("/notes", { method: "POST", body: JSON.stringify(note) });
      setNotes((current) => [data.note, ...current]);
    } catch (error) {
      setMessage(error.message);
    }
  }

  function logout() {
    localStorage.removeItem("habit-token");
    setToken(null);
    setUser(null);
    setDevOtp("");
  }

  const stats = useMemo(() => {
    const completed = habits.filter((habit) => habit.completedToday).length;
    const bestStreak = habits.reduce((max, habit) => Math.max(max, habit.streak || 0), 0);
    return { completed, total: habits.length, bestStreak };
  }, [habits]);

  if (!token || !user) {
    return (
      <main className="auth-shell">
        <section className="auth-art">
          <div className="aurora" />
          <div className="brand-mark">
            <Sparkles />
            <span>Habit Streak Maker</span>
          </div>
          <h1>Plan habits, build streaks, and keep your day moving.</h1>
          <div className="preview-grid">
            {starterHabits.map((habit) => (
              <div key={habit.title} className="mini-habit">
                <span style={{ background: habit.color }} />
                {habit.title}
              </div>
            ))}
          </div>
        </section>
        <section className="auth-card">
          <div className="segmented">
            <button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Login</button>
            <button className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Register</button>
          </div>
          <form onSubmit={submitAuth}>
            {mode === "register" && (
              <>
                <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </>
            )}
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input required minLength={6} type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button className="wide-button" type="submit">{mode === "login" ? "Enter dashboard" : "Create account"}</button>
          </form>
          {message && <p className="message">{message}</p>}
        </section>
      </main>
    );
  }

  const filteredHabits = habits.filter((habit) => habit.planType === activePlan);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark compact">
          <Sparkles />
          <span>Streak Maker</span>
        </div>
        <nav>
          <button className="active"><LayoutDashboard size={18} />Dashboard</button>
          <button><CalendarDays size={18} />Planner</button>
          <button><Bell size={18} />Notifications</button>
        </nav>
        <button className="logout" onClick={logout}><LogOut size={18} />Logout</button>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Welcome back</p>
            <h1>{user.name || "Your"} dashboard</h1>
          </div>
          <div className="verified-pill">
            <ShieldCheck size={18} />
            {user.isVerified ? "Verified" : "OTP pending"}
          </div>
        </header>

        {!user.isVerified && (
          <section className="otp-strip">
            <span>Verify OTP to secure this account.</span>
            {devOtp && (
              <button className="otp-code" onClick={() => setForm({ ...form, otp: devOtp })}>
                Use OTP {devOtp}
              </button>
            )}
            <input placeholder="6 digit OTP" value={form.otp} onChange={(e) => setForm({ ...form, otp: e.target.value })} />
            <button onClick={verifyOtp}>Verify</button>
            <button
              onClick={() =>
                api("/auth/otp/request", { method: "POST" })
                  .then((data) => {
                    setDevOtp(data.devOtp || "");
                    setMessage(data.message || "OTP sent again.");
                  })
                  .catch((error) => setMessage(error.message))
              }
            >
              Resend
            </button>
          </section>
        )}

        <section className="dashboard-grid">
          <section className="panel profile-panel">
            <div className="avatar"><User size={28} /></div>
            <h2>{user.name}</h2>
            <p><Mail size={16} />{user.email}</p>
            <p><Phone size={16} />{user.phone || "Phone not added"}</p>
            <p><MapPin size={16} />{user.address || "Address not added"}</p>
          </section>

          <section className="metric-strip">
            <div><Check size={22} /><strong>{stats.completed}/{stats.total}</strong><span>done today</span></div>
            <div><Flame size={22} /><strong>{stats.bestStreak}</strong><span>best streak</span></div>
            <div><Bell size={22} /><strong>{notifications.filter((item) => !item.read).length}</strong><span>alerts</span></div>
          </section>

          <section className="panel planner-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Habit Planner</p>
                <h2>Daily, weekly, monthly tracks</h2>
              </div>
              <div className="tabs">
                {["daily", "weekly", "monthly"].map((plan) => (
                  <button key={plan} className={activePlan === plan ? "active" : ""} onClick={() => setActivePlan(plan)}>
                    {plan}
                  </button>
                ))}
              </div>
            </div>

            <form className="habit-form" onSubmit={createHabit}>
              <input required placeholder="New habit title" value={habitForm.title} onChange={(e) => setHabitForm({ ...habitForm, title: e.target.value })} />
              <select value={habitForm.planType} onChange={(e) => setHabitForm({ ...habitForm, planType: e.target.value })}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
              <input type="time" value={habitForm.reminderTime} onChange={(e) => setHabitForm({ ...habitForm, reminderTime: e.target.value })} />
              <button><Plus size={18} />Add</button>
            </form>

            <div className="habit-list">
              {filteredHabits.map((habit) => (
                <article key={habit._id} className={`habit-card ${habit.completedToday ? "done" : ""}`}>
                  <button className="check-button" onClick={() => toggleHabit(habit)} title="Toggle completion">
                    <Check size={18} />
                  </button>
                  <div className="habit-color" style={{ background: habit.color }} />
                  <div>
                    <h3>{habit.title}</h3>
                    <p>{habit.category} • {habit.reminderTime} • streak {habit.streak || 0}</p>
                  </div>
                </article>
              ))}
              {filteredHabits.length === 0 && <p className="empty">No {activePlan} habits yet.</p>}
            </div>
          </section>

          <section className="panel notifications-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Reminders</p>
                <h2>Notifications</h2>
              </div>
            </div>
            {notifications.slice(0, 5).map((item) => (
              <div className="notice" key={item._id}>
                <Bell size={16} />
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.message}</p>
                </div>
              </div>
            ))}
            {notifications.length === 0 && <p className="empty">No reminders yet.</p>}
          </section>

          <HandwrittenPad onSave={saveNote} />

          <section className="panel notes-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Saved Work</p>
                <h2>Notes and task sketches</h2>
              </div>
            </div>
            <div className="notes-grid">
              {notes.slice(0, 6).map((note) => (
                <article className="note-card" key={note._id}>
                  <h3>{note.title}</h3>
                  <p>{note.body || "Handwritten note"}</p>
                  {note.ink && <img src={note.ink} alt={note.title} />}
                </article>
              ))}
            </div>
          </section>
        </section>
        {message && <div className="toast">{message}</div>}
      </section>
    </main>
  );
}
