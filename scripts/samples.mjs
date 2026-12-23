import { cpSync } from "node:fs";
cpSync("samples", "dist/samples", { recursive: true });
