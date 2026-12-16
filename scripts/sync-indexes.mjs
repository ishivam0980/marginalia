import dotenv from "dotenv";
import mongoose from "mongoose";
import * as models from "../src/models/index.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Missing MONGODB_URI");
await mongoose.connect(uri);
for (const model of Object.values(models)) {
  if (!model?.syncIndexes) continue;
  const result = await model.syncIndexes();
  console.log(`${model.modelName}: ${Array.isArray(result) ? result.join(", ") : "synced"}`);
}
await mongoose.disconnect();
