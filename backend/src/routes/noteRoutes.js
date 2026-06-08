import { Router } from "express";
import { deleteNote, listNotes, saveNote } from "../controllers/noteController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", listNotes);
router.post("/", saveNote);
router.patch("/:id", saveNote);
router.delete("/:id", deleteNote);

export default router;
