import mongoose from "mongoose";

const PlanItemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["read", "review", "practice", "cheatsheet"], required: true },
    guideSlug: { type: String, default: null },
    sectionOrders: { type: [Number], default: [] },
    count: { type: Number, default: null },
    mode: { type: String, enum: ["flashcards", "quiz", "mock", null], default: null },
  },
  { _id: false }
);

const StudyPlanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    source: { type: String, enum: ["predefined", "custom"], required: true },
    templateId: { type: String, default: null },
    title: { type: String, required: true, trim: true },
    startDate: { type: String, required: true },
    status: { type: String, enum: ["active", "paused", "completed", "abandoned"], default: "active" },
    days: {
      type: [
        {
          title: { type: String, required: true },
          items: { type: [PlanItemSchema], default: [] },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

StudyPlanSchema.index({ user: 1, status: 1 });

export const StudyPlan =
  mongoose.models.StudyPlan ||
  mongoose.model("StudyPlan", StudyPlanSchema);
