import mongoose from "mongoose";

const SectionSchema = new mongoose.Schema(
  {
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", required: true },
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
    status: { type: String, enum: ["draft", "published"], default: "published" },
  },
  { timestamps: true }
);

SectionSchema.index({ guide: 1, slug: 1 }, { unique: true });
SectionSchema.index({ guide: 1, order: 1 }, { unique: true });

export const Section = mongoose.models.Section || mongoose.model("Section", SectionSchema);
