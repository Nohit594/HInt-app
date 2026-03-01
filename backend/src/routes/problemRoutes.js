import express from "express";
import { generateProblem, deleteProblem, getProblems } from "../controllers/problemController.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

router.get("/", protectRoute, getProblems);
router.post("/generate", protectRoute, generateProblem);
router.delete("/:id", protectRoute, deleteProblem);

export default router;
