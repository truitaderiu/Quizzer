import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const QUIZZES_DIR = path.join(ROOT, 'src', 'data', 'quizzes');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const nowArg = args.find((a) => a.startsWith('--now='));
const nowMs = nowArg ? Date.parse(nowArg.slice('--now='.length)) : Date.now();

if (Number.isNaN(nowMs)) {
  console.error(`Invalid --now timestamp: ${nowArg}`);
  process.exit(1);
}

const expired = [];

if (fs.existsSync(QUIZZES_DIR)) {
  for (const entry of fs.readdirSync(QUIZZES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const packDir = path.join(QUIZZES_DIR, entry.name);
    const packPath = path.join(packDir, 'pack.json');
    if (!fs.existsSync(packPath)) continue;
    try {
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
      if (pack.expiresAt && !Number.isNaN(Date.parse(pack.expiresAt))) {
        if (nowMs >= Date.parse(pack.expiresAt)) {
          expired.push({ name: entry.name, dir: packDir, expiresAt: pack.expiresAt });
        }
      }
    } catch (err) {
      console.error(`Failed to parse ${packPath}: ${err.message}`);
      process.exit(1);
    }
  }
}

for (const item of expired) {
  if (dryRun) {
    console.log(`[dry-run] Would purge expired pack: ${item.name} (expiresAt=${item.expiresAt})`);
  } else {
    fs.rmSync(item.dir, { recursive: true, force: true });
    console.log(`Purged expired pack: ${item.name} (expiresAt=${item.expiresAt})`);
  }
}

// Keep directory placeholder clean or remove empty parent cleanly
if (!dryRun && fs.existsSync(QUIZZES_DIR)) {
  const remaining = fs.readdirSync(QUIZZES_DIR).filter((n) => n !== '.gitkeep');
  if (remaining.length === 0) {
    fs.writeFileSync(path.join(QUIZZES_DIR, '.gitkeep'), '', 'utf8');
  }
}

console.log(`PURGED_COUNT=${expired.length}`);
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `purged_count=${expired.length}\n`, 'utf8');
}
