import mongoose from "mongoose";

const UserActivitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    count: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

UserActivitySchema.index({ user: 1, date: 1 }, { unique: true });

export const UserActivity =
  mongoose.models.UserActivity || mongoose.model("UserActivity", UserActivitySchema);
