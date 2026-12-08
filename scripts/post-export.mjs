import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const outDir = path.resolve("out");
const publicDir = path.resolve("public");
const headersSource = path.resolve("public/_headers");
const headersTarget = path.join(outDir, "_headers");

if (!fs.existsSync(outDir)) {
  console.error("post-export: out/ directory missing");
  process.exit(1);
}

if (fs.existsSync(headersSource)) {
  fs.copyFileSync(headersSource, headersTarget);
}

const noJekyll = path.join(outDir, ".nojekyll");
if (!fs.existsSync(noJekyll)) {
  fs.writeFileSync(noJekyll, "");
}

// Ensure GitHub Pages root has index.html (required for slicechain.io /)
const indexHtml = path.join(outDir, "index.html");
if (!fs.existsSync(indexHtml)) {
  const candidates = [
    path.join(outDir, "landing.html"),
    path.join(outDir, "landing", "index.html"),
  ];
  const source = candidates.find((p) => fs.existsSync(p));
  if (source) {
    fs.copyFileSync(source, indexHtml);
    console.log(`post-export: created index.html from ${path.basename(source)}`);
  } else {
    console.warn("post-export: WARNING - no index.html in out/; GitHub Pages will 404 at /");
  }
}

// Keep CNAME for custom domain
const cnameSource = path.resolve("public/CNAME");
const cnameTarget = path.join(outDir, "CNAME");
if (fs.existsSync(cnameSource) && !fs.existsSync(cnameTarget)) {
  fs.copyFileSync(cnameSource, cnameTarget);
}

/** Build agent-skills index with SHA-256 digests from public SKILL.md files. */
function buildAgentSkillsIndex() {
  const skillDefs = [
    {
      name: "gateway-api",
      description: "SlicePay Gateway REST API - invoices, payment status, hosted checkout",
      relPath: ".well-known/agent-skills/gateway-api/SKILL.md",
    },
    {
      name: "website-pay-widget",
      description: "Embed SlicePay crypto checkout on e-commerce sites via script tag or hosted URL",
      relPath: ".well-known/agent-skills/website-pay-widget/SKILL.md",
    },
  ];

  const skills = skillDefs.map((def) => {
    const filePath = path.join(publicDir, def.relPath);
    if (!fs.existsSync(filePath)) {
      console.warn(`post-export: missing skill file ${def.relPath}`);
      return null;
    }
    const content = fs.readFileSync(filePath);
    const digest = crypto.createHash("sha256").update(content).digest("hex");
    return {
      name: def.name,
      type: "skill-md",
      description: def.description,
      url: `https://slicechain.io/${def.relPath}`,
      digest: `sha256:${digest}`,
    };
  }).filter(Boolean);

  const index = {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills,
  };

  const indexRel = ".well-known/agent-skills/index.json";
  for (const base of [publicDir, outDir]) {
    const target = path.join(base, indexRel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `${JSON.stringify(index, null, 2)}\n`);
  }
  console.log(`post-export: wrote agent-skills index (${skills.length} skills)`);
}

buildAgentSkillsIndex();

/** GitHub Pages: legacy Travel Rule links used /checkout/{sessionId}/ — redirect via 404.html. */
function patchLegacyTravelRuleCheckoutRedirect() {
  const fourOhFour = path.join(outDir, "404.html");
  if (!fs.existsSync(fourOhFour)) {
    console.warn("post-export: 404.html missing — legacy /checkout/:id URLs may 404 on GitHub Pages");
    return;
  }
  const marker = "slicepay-legacy-checkout-redirect";
  let html = fs.readFileSync(fourOhFour, "utf8");
  if (html.includes(marker)) {
    return;
  }
  const snippet = `<script id="${marker}">(function(){var m=location.pathname.match(/\\/checkout\\/([^/]+)\\/?$/);if(!m||!m[1]||m[1]==="index.html")return;var q=new URLSearchParams({sessionId:m[1]});location.replace(location.origin+"/checkout/?"+q.toString());})();</script>`;
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, `<head$1>${snippet}`);
  } else {
    html = snippet + html;
  }
  fs.writeFileSync(fourOhFour, html);
  console.log("post-export: patched 404.html for legacy Travel Rule checkout URLs");
}

patchLegacyTravelRuleCheckoutRedirect();

function verifyMarketingLanguageOptions() {
  const localesPath = path.resolve("src/i18n/marketing-locales.ts");
  const src = fs.readFileSync(localesPath, "utf8");
  const block = src.match(/export const marketingLocales = \[([\s\S]*?)\] as const/);
  if (!block) {
    console.warn("post-export: could not parse marketingLocales — skip locale check");
    return;
  }
  const expected = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const html = fs.readFileSync(indexHtml, "utf8");
  const missing = expected.filter((loc) => !html.includes(`value="${loc}"`));
  if (missing.length) {
    console.error(
      "post-export: index.html language switcher missing locales:",
      missing.join(", "),
    );
    process.exit(1);
  }
  console.log(`post-export: language switcher lists ${expected.length} locales`);
}

if (fs.existsSync(indexHtml)) {
  verifyMarketingLanguageOptions();
}

console.log("post-export: cache headers and static export artifacts verified");
