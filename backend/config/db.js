import { env } from "./env.js";
import mongoose from "mongoose";
const connectToDb = async () => {
    try {
        await mongoose.connect(env.mongodbURI);
        console.log("MongoDB connected successfully");

    } catch (error) {
        console.log("Database connection failed.", error);
        process.exit(1);
    }
}

export default connectToDb;