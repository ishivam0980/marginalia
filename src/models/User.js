import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: "" },
    image: { type: String, default: "" },
    googleId: { type: String, default: "" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    theme: { type: String, enum: ["paper", "ink", "terminal", "sepia", null], default: null },
    lastLoginAt: { type: Date, default: Date.now },
    dailyGoal: { type: Number, min: 1, max: 100, default: 10 },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", UserSchema);
