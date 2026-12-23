import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
const files = ["perpustakaan.db", "perpustakaan.db-wal", "perpustakaan.db-shm"];

for (const file of files) {
  const full = path.join(dataDir, file);
  if (fs.existsSync(full)) {
    fs.rmSync(full);
    console.log(`removed ${path.relative(process.cwd(), full)}`);
  }
}

console.log("Database direset. Jalankan `pnpm dev` untuk membuat ulang data seed.");
