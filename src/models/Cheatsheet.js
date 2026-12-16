import mongoose from "mongoose";

const CheatsheetSchema = new mongoose.Schema(
  {
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", required: true },
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    bodyMd: { type: String, default: "" },
    order: { type: Number, required: true },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

CheatsheetSchema.index({ guide: 1, slug: 1 }, { unique: true });
CheatsheetSchema.index({ title: "text", bodyMd: "text", tags: "text" });

export const Cheatsheet =
  mongoose.models.Cheatsheet || mongoose.model("Cheatsheet", CheatsheetSchema);
