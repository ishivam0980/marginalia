import mongoose from "mongoose";

const UserQuestionStateSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", required: true },
    section: { type: mongoose.Schema.Types.ObjectId, ref: "Section", required: true },
    status: {
      type: String,
      enum: ["learning", "confident", "revisit", null],
      default: null,
    },
    bookmarked: { type: Boolean, default: false },
    note: { type: String, maxlength: 5000, default: "" },
    statusUpdatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

UserQuestionStateSchema.index({ user: 1, question: 1 }, { unique: true });
UserQuestionStateSchema.index({ user: 1, guide: 1, status: 1 });
UserQuestionStateSchema.index({ user: 1, bookmarked: 1 });
UserQuestionStateSchema.index(
  { user: 1, note: 1 },
  { partialFilterExpression: { note: { $gt: "" } } }
);

export const UserQuestionState =
  mongoose.models.UserQuestionState ||
  mongoose.model("UserQuestionState", UserQuestionStateSchema);
