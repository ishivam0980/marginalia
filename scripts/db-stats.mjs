import dotenv from "dotenv";
import { connectDB, disconnectDB } from "../src/lib/db.js";
import { Guide, Section, Question } from "../src/models/index.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  await connectDB();

  const guides = await Guide.find().sort({ order: 1 }).lean();
  console.log("Guide | Status | Sections | Questions | Drafts | Published");
  console.log("--- | --- | --- | --- | --- | ---");

  let totalSections = 0;
  let totalQuestions = 0;

  for (const g of guides) {
    const [secCount, qCount, draftCount, pubCount] = await Promise.all([
      Section.countDocuments({ guide: g._id }),
      Question.countDocuments({ guide: g._id }),
      Question.countDocuments({ guide: g._id, status: "draft" }),
      Question.countDocuments({ guide: g._id, status: "published" }),
    ]);
    totalSections += secCount;
    totalQuestions += qCount;
    console.log(
      `#${g.number} ${g.title} | ${g.status} | ${secCount} | ${qCount} | ${draftCount} | ${pubCount}`
    );
  }

  console.log(`Total guides: ${guides.length}, sections: ${totalSections}, questions: ${totalQuestions}`);
  await disconnectDB();
}

main().catch((err) => {
  console.error("db:stats failed:", err.message);
  process.exit(1);
});
