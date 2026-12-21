import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
    getUserData,
    removeProfileImage,
    updateUserData,
    uploadProfileImage,
} from "../controllers/userController.js";

const userRouter = express.Router();

// All routes below require a valid Bearer access token (`req.userId` is attached by authMiddleware)
userRouter.get("/data", authMiddleware, getUserData);
userRouter.put("/update", authMiddleware, updateUserData);
userRouter.post("/upload-image", authMiddleware, upload.single("image"), uploadProfileImage);
userRouter.post("/remove-image", authMiddleware, removeProfileImage);

export default userRouter;