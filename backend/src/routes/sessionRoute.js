import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import {
  createSession,
  endSession,
  getActiveSessions,
  getMyRecentSessions,
  getMyInterviewSessions,
  getSessionById,
  getSessionProblem,
  joinSession,
  deleteSession,
  rateSession,
  handleAiInterviewChat,
} from "../controllers/sessionController.js";

const router = express.Router();

router.post("/", protectRoute, createSession);
router.get("/active", protectRoute, getActiveSessions);
router.get("/my-recent", protectRoute, getMyRecentSessions);
router.get("/my-interviews", protectRoute, getMyInterviewSessions);

router.get("/:id", protectRoute, getSessionById);
router.get("/:id/problem", protectRoute, getSessionProblem);
router.post("/:id/join", protectRoute, joinSession);
router.post("/:id/end", protectRoute, endSession);
router.post("/:id/rate", protectRoute, rateSession);
router.delete("/:id", protectRoute, deleteSession);
router.post("/:id/ai-chat", protectRoute, handleAiInterviewChat);

export default router;
