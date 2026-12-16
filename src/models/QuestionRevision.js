import mongoose from "mongoose";

const QuestionRevisionSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    version: { type: Number, required: true },
    snapshot: {
      question: { type: String, required: true },
      answerMd: { type: String, default: "" },
      hook: { type: String, default: "" },
      difficulty: { type: String, enum: ["easy", "medium", "hard", null], default: null },
      tags: { type: [String], default: [] },
    },
    editedBy: { type: String, default: null },
    reason: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

QuestionRevisionSchema.index({ question: 1, version: 1 });

export const QuestionRevision =
  mongoose.models.QuestionRevision ||
  mongoose.model("QuestionRevision", QuestionRevisionSchema);
