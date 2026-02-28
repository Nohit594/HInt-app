import express from "express";
import { generateProblem, deleteProblem, getProblems } from "../controllers/problemController.js";

const router = express.Router();

router.get("/", getProblems);
router.post("/generate", generateProblem);
router.delete("/:id", deleteProblem);

export default router;
