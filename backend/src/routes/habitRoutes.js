import { Router } from "express";
import {
  archiveHabit,
  createHabit,
  listHabits,
  toggleCompletion,
  updateHabit
} from "../controllers/habitController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", listHabits);
router.post("/", createHabit);
router.patch("/:id", updateHabit);
router.post("/:id/toggle", toggleCompletion);
router.delete("/:id", archiveHabit);

export default router;
