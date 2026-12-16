import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const source = path.resolve("public/brand/icon.svg");
const output = path.resolve("public/icons");
await fs.mkdir(output, { recursive: true });
const svg = await fs.readFile(source);

await sharp(svg).resize(192, 192).png().toFile(path.join(output, "icon-192.png"));
await sharp(svg).resize(512, 512).png().toFile(path.join(output, "icon-512.png"));
await sharp(svg).resize(512, 512).png().toFile(path.join(output, "icon-maskable-512.png"));
await sharp(svg).resize(180, 180).png().toFile(path.join(output, "apple-touch-icon.png"));
await sharp(svg).resize(32, 32).png().toFile(path.join(output, "favicon-32.png"));
await fs.copyFile(path.join(output, "favicon-32.png"), path.resolve("public/favicon.ico"));
