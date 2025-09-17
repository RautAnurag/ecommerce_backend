import dotenv from 'dotenv';
import path from "path";
console.log("Path:", path);
import { fileURLToPath } from "url";
console.log("FileURLToPath:", fileURLToPath);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the backend folder
dotenv.config({ path: path.join(__dirname, "../.env") });

import mongoose from "mongoose";
import userModel from "./models/user.models.js";

dotenv.config();

(async () => {
  try {
    console.log("🔑 Seeding Admin User...",process.env.MONGO_URI);
    await mongoose.connect(process.env.MONGO_URI);
    console.log("🚀 Connected to MongoDB");

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("Admin credentials missing in .env");
    }

    const exists = await userModel.findOne({ email });
    if (exists) {
      console.log("Admin already exists:", exists.email);
      process.exit(0);
    }

    const admin = await userModel.create({
      fullName: { firstName: "Super", lastName: "Admin" },
      email,
      password,
      role: "admin",
    });

    console.log("🎉 Admin created:", admin.email);
    process.exit(0);
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  }
})();
