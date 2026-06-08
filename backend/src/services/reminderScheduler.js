import cron from "node-cron";
import Habit from "../models/Habit.js";
import Notification from "../models/Notification.js";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function currentTimeKey() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function isScheduledToday(habit) {
  const now = new Date();
  const day = now.getDay();
  const date = now.getDate();

  if (habit.planType === "daily") return true;
  if (habit.planType === "weekly") return habit.schedule.daysOfWeek.length === 0 || habit.schedule.daysOfWeek.includes(day);
  return habit.schedule.daysOfMonth.length === 0 || habit.schedule.daysOfMonth.includes(date);
}

export function startReminderScheduler() {
  cron.schedule("* * * * *", async () => {
    const time = currentTimeKey();
    const date = todayKey();
    const habits = await Habit.find({ archived: false, reminderTime: time }).populate("user");

    await Promise.all(
      habits
        .filter((habit) => habit.user?.notificationSettings?.enabled)
        .filter((habit) => isScheduledToday(habit))
        .filter((habit) => !habit.completions.some((item) => item.date === date))
        .map((habit) =>
          Notification.create({
            user: habit.user._id,
            habit: habit._id,
            type: "reminder",
            title: "Habit reminder",
            message: `Complete "${habit.title}" before the day ends.`
          })
        )
    );
  });
}
