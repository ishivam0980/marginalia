import mongoose from "mongoose";

const ReviewCardSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", required: true },
    section: { type: mongoose.Schema.Types.ObjectId, ref: "Section", required: true },
    dueDate: { type: String, required: true },
    intervalDays: { type: Number, min: 1, default: 1 },
    ease: { type: Number, min: 1.3, max: 3, default: 2.5 },
    repetitions: { type: Number, min: 0, default: 0 },
    lapses: { type: Number, min: 0, default: 0 },
    lastReviewedDate: { type: String, default: null },
    lastRating: {
      type: String,
      enum: ["again", "hard", "good", "easy", null],
      default: null,
    },
    suspended: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ReviewCardSchema.index({ user: 1, question: 1 }, { unique: true });
ReviewCardSchema.index({ user: 1, suspended: 1, dueDate: 1 });
ReviewCardSchema.index({ user: 1, guide: 1, dueDate: 1 });

export const ReviewCard =
  mongoose.models.ReviewCard ||
  mongoose.model("ReviewCard", ReviewCardSchema);
