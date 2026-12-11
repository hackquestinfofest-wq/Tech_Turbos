/**
 * Production build for the end-to-end tests: sample data, and the assistant
 * pointed at a local path that the tests answer with page.route().
 */
import { spawnSync } from "node:child_process";

const env = { ...process.env, NEXT_PUBLIC_SAMPLE_MODE: "true", NEXT_PUBLIC_ASSISTANT_URL: "/__test/assistant" };
const result = spawnSync("npm", ["run", "build"], { stdio: "inherit", env, shell: true });
process.exit(result.status ?? 1);
