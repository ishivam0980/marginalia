import dotenv from "dotenv";
import { connectDB, disconnectDB } from "../src/lib/db.js";
import { Guide, Question } from "../src/models/index.js";
import { GUIDE_REGISTRY } from "../src/data/guide-registry.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  await connectDB();

  let created = 0;
  let updated = 0;

  for (const entry of GUIDE_REGISTRY) {
    const existing = await Guide.findOne({ number: entry.number });
    if (!existing) {
      await Guide.create({
        number: entry.number,
        slug: entry.slug,
        title: entry.title,
        group: entry.group,
        order: entry.number,
        status: "draft",
      });
      created += 1;
    } else {
      const qCount = await Question.countDocuments({ guide: existing._id });
      const nextStatus = qCount > 0 ? "published" : existing.status;
      await Guide.updateOne(
        { _id: existing._id },
        {
          $set: {
            number: entry.number,
            slug: entry.slug,
            title: entry.title,
            group: entry.group,
            order: entry.number,
            status: nextStatus,
          },
        }
      );
      updated += 1;
    }
  }

  console.log(`Seeded ${GUIDE_REGISTRY.length} guides (created: ${created}, updated: ${updated}).`);
  await disconnectDB();
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
