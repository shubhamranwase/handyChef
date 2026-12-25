import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
    getUserData,
    updateUserData,
} from "../controllers/userController.js";

const userRouter = express.Router();

// All routes below require a valid Bearer access token (`req.userId` is attached by authMiddleware)
userRouter.get("/data", authMiddleware, getUserData);
userRouter.put("/update", authMiddleware, updateUserData);

export default userRouter;