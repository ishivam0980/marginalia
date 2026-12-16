import mongoose from "mongoose";

const QuestionSchema = new mongoose.Schema(
  {
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", required: true },
    section: { type: mongoose.Schema.Types.ObjectId, ref: "Section", required: true },
    order: { type: Number, required: true },
    question: { type: String, required: true },
    answerMd: { type: String, default: "" },
    hook: { type: String, default: "" },
    difficulty: { type: String, enum: ["easy", "medium", "hard", null], default: null },
    tags: { type: [String], default: [] },
    status: { type: String, enum: ["draft", "published"], default: "published" },
    sourceKey: { type: String, required: true, unique: true },
    importedHash: { type: String, required: true },
    version: { type: Number, default: 1 },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true }
);

QuestionSchema.index({ section: 1, order: 1 });
QuestionSchema.index({ guide: 1, status: 1 });
QuestionSchema.index({ tags: 1 });
QuestionSchema.index({ question: "text", answerMd: "text", hook: "text", tags: "text" });

export const Question = mongoose.models.Question || mongoose.model("Question", QuestionSchema);
