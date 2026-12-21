import userModel from "../models/User.js";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import streamifier from "streamifier";
import { isValidName, isValidPhone, serializeUser } from "../utils/authHelpers.js";

export const getUserData = async (req, res) => {
    try {
        const user = await userModel.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        return res.status(200).json({
            success: true,
            userData: serializeUser(user),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

export const updateUserData = async (req, res) => {
    const { name, phone } = req.body;

    if (name !== undefined && !isValidName(name)) {
        return res.status(400).json({
            success: false,
            message: "Name must be between 2 and 60 characters.",
        });
    }

    if (phone !== undefined && phone !== "" && !isValidPhone(phone)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid phone number.",
        });
    }

    try {
        const user = await userModel.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }
        if (name !== undefined) {
            user.name = name.trim();
        }

        if (phone !== undefined) {
            const trimmedPhone = String(phone).trim();
            user.phone = trimmedPhone || undefined;
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            userData: serializeUser(user),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Phone number is already in use.",
            });
        }
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "An error occurred. Please try again.",
        });
    }
};

export const uploadProfileImage = async (req, res) => {
    if (!isCloudinaryConfigured) {
        return res.status(503).json({
            success: false,
            message: "Image uploads are not configured on this server.",
        });
    }

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No image file provided.",
            });
        }

        const user = await userModel.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    // Deterministic public_id overwrites the user's previous avatar so Cloudinary never accumulates orphan files
                    folder: "app_profile_pictures",
                    public_id: `user_${req.userId}`,
                    overwrite: true,
                    transformation: [
                        { width: 400, height: 400, crop: "fill", gravity: "face" },
                        { quality: "auto", fetch_format: "auto" },
                    ],
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );

            streamifier.createReadStream(req.file.buffer).pipe(stream);
        });

        user.userImage = result.secure_url;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile image updated successfully.",
            imageUrl: result.secure_url,
        });
    } catch (err) {
        console.error("Upload Error:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to upload image. Please try again later.",
        });
    }
};

export const removeProfileImage = async (req, res) => {
    if (!isCloudinaryConfigured) {
        return res.status(503).json({
            success: false,
            message: "Image service is not configured on this server.",
        });
    }

    try {
        const user = await userModel.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        if (!user.userImage) {
            return res.status(200).json({
                success: true,
                message: "No profile photo to remove.",
            });
        }

        const publicId = `app_profile_pictures/user_${req.userId}`;
        await cloudinary.uploader.destroy(publicId);

        user.userImage = "";
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile photo removed successfully.",
        });
    } catch (err) {
        console.error("Remove Image Error:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to remove image. Please try again later.",
        });
    }
};