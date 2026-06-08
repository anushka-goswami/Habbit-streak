import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import jwt from "jsonwebtoken";
import morgan from "morgan";
import { randomUUID } from "node:crypto";
import { corsOptions } from "./app.js";

const state = {
  users: [],
  habits: [],
  notes: [],
  notifications: []
};

function now() {
  return new Date().toISOString();
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function calculateStreak(completions = []) {
  const completed = new Set(completions.map((item) => item.date));
  let streak = 0;
  const cursor = new Date();

  while (completed.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function publicProfile(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    isVerified: user.isVerified,
    notificationSettings: user.notificationSettings
  };
}

function signToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

function createOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function createAuthMiddleware() {
  return (req, res, next) => {
    try {
      const header = req.headers.authorization || "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : null;

      if (!token) {
        return res.status(401).json({ message: "Authentication token required" });
      }

      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = state.users.find((item) => item._id === payload.id);

      if (!user) {
        return res.status(401).json({ message: "User no longer exists" });
      }

      req.user = user;
      next();
    } catch (_error) {
      res.status(401).json({ message: "Invalid or expired token" });
    }
  };
}

function withComputedHabitFields(habit) {
  return {
    ...habit,
    streak: calculateStreak(habit.completions),
    completedToday: habit.completions.some((item) => item.date === todayKey())
  };
}

export function createMemoryApp() {
  const app = express();
  const requireAuth = createAuthMiddleware();

  app.use(cors(corsOptions));
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "habit-streak-maker-api", storage: "memory" });
  });

  app.post("/api/auth/register", async (req, res, next) => {
    try {
      const { name, email, password, phone = "", address = "" } = req.body;
      const normalizedEmail = String(email || "").trim().toLowerCase();

      if (!name || !normalizedEmail || !password) {
        return res.status(400).json({ message: "Name, email, and password are required" });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }

      if (state.users.some((user) => user.email === normalizedEmail)) {
        return res.status(409).json({ message: "Email is already registered" });
      }

      const otp = createOtp();
      const user = {
        _id: randomUUID(),
        name,
        email: normalizedEmail,
        password: await bcrypt.hash(password, 12),
        phone,
        address,
        otp,
        otpExpiresAt: Date.now() + 10 * 60 * 1000,
        isVerified: false,
        notificationSettings: { enabled: true, reminderTime: "19:30" },
        createdAt: now(),
        updatedAt: now()
      };

      state.users.push(user);
      console.log(`Development OTP for ${user.email}: ${otp}`);

      res.status(201).json({
        message: "Account created. Verify OTP to unlock the dashboard.",
        token: signToken(user),
        user: publicProfile(user),
        devOtp: otp
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/auth/login", async (req, res, next) => {
    try {
      const email = String(req.body.email || "").trim().toLowerCase();
      const user = state.users.find((item) => item.email === email);

      if (!user || !(await bcrypt.compare(req.body.password || "", user.password))) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      res.json({ token: signToken(user), user: publicProfile(user) });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/auth/otp/request", requireAuth, (req, res) => {
    const otp = createOtp();
    req.user.otp = otp;
    req.user.otpExpiresAt = Date.now() + 10 * 60 * 1000;
    req.user.updatedAt = now();
    console.log(`Development OTP for ${req.user.email}: ${otp}`);
    res.json({
      message: "OTP sent. Check email or use the development OTP shown in the app.",
      devOtp: otp
    });
  });

  app.post("/api/auth/otp/verify", requireAuth, (req, res) => {
    if (!req.user.otp || !req.user.otpExpiresAt || req.user.otpExpiresAt < Date.now()) {
      return res.status(400).json({ message: "OTP expired. Request a new one." });
    }

    if (String(req.body.otp || "") !== req.user.otp) {
      return res.status(400).json({ message: "Incorrect OTP" });
    }

    req.user.isVerified = true;
    req.user.otp = undefined;
    req.user.otpExpiresAt = undefined;
    req.user.updatedAt = now();
    res.json({ message: "OTP verified", user: publicProfile(req.user) });
  });

  app.get("/api/users/me", requireAuth, (req, res) => {
    res.json({ user: publicProfile(req.user) });
  });

  app.patch("/api/users/me", requireAuth, (req, res) => {
    ["name", "phone", "address", "notificationSettings"].forEach((field) => {
      if (req.body[field] !== undefined) req.user[field] = req.body[field];
    });
    req.user.updatedAt = now();
    res.json({ user: publicProfile(req.user) });
  });

  app.get("/api/habits", requireAuth, (req, res) => {
    const habits = state.habits
      .filter((habit) => habit.user === req.user._id && !habit.archived)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(withComputedHabitFields);
    res.json({ habits });
  });

  app.post("/api/habits", requireAuth, (req, res) => {
    const habit = {
      _id: randomUUID(),
      user: req.user._id,
      title: req.body.title,
      planType: req.body.planType || "daily",
      category: req.body.category || "custom",
      reminderTime: req.body.reminderTime || "19:30",
      color: req.body.color || "#0f766e",
      completions: [],
      archived: false,
      createdAt: now(),
      updatedAt: now()
    };

    if (!habit.title) {
      return res.status(400).json({ message: "Habit title is required" });
    }

    state.habits.push(habit);
    state.notifications.push({
      _id: randomUUID(),
      user: req.user._id,
      habit: habit._id,
      type: "system",
      title: "Habit planned",
      message: `"${habit.title}" was added to your ${habit.planType} planner.`,
      read: false,
      createdAt: now(),
      updatedAt: now()
    });
    res.status(201).json({ habit });
  });

  app.patch("/api/habits/:id", requireAuth, (req, res) => {
    const habit = state.habits.find((item) => item._id === req.params.id && item.user === req.user._id);
    if (!habit) return res.status(404).json({ message: "Habit not found" });
    Object.assign(habit, req.body, { updatedAt: now() });
    res.json({ habit });
  });

  app.post("/api/habits/:id/toggle", requireAuth, (req, res) => {
    const habit = state.habits.find((item) => item._id === req.params.id && item.user === req.user._id);
    if (!habit) return res.status(404).json({ message: "Habit not found" });

    const date = req.body.date || todayKey();
    const existingIndex = habit.completions.findIndex((item) => item.date === date);
    const completed = existingIndex === -1;

    if (completed) {
      habit.completions.push({ date, note: req.body.note || "" });
    } else {
      habit.completions.splice(existingIndex, 1);
    }

    habit.updatedAt = now();
    const streak = calculateStreak(habit.completions);
    if (completed) {
      state.notifications.push({
        _id: randomUUID(),
        user: req.user._id,
        habit: habit._id,
        type: "system",
        title: "Habit completed",
        message: `You completed "${habit.title}" for today.`,
        read: false,
        createdAt: now(),
        updatedAt: now()
      });
    }

    if (completed && streak > 0 && streak % 7 === 0) {
      state.notifications.push({
        _id: randomUUID(),
        user: req.user._id,
        habit: habit._id,
        type: "streak",
        title: `${streak} day streak`,
        message: `You kept "${habit.title}" going for ${streak} days.`,
        read: false,
        createdAt: now(),
        updatedAt: now()
      });
    }

    res.json({ habit, completed, streak });
  });

  app.delete("/api/habits/:id", requireAuth, (req, res) => {
    const habit = state.habits.find((item) => item._id === req.params.id && item.user === req.user._id);
    if (!habit) return res.status(404).json({ message: "Habit not found" });
    habit.archived = true;
    habit.updatedAt = now();
    res.json({ habit });
  });

  app.get("/api/notes", requireAuth, (req, res) => {
    const notes = state.notes
      .filter((note) => note.user === req.user._id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ notes });
  });

  app.post("/api/notes", requireAuth, (req, res) => {
    const note = {
      _id: randomUUID(),
      user: req.user._id,
      title: req.body.title || "Untitled note",
      body: req.body.body || "",
      ink: req.body.ink || "",
      createdAt: now(),
      updatedAt: now()
    };
    state.notes.push(note);
    res.status(201).json({ note });
  });

  app.patch("/api/notes/:id", requireAuth, (req, res) => {
    const note = state.notes.find((item) => item._id === req.params.id && item.user === req.user._id);
    if (!note) return res.status(404).json({ message: "Note not found" });
    Object.assign(note, req.body, { updatedAt: now() });
    res.json({ note });
  });

  app.delete("/api/notes/:id", requireAuth, (req, res) => {
    const index = state.notes.findIndex((item) => item._id === req.params.id && item.user === req.user._id);
    if (index === -1) return res.status(404).json({ message: "Note not found" });
    state.notes.splice(index, 1);
    res.json({ message: "Note deleted" });
  });

  app.get("/api/notifications", requireAuth, (req, res) => {
    const notifications = state.notifications
      .filter((item) => item.user === req.user._id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 40);
    res.json({ notifications });
  });

  app.patch("/api/notifications/read-all", requireAuth, (req, res) => {
    state.notifications.forEach((item) => {
      if (item.user === req.user._id) item.read = true;
    });
    res.json({ message: "Notifications marked as read" });
  });

  app.patch("/api/notifications/:id/read", requireAuth, (req, res) => {
    const notification = state.notifications.find((item) => item._id === req.params.id && item.user === req.user._id);
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    notification.read = true;
    res.json({ notification });
  });

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(error.status || 500).json({
      message: error.message || "Something went wrong"
    });
  });

  return app;
}
