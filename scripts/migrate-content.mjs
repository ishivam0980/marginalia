import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import dotenv from "dotenv";
import { connectDB, disconnectDB } from "../src/lib/db.js";
import { Guide, Section, Question } from "../src/models/index.js";
import { GUIDE_REGISTRY } from "../src/data/guide-registry.js";
import { extractGuideFromHtml } from "./lib/parse-guide-html.mjs";
import { convertQuestionItem, verifyConvertedMarkdown } from "./lib/html-to-md.mjs";

dotenv.config({ path: ".env.local" });
dotenv.config();

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, "content-source");
const DOCS_DIR = path.join(ROOT, "docs");
const MAP_PATH = path.join(ROOT, "scripts", "file-guide-map.json");

function parseArgs() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const force = args.includes("--force");
  const onlyIdx = args.indexOf("--only");
  const onlySlug = onlyIdx !== -1 ? args[onlyIdx + 1] : null;
  return { apply, force, onlySlug };
}

function computeContentHash(doc) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify({ q: doc.question, a: doc.answerMd, h: doc.hook }))
    .digest("hex");
}

function slugifySection(title, order) {
  const base = String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `section-${order}`;
}

function buildMarkdownReport(report) {
  const lines = [
    "# Migration Report",
    "",
    `Generated: ${report.generatedAt}`,
    `Mode: ${report.mode}`,
    "",
    "## Per-Guide Counts",
    "",
    "| File | Guide | Sections | Questions | Imported | Updated | Unchanged | Skipped |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];

  for (const g of report.guides) {
    lines.push(
      `| ${g.file} | ${g.guideSlug} | ${g.sections} | ${g.questions} | ${g.imported} | ${g.updated} | ${g.unchanged} | ${g.skipped} |`
    );
  }

  lines.push("", `## Needs Review (< 98% similarity) (${report.needsReview.length})`, "");
  if (report.needsReview.length === 0) {
    lines.push("None.");
  } else {
    for (const item of report.needsReview.slice(0, 50)) {
      lines.push(
        `- **${item.sourceKey}** (${item.similarity}%): orig="${item.diffPreview?.orig}" | rt="${item.diffPreview?.roundTrip}"`
      );
    }
    if (report.needsReview.length > 50) {
      lines.push(`- ...and ${report.needsReview.length - 50} more in docs/migration-report.json`);
    }
  }

  lines.push("", `## Flagged Elements (${report.flaggedElements.length})`, "");
  if (report.flaggedElements.length === 0) {
    lines.push("None.");
  } else {
    for (const f of report.flaggedElements) {
      lines.push(`- **${f.sourceKey}**: ${f.elements.join(", ")}`);
    }
  }

  lines.push("", `## Empty Answers (${report.emptyAnswers.length})`, "");
  lines.push(report.emptyAnswers.length === 0 ? "None." : report.emptyAnswers.join(", "));

  lines.push("", `## Duplicate Questions (${report.duplicates.length})`, "");
  if (report.duplicates.length === 0) {
    lines.push("None.");
  } else {
    for (const d of report.duplicates) {
      lines.push(`- **${d.sourceKey}**: ${d.question}`);
    }
  }

  lines.push("", `## Failures (${report.failures.length})`, "");
  if (report.failures.length === 0) {
    lines.push("None.");
  } else {
    for (const err of report.failures) {
      lines.push(`- ${err}`);
    }
  }

  return lines.join("\n");
}

async function main() {
  const { apply, force, onlySlug } = parseArgs();

  if (apply && !process.env.MONGODB_URI) {
    console.error("Refusing --apply: MONGODB_URI is missing.");
    process.exit(1);
  }

  const fileGuideMap = JSON.parse(fs.readFileSync(MAP_PATH, "utf8"));
  const entries = Object.entries(fileGuideMap).filter(
    ([, slug]) => !onlySlug || slug === onlySlug
  );

  if (entries.length === 0) {
    console.error("No matching entries found in file-guide-map.json.");
    process.exit(1);
  }

  if (apply) {
    const conn = await connectDB();
    console.log(`Target database: ${conn.connection.db.databaseName}`);
  }

  const report = {
    generatedAt: new Date().toISOString(),
    mode: apply ? (force ? "apply-force" : "apply") : "dry-run",
    guides: [],
    needsReview: [],
    flaggedElements: [],
    emptyAnswers: [],
    duplicates: [],
    failures: [],
    samples: [],
  };

  for (const [filename, guideSlug] of entries) {
    const filePath = path.join(SOURCE_DIR, filename);
    const registryEntry = GUIDE_REGISTRY.find((g) => g.slug === guideSlug);
    if (!registryEntry) {
      report.failures.push(`Unknown guide slug "${guideSlug}" for ${filename}`);
      continue;
    }

    let extracted;
    try {
      extracted = extractGuideFromHtml(filePath);
    } catch (err) {
      report.failures.push(`${filename}: ${err.message}`);
      continue;
    }

    let guideDoc = null;
    if (apply) {
      guideDoc = await Guide.findOne({ slug: guideSlug });
      if (!guideDoc) {
        guideDoc = await Guide.create({
          number: registryEntry.number,
          slug: registryEntry.slug,
          title: registryEntry.title,
          group: registryEntry.group,
          order: registryEntry.number,
          status: "published",
          sourceFile: filename,
        });
      } else {
        await Guide.updateOne(
          { _id: guideDoc._id },
          { $set: { sourceFile: filename, status: "published" } }
        );
      }
    }

    let imported = 0;
    let updated = 0;
    let unchanged = 0;
    let skipped = 0;
    let questionTotal = 0;
    const seenQuestions = new Set();

    for (let sIdx = 0; sIdx < extracted.sections.length; sIdx += 1) {
      const sec = extracted.sections[sIdx];
      const sectionOrder = sIdx + 1;
      const sectionSlug = slugifySection(sec.title, sectionOrder);

      let sectionDoc = null;
      if (apply) {
        sectionDoc = await Section.findOneAndUpdate(
          { guide: guideDoc._id, order: sectionOrder },
          {
            $set: {
              guide: guideDoc._id,
              slug: sectionSlug,
              title: sec.title,
              order: sectionOrder,
              status: "published",
            },
          },
          { upsert: true, new: true }
        );
      }

      for (let qIdx = 0; qIdx < sec.questions.length; qIdx += 1) {
        questionTotal += 1;
        const qOrder = qIdx + 1;
        const sourceKey = `${guideSlug}:${sectionOrder}:${qOrder}`;
        const rawItem = sec.questions[qIdx];
        const converted = convertQuestionItem(rawItem, guideSlug);
        const verification = await verifyConvertedMarkdown(converted);

        if (!converted.answerMd) {
          report.emptyAnswers.push(sourceKey);
        }
        if (seenQuestions.has(converted.question)) {
          report.duplicates.push({ sourceKey, question: converted.question.slice(0, 80) });
        }
        seenQuestions.add(converted.question);

        if (converted.flaggedElements.length > 0) {
          report.flaggedElements.push({ sourceKey, elements: converted.flaggedElements });
        }
        if (!verification.balancedFences) {
          report.failures.push(`${sourceKey}: unbalanced code fences`);
        }
        if (verification.hasRawHtml) {
          report.flaggedElements.push({
            sourceKey,
            elements: [`raw:${verification.rawHtmlTag}`],
          });
        }
        if (verification.needsReview) {
          report.needsReview.push({
            sourceKey,
            similarity: verification.similarity,
            diffPreview: verification.diffPreview,
          });
        }

        if (report.samples.length < 5 && converted.answerMd.includes("```") && converted.hook) {
          report.samples.push({
            sourceKey,
            question: converted.question,
            hook: converted.hook,
            answerMd: converted.answerMd.slice(0, 500),
          });
        }

        const importedHash = computeContentHash(converted);

        if (apply) {
          const existing = await Question.findOne({ sourceKey });
          if (!existing) {
            await Question.create({
              guide: guideDoc._id,
              section: sectionDoc._id,
              order: qOrder,
              question: converted.question,
              answerMd: converted.answerMd,
              hook: converted.hook,
              status: "published",
              sourceKey,
              importedHash,
              version: 1,
            });
            imported += 1;
          } else {
            const currentHash = computeContentHash(existing);
            const isEditedInApp = currentHash !== existing.importedHash;
            if (isEditedInApp && !force) {
              skipped += 1;
            } else if (existing.importedHash === importedHash && existing.order === qOrder) {
              unchanged += 1;
            } else {
              await Question.updateOne(
                { _id: existing._id },
                {
                  $set: {
                    guide: guideDoc._id,
                    section: sectionDoc._id,
                    order: qOrder,
                    question: converted.question,
                    answerMd: converted.answerMd,
                    hook: converted.hook,
                    importedHash,
                  },
                }
              );
              updated += 1;
            }
          }
        }
      }
    }

    report.guides.push({
      file: filename,
      guideSlug,
      sections: extracted.sections.length,
      questions: questionTotal,
      imported,
      updated,
      unchanged,
      skipped,
    });
  }

  if (!fs.existsSync(DOCS_DIR)) {
    fs.mkdirSync(DOCS_DIR, { recursive: true });
  }
  fs.writeFileSync(path.join(DOCS_DIR, "migration-report.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(DOCS_DIR, "migration-report.md"), buildMarkdownReport(report));

  const totals = report.guides.reduce(
    (acc, g) => ({
      sections: acc.sections + g.sections,
      questions: acc.questions + g.questions,
      imported: acc.imported + g.imported,
      updated: acc.updated + g.updated,
      unchanged: acc.unchanged + g.unchanged,
      skipped: acc.skipped + g.skipped,
    }),
    { sections: 0, questions: 0, imported: 0, updated: 0, unchanged: 0, skipped: 0 }
  );

  console.log(
    `Migration (${report.mode}): ${report.guides.length} guides, ${totals.sections} sections, ${totals.questions} questions`
  );
  if (apply) {
    console.log(
      `Imported: ${totals.imported}, Updated: ${totals.updated}, Unchanged: ${totals.unchanged}, Skipped: ${totals.skipped}`
    );
  }
  console.log(
    `Needs review: ${report.needsReview.length}, Flagged: ${report.flaggedElements.length}, Failures: ${report.failures.length}`
  );
  console.log("Wrote docs/migration-report.md and docs/migration-report.json");

  if (apply) {
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
