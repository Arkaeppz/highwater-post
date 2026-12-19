// HIGHWATER POST entrypoint: hand the game, screenshots and dossier to /output.
// Every path resolves from this module file, never the working directory,
// so the grader can run it from anywhere.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
for (const part of ["game", "screenshots"]) {
  rmSync(join(out, part), { recursive: true, force: true });
  cpSync(join(root, part), join(out, part), { recursive: true });
}
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 }
});
writeFileSync(join(out, "dossier.json"), dossier);
console.log("HIGHWATER POST handed in: game/, screenshots/, dossier.json (" +
  dossier.length + " bytes) -> " + out);
