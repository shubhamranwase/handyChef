import userModel from "../models/User.js";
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