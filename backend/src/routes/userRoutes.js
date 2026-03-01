import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { getMe, updateUserRole } from "../controllers/userController.js";

const router = express.Router();

router.get("/me", protectRoute, getMe);
router.patch("/role", protectRoute, updateUserRole);

export default router;
