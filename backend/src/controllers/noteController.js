import Note from "../models/Note.js";

export async function listNotes(req, res, next) {
  try {
    const notes = await Note.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json({ notes });
  } catch (error) {
    next(error);
  }
}

export async function saveNote(req, res, next) {
  try {
    const payload = { ...req.body, user: req.user._id };
    const note = req.params.id
      ? await Note.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, payload, {
          new: true,
          runValidators: true
        })
      : await Note.create(payload);

    if (!note) return res.status(404).json({ message: "Note not found" });
    res.status(req.params.id ? 200 : 201).json({ note });
  } catch (error) {
    next(error);
  }
}

export async function deleteNote(req, res, next) {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json({ message: "Note deleted" });
  } catch (error) {
    next(error);
  }
}
