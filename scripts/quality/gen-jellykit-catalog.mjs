import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const ROOT = (process.env.EAGLEKIT_PATH || '/Users/tanmaytiwari/Development/eaglekit/src/tools');
const OUT = (process.env.EAGLE_LIVE_PATH || '/Users/tanmaytiwari/Development/eagle-live/apps/web/public/catalog/jellykit.json');
mkdirSync('/Users/tanmaytiwari/Development/eagle-live/apps/web/public/catalog', { recursive: true });
const grab = (src, field) => {
  const m = new RegExp(field + `:\\s*'((?:[^'\\\\]|\\\\.)*)'`).exec(src);
  return m ? m[1].replace(/\\'/g, "'").replace(/\\n/g, ' ').slice(0, 220) : '';
};
const tools = [];
for (const category of readdirSync(ROOT)) {
  for (const slug of readdirSync(join(ROOT, category))) {
    const metaPath = join(ROOT, category, slug, 'meta.ts');
    try {
      const src = readFileSync(metaPath, 'utf8');
      const title = grab(src, 'title');
      const description = grab(src, 'description') || grab(src, 'intro');
      if (!title) continue;
      const kwRaw = /keywords:\s*\[([^\]]*)\]/.exec(src);
      const keywords = kwRaw ? (kwRaw[1].match(/'([^']*)'/g) ?? []).map((k) => k.replace(/'/g, '')).slice(0, 6) : [];
      tools.push({ id: `jellykit.${category}.${slug}`, category, title, description, keywords });
    } catch { /* skip */ }
  }
}
writeFileSync(OUT, JSON.stringify({ source: 'eaglekit (OpenJellykit fork) — private, self-hosted, 100% in-browser', generatedAt: new Date().toISOString(), count: tools.length, tools }, null, 0));
console.log('catalog written:', tools.length, 'tools →', OUT);
