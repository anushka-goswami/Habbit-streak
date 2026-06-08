import mongoose from "mongoose";

const completionSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    note: { type: String, default: "" }
  },
  { _id: false }
);

const habitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["health", "study", "work", "mind", "home", "finance", "custom"],
      default: "custom"
    },
    planType: { type: String, enum: ["daily", "weekly", "monthly"], required: true },
    targetCount: { type: Number, default: 1, min: 1 },
    schedule: {
      daysOfWeek: [{ type: Number, min: 0, max: 6 }],
      daysOfMonth: [{ type: Number, min: 1, max: 31 }]
    },
    reminderTime: { type: String, default: "19:30" },
    color: { type: String, default: "#0f766e" },
    description: { type: String, default: "" },
    completions: [completionSchema],
    archived: { type: Boolean, default: false }
  },
  { timestamps: true }
);

habitSchema.index({ user: 1, planType: 1, archived: 1 });

export default mongoose.model("Habit", habitSchema);
