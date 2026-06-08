import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "Untitled note", trim: true },
    body: { type: String, default: "" },
    ink: { type: String, default: "" },
    linkedHabit: { type: mongoose.Schema.Types.ObjectId, ref: "Habit" },
    tags: [{ type: String, trim: true }]
  },
  { timestamps: true }
);

export default mongoose.model("Note", noteSchema);
