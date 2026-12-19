// Drafts a plan for a profile and saves it to /samples as JSON (for the app) and Markdown (to read).
// Run: npm run draft            (uses the synthetic Rajendra profile)
//      npm run draft -- data/other.json
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";
import { draftPlan } from "../lib/planner/draft.js";
import { renderDraft } from "../lib/planner/render.js";

const file = process.argv[2] ?? "data/rajendra.test.json";
const profile = JSON.parse(await readFile(file, "utf8"));
console.log(`Drafting a plan for ${profile.name}... (this takes 1 to 3 minutes)`);

try {
  const result = await draftPlan(profile);
  await mkdir("samples", { recursive: true });
  const stamp = result.drafted_at.replace(/[:.]/g, "-").slice(0, 19);
  const base = path.join("samples", `${path.basename(file, ".json")}-${stamp}`);
  await writeFile(`${base}.json`, JSON.stringify({ profile, ...result }, null, 2));
  await writeFile(`${base}.md`, renderDraft(result, profile));
  const blocks = result.findings.filter((f) => f.level === "block").length;
  console.log(`Saved ${base}.md and .json`);
  console.log(`Safety checks: ${blocks} blocking, ${result.findings.length - blocks} to check. Tokens: ${result.usage.input_tokens} in, ${result.usage.output_tokens} out.`);
} catch (e) {
  if (e instanceof OpenAI.AuthenticationError) console.error("The OpenAI API key is missing or wrong. Put OPENAI_API_KEY in .env.local (see .env.example).");
  else if (e instanceof OpenAI.RateLimitError) console.error("Too many requests, or no credit left on the OpenAI account. Check billing, wait a minute and try again.");
  else if (e instanceof OpenAI.NotFoundError) console.error(`The model was not found. Set OPENAI_MODEL in .env.local to a model your account can use. (${e.message})`);
  else if (e instanceof OpenAI.APIError) console.error(`OpenAI API error ${e.status}: ${e.message}`);
  else if (e instanceof OpenAI.OpenAIError && /credential|api.?key/i.test(e.message)) console.error("No OpenAI API key found. Put OPENAI_API_KEY in .env.local (see .env.example).");
  else console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
