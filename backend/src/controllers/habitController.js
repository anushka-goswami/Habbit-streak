import Habit from "../models/Habit.js";
import Notification from "../models/Notification.js";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function calculateStreak(completions) {
  const completed = new Set(completions.map((item) => item.date));
  let streak = 0;
  const cursor = new Date();

  while (completed.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export async function listHabits(req, res, next) {
  try {
    const habits = await Habit.find({ user: req.user._id, archived: false }).sort({ createdAt: -1 });
    res.json({
      habits: habits.map((habit) => ({
        ...habit.toObject(),
        streak: calculateStreak(habit.completions),
        completedToday: habit.completions.some((item) => item.date === todayKey())
      }))
    });
  } catch (error) {
    next(error);
  }
}

export async function createHabit(req, res, next) {
  try {
    const habit = await Habit.create({ ...req.body, user: req.user._id });
    await Notification.create({
      user: req.user._id,
      habit: habit._id,
      type: "system",
      title: "Habit planned",
      message: `"${habit.title}" was added to your ${habit.planType} planner.`
    });
    res.status(201).json({ habit });
  } catch (error) {
    next(error);
  }
}

export async function updateHabit(req, res, next) {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!habit) return res.status(404).json({ message: "Habit not found" });
    res.json({ habit });
  } catch (error) {
    next(error);
  }
}

export async function toggleCompletion(req, res, next) {
  try {
    const date = req.body.date || todayKey();
    const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });

    if (!habit) return res.status(404).json({ message: "Habit not found" });

    const existingIndex = habit.completions.findIndex((item) => item.date === date);
    const completed = existingIndex === -1;

    if (completed) {
      habit.completions.push({ date, note: req.body.note || "" });
    } else {
      habit.completions.splice(existingIndex, 1);
    }

    await habit.save();

    const streak = calculateStreak(habit.completions);
    if (completed) {
      await Notification.create({
        user: req.user._id,
        habit: habit._id,
        type: "system",
        title: "Habit completed",
        message: `You completed "${habit.title}" for today.`
      });
    }

    if (completed && streak > 0 && streak % 7 === 0) {
      await Notification.create({
        user: req.user._id,
        habit: habit._id,
        type: "streak",
        title: `${streak} day streak`,
        message: `You kept "${habit.title}" going for ${streak} days.`
      });
    }

    res.json({ habit, completed, streak });
  } catch (error) {
    next(error);
  }
}

export async function archiveHabit(req, res, next) {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { archived: true },
      { new: true }
    );

    if (!habit) return res.status(404).json({ message: "Habit not found" });
    res.json({ habit });
  } catch (error) {
    next(error);
  }
}
