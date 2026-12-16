import mongoose from "mongoose";

const StorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, maxlength: 200 },
    context: { type: String, maxlength: 200, default: "" },
    principles: { type: [String], default: [] },
    situation: { type: String, maxlength: 2000, default: "" },
    task: { type: String, maxlength: 2000, default: "" },
    action: { type: String, maxlength: 2000, default: "" },
    result: { type: String, maxlength: 2000, default: "" },
    metrics: { type: String, maxlength: 500, default: "" },
    myRole: { type: String, maxlength: 500, default: "" },
    lessons: { type: String, maxlength: 2000, default: "" },
    tags: { type: [String], default: [] },
    strength: { type: Number, min: 1, max: 5, default: 3 },
    lastPracticedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

StorySchema.index({ user: 1, updatedAt: -1 });
StorySchema.index({ user: 1, principles: 1 });

export const Story =
  mongoose.models.Story ||
  mongoose.model("Story", StorySchema);
