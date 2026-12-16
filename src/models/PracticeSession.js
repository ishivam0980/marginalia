import mongoose from "mongoose";

const PracticeSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    mode: { type: String, enum: ["flashcards", "quiz", "mock"], required: true },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, default: null },
    durationSec: { type: Number, min: 0, default: 0 },
    scope: {
      guideSlugs: { type: [String], default: [] },
      sectionSlugs: { type: [String], default: [] },
      difficulty: { type: String, enum: ["easy", "medium", "hard", null], default: null },
      source: { type: String, default: "all" },
      count: { type: Number, min: 1, max: 50, default: 10 },
    },
    attempts: {
      type: [
        {
          question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
          guide: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", required: true },
          section: { type: mongoose.Schema.Types.ObjectId, ref: "Section", required: true },
          result: { type: String, enum: ["got", "partial", "missed"], required: true },
          timeSpentSec: { type: Number, min: 0, default: 0 },
          answerText: { type: String, maxlength: 3000, default: "" },
        },
      ],
      default: [],
    },
    totals: {
      got: { type: Number, min: 0, default: 0 },
      partial: { type: Number, min: 0, default: 0 },
      missed: { type: Number, min: 0, default: 0 },
    },
    localDate: { type: String, required: true },
  },
  { timestamps: true }
);

PracticeSessionSchema.index({ user: 1, startedAt: -1 });
PracticeSessionSchema.index({ user: 1, mode: 1 });

export const PracticeSession =
  mongoose.models.PracticeSession ||
  mongoose.model("PracticeSession", PracticeSessionSchema);
