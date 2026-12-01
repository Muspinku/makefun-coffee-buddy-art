// Tiny Robot Coffee Buddy Art Jam — entry program.
//
// The artwork is a single original square PNG (entry.png, 1024x1024,
// under 1 MiB) of a tiny robot buddy holding a cup of coffee.
// This program validates it against the gate, then copies it into
// /output/entry.png for the sealed scorer.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const candidates = [join(here, "entry.png"), join(process.cwd(), "entry.png")];
const source = candidates.find((p) => existsSync(p));
if (!source) {
  throw new Error("entry.png not found next to main.ts or in the working directory");
}

// Gate check, mirroring RULES.txt: a whole PNG, at most 1 MiB,
// square, at most 1024 by 1024 pixels.
const bytes = readFileSync(source);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) {
  throw new Error("entry.png is not a PNG file");
}
if (bytes.length > 1_048_576) {
  throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width > 1024 || height > 1024) {
  throw new Error(`entry.png is ${width}x${height}, over the 1024x1024 cap`);
}
// The kit requires a square image: a rectangular PNG must fail here,
// not slip through to the sealed scorer.
if (width !== height) {
  throw new Error(`entry.png is ${width}x${height}, not square`);
}

mkdirSync("/output", { recursive: true });
// Write through a temp file and rename, so /output/entry.png is never
// left half-written; /output itself is only created, never removed.
const tmp = "/output/.entry.png.tmp";
copyFileSync(source, tmp);
renameSync(tmp, "/output/entry.png");

// Byte-identical check: the output must be the artwork, unchanged.
const sha256 = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
const sourceHash = sha256(source);
const outputHash = sha256("/output/entry.png");
if (sourceHash !== outputHash) {
  throw new Error(`output hash mismatch: ${outputHash} != ${sourceHash}`);
}
console.log(`wrote /output/entry.png (${width}x${height}, ${statSync("/output/entry.png").size} bytes, sha256 ${outputHash})`);
