#!/usr/bin/env node
/**
 * Rewrite the app list in README.md (between the APPS markers), and the icons
 * of the three tool headings, from
 * https://kensaur.us/apps.json, the one source for app names, taglines and
 * store links. Never edit that block by hand.
 *
 *   node scripts/sync-apps.mjs           rewrite the block
 *   node scripts/sync-apps.mjs --check   exit 1 if it is out of date
 *
 * apps.json has no tech stack, so the stack for each app lives in STACK below,
 * read from each app's package.json (2026-12-07).
 */
import { readFileSync, writeFileSync } from "node:fs";

const TOOLS = new Set(["mushi-mushi", "kenji-skills", "lazycow-studio"]); // listed above the apps
const STACK = {
  tsumagoi: "React 19, TypeScript, Vite, Supabase (Tokyo), AWS S3 and CloudFront, Playwright",
  "glot-it": "Next.js, React PWA, Capacitor, Supabase",
  "yen-yen": "React Native (Expo), Next.js, PowerSync, Supabase",
  "help-her-take-photo": "React Native (Expo), Supabase, WebRTC",
  "lets-talk": "React 19, Vite, Capacitor, Supabase; OpenAI with Claude as backup",
  "tsumagoi-plan": "React 19, Vite, three.js, Supabase",
  "daily-reports": "React 19, Vite, Supabase",
  "skin-analysis": "Next.js, React 19, Supabase",
  "project-flow": "React 19, Vite, Supabase",
  "hear-hear": "Next.js, React 19, Supabase",
  "the-wanting-mind": "React 19, Vite, Capacitor, Supabase",
  "solo-boss": "React 19, Vite, Capacitor; Express 5, Prisma, Supabase; OpenAI, Claude, Gemini",
};
const UTM = "utm_source=github&utm_medium=profile";

const res = await fetch("https://kensaur.us/apps.json");
if (!res.ok) throw new Error(`apps.json returned ${res.status}`);
const { apps } = await res.json();
const withUtm = (url) => (/^https:\/\/([a-z-]+\.)?kensaur\.us\//.test(url) ? `${url}${url.includes("?") ? "&" : "?"}${UTM}` : url);

const rows = apps
  .filter((a) => !TOOLS.has(a.id) && a.status !== "paused")
  .map((a) => {
    const links = [`[Web](${withUtm(a.url)})`];
    if (a.stores?.ios) links.push(`[iOS](${a.stores.ios})`);
    if (a.stores?.android) links.push(`[Android](${a.stores.android})`);
    const name = `**${a.name.en}**${a.status === "prototype" ? " (prototype)" : ""}`;
    return `| ${name}<br>${a.tagline.en} | ${STACK[a.id] ?? ""} | ${links.join(" · ")} |`;
  });
const block = ["<!-- APPS:START (scripts/sync-apps.mjs writes this from kensaur.us/apps.json) -->", "| App | Built with | Get it |", "|:--|:--|:--|", ...rows, "<!-- APPS:END -->"].join("\n");

const readme = readFileSync("README.md", "utf8").replace(/\r\n/g, "\n");
let next = readme.replace(/<!-- APPS:START[\s\S]*?<!-- APPS:END -->/, block);
// The three tool headings take their icon from apps.json too: "### <img src=…> [Name](repo)".
for (const a of apps.filter((x) => TOOLS.has(x.id))) {
  const lines = next.split("\n");
  const i = lines.findIndex((l) => l.startsWith("### <img src=\"") && l.includes(`](${a.repo})`));
  if (i === -1) throw new Error(`README.md has no heading for ${a.id}`);
  lines[i] = lines[i].replace(/^### <img src="[^"]*"/, `### <img src="${a.icon}"`);
  next = lines.join("\n");
}
if (!/<!-- APPS:START/.test(readme)) throw new Error("README.md has no APPS markers");
if (process.argv.includes("--check")) {
  if (next !== readme) { console.error("✗ README app list is out of date. Run: node scripts/sync-apps.mjs"); process.exit(1); }
  console.log("✓ README app list matches apps.json");
} else {
  writeFileSync("README.md", next);
  console.log(`✓ ${rows.length} apps written from apps.json`);
}
