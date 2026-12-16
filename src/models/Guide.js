import mongoose from "mongoose";

const GuideSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true, unique: true, min: 1, max: 29 },
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    group: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    order: { type: Number, required: true },
    sourceFile: { type: String, default: null },
  },
  { timestamps: true }
);

export const Guide = mongoose.models.Guide || mongoose.model("Guide", GuideSchema);
