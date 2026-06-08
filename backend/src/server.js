import dotenv from "dotenv";
import { createApp } from "./app.js";
import { connectDb } from "./config/db.js";
import { createMemoryApp } from "./memoryApp.js";
import { startReminderScheduler } from "./services/reminderScheduler.js";

dotenv.config();

const port = process.env.PORT || 5000;
const allowMemoryFallback = process.env.MEMORY_FALLBACK !== "false";

function listen(app, mode) {
  app.listen(port, () => {
    console.log(`API running on http://localhost:${port}`);
    console.log(`Storage mode: ${mode}`);
  });
}

connectDb()
  .then(() => {
    const app = createApp();
    listen(app, "mongodb");
    startReminderScheduler();
  })
  .catch((error) => {
    console.error("MongoDB connection failed", error.message);

    if (!allowMemoryFallback) {
      console.error("Failed to start server", error);
      process.exit(1);
    }

    console.warn("Starting local in-memory API. Data will reset when the server stops.");
    listen(createMemoryApp(), "memory");
  });
