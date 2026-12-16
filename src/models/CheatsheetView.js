import mongoose from "mongoose";

const CheatsheetViewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    cheatsheet: { type: mongoose.Schema.Types.ObjectId, ref: "Cheatsheet", required: true },
    viewedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

CheatsheetViewSchema.index({ user: 1, cheatsheet: 1 });

export const CheatsheetView =
  mongoose.models.CheatsheetView ||
  mongoose.model("CheatsheetView", CheatsheetViewSchema);
