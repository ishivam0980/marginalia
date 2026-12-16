import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import * as models from "../src/models/index.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

const withUserData = process.argv.includes("--with-user-data");
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Missing MONGODB_URI");
await mongoose.connect(uri);
const backupDir = path.resolve("backups");
await fs.mkdir(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const contentNames = ["Guide", "Section", "Question", "Cheatsheet", "Tag", "QuestionRevision"];
for (const name of contentNames) {
  const model = models[name];
  const documents = await model.find({}).lean();
  const file = path.join(backupDir, `${stamp}-${name}.json`);
  await fs.writeFile(file, JSON.stringify(documents, null, 2));
  const stat = await fs.stat(file);
  console.log(`${name}: ${documents.length} records, ${stat.size} bytes`);
}
if (withUserData) {
  const userNames = ["User", "UserQuestionState", "UserActivity", "ReviewCard", "ReviewLog", "PracticeSession", "StudyPlan", "CheatsheetView", "Story"];
  for (const name of userNames) {
    const model = models[name];
    if (!model) continue;
    const documents = await model.find({}).lean();
    const file = path.join(backupDir, `${stamp}-${name}.json`);
    await fs.writeFile(file, JSON.stringify(documents, null, 2));
    const stat = await fs.stat(file);
    console.log(`${name}: ${documents.length} records, ${stat.size} bytes`);
  }
}
await mongoose.disconnect();
