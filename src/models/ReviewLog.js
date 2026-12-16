import mongoose from "mongoose";

const ReviewLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", required: true },
    date: { type: String, required: true },
    rating: {
      type: String,
      enum: ["again", "hard", "good", "easy"],
      required: true,
    },
    previousInterval: { type: Number, required: true },
    newInterval: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ReviewLogSchema.index({ user: 1, date: 1 });
ReviewLogSchema.index({ user: 1, question: 1 });

export const ReviewLog =
  mongoose.models.ReviewLog ||
  mongoose.model("ReviewLog", ReviewLogSchema);
