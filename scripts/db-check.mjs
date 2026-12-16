import dotenv from "dotenv";
import { connectDB, disconnectDB } from "../src/lib/db.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const conn = await connectDB();
  const db = conn.connection.db;
  const ping = await db.admin().ping();
  console.log(`Connected to database: ${db.databaseName}`);
  console.log("Ping result:", ping);
  await disconnectDB();
}

main().catch((err) => {
  console.error("DB check failed:", err.message);
  process.exit(1);
});
