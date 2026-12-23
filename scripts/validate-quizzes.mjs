import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';

const ROOT = process.cwd();
const QUIZZES_DIR = path.join(ROOT, 'src', 'data', 'quizzes');
const PII_PATTERNS = [
  /marc\s+mart[ií]n/i,
  /caba[nñ]ero/i,
  /miguel\.mudarra/i,
  /@estudiantat\.upc\.edu/i,
  /@upc\.edu/i,
];

function checkLatex(text, location, errors) {
  if (typeof text !== 'string') return;
  const re = /\$\$([\s\S]+?)\$\$|\$((?:\\.|[^$\n])+)\$/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const expr = (m[1] ?? m[2] ?? '').trim();
    if (!expr) continue;
    try {
      katex.renderToString(expr, {
        displayMode: Boolean(m[1]),
        throwOnError: true,
        strict: false,
      });
    } catch (err) {
      errors.push(`${location}: KaTeX error in "${expr}": ${err.message}`);
    }
  }
}

function scanTextForPii(raw, filePath, errors) {
  for (const pat of PII_PATTERNS) {
    if (pat.test(raw)) {
      errors.push(`${filePath}: potential personal data match (${pat})`);
    }
  }
}

function validatePack(packPath, errors, summary) {
  const raw = fs.readFileSync(packPath, 'utf8');
  const rel = path.relative(ROOT, packPath);
  scanTextForPii(raw, rel, errors);

  let pack;
  try {
    pack = JSON.parse(raw);
  } catch (err) {
    errors.push(`${rel}: invalid JSON: ${err.message}`);
    return;
  }

  const requiredFields = ['id', 'title', 'description', 'topics', 'examConfig', 'questions'];
  for (const f of requiredFields) {
    if (!(f in pack)) errors.push(`${rel}: missing required field "${f}"`);
  }

  const topicIds = new Set((pack.topics || []).map((t) => t.id));
  const qIds = new Set();
  let tfCount = 0;
  let mcqCount = 0;
  const perTopic = {};

  for (const q of pack.questions || []) {
    const loc = `${rel}#${q.id ?? '?'}`;
    if (!q.id || qIds.has(q.id)) {
      errors.push(`${loc}: missing or duplicate question id`);
    }
    qIds.add(q.id);

    if (!topicIds.has(q.topicId)) {
      errors.push(`${loc}: unknown topicId "${q.topicId}"`);
    }
    perTopic[q.topicId] = perTopic[q.topicId] || { tf: 0, mcq: 0 };

    if (q.type === 'tf') {
      tfCount++;
      perTopic[q.topicId].tf++;
      if (!Array.isArray(q.options) || q.options.length !== 2) {
        errors.push(`${loc}: TF question must have exactly 2 options`);
      }
    } else if (q.type === 'mcq') {
      mcqCount++;
      perTopic[q.topicId].mcq++;
      if (!Array.isArray(q.options) || q.options.length < 2) {
        errors.push(`${loc}: MCQ question must have at least 2 options`);
      }
    } else {
      errors.push(`${loc}: invalid type "${q.type}"`);
    }

    const optIds = new Set((q.options || []).map((o) => o.id));
    if (!optIds.has(q.correctOptionId)) {
      errors.push(`${loc}: correctOptionId "${q.correctOptionId}" not found in options`);
    }
    for (const o of q.options || []) {
      if (typeof o.label !== 'string' || o.label.trim().length > 2) {
        errors.push(`${loc}.opt(${o.id}): label "${o.label}" should be a short keycap (1-2 chars)`);
      }
      checkLatex(o.text, `${loc}.opt(${o.id})`, errors);
      const exp = q.optionExplanations?.[o.id];
      if (typeof exp !== 'string' || exp.trim().length < 5) {
        errors.push(`${loc}: missing or too short optionExplanations.${o.id}`);
      } else {
        checkLatex(exp, `${loc}.optExp(${o.id})`, errors);
      }
    }
    if (typeof q.explanation !== 'string' || q.explanation.trim().length < 10) {
      errors.push(`${loc}: missing or too short explanation`);
    }
    checkLatex(q.prompt, `${loc}.prompt`, errors);
    checkLatex(q.explanation, `${loc}.explanation`, errors);
    if (q.table) {
      for (const h of q.table.headers || []) checkLatex(h, `${loc}.table.header`, errors);
      for (const row of q.table.rows || []) {
        for (const cell of row) checkLatex(cell, `${loc}.table.cell`, errors);
      }
    }
  }

  for (const sec of pack.formulaSheet?.sections || []) {
    for (const f of sec.formulas || []) {
      if (f.latex) {
        try {
          katex.renderToString(f.latex, { displayMode: true, throwOnError: true, strict: false });
        } catch (err) {
          errors.push(`${rel}#formula(${sec.id}): KaTeX error in "${f.latex}": ${err.message}`);
        }
      }
      if (f.note) checkLatex(f.note, `${rel}#formula(${sec.id}).note`, errors);
    }
  }

  const compIds = new Set();
  for (const c of pack.competencies || []) {
    const loc = `${rel}#comp(${c.id ?? '?'})`;
    if (!c.id || compIds.has(c.id)) {
      errors.push(`${loc}: missing or duplicate competency id`);
    }
    compIds.add(c.id);
    if (!topicIds.has(c.topicId)) {
      errors.push(`${loc}: unknown topicId "${c.topicId}"`);
    }
    if (!c.title || !c.summary || !c.explanation) {
      errors.push(`${loc}: missing title, summary, or explanation`);
    }
    checkLatex(c.title, `${loc}.title`, errors);
    checkLatex(c.summary, `${loc}.summary`, errors);
    checkLatex(c.explanation, `${loc}.explanation`, errors);
    if (c.examTip) checkLatex(c.examTip, `${loc}.examTip`, errors);
    if (c.keyFormula) {
      try {
        katex.renderToString(c.keyFormula, { displayMode: true, throwOnError: true, strict: false });
      } catch (err) {
        errors.push(`${loc}.keyFormula: KaTeX error in "${c.keyFormula}": ${err.message}`);
      }
    }
    if (c.table) {
      for (const h of c.table.headers || []) checkLatex(h, `${loc}.table.header`, errors);
      for (const row of c.table.rows || []) {
        for (const cell of row) checkLatex(cell, `${loc}.table.cell`, errors);
      }
    }
  }

  summary.push({
    id: pack.id,
    rel,
    total: qIds.size,
    tfCount,
    mcqCount,
    compCount: compIds.size,
    perTopic,
    expiresAt: pack.expiresAt ?? null,
  });
}

const errors = [];
const summary = [];

if (fs.existsSync(QUIZZES_DIR)) {
  const entries = fs.readdirSync(QUIZZES_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const packPath = path.join(QUIZZES_DIR, entry.name, 'pack.json');
    if (fs.existsSync(packPath)) {
      validatePack(packPath, errors, summary);
    }
  }
}

// Scan permanent source files for PII leaks
const srcDir = path.join(ROOT, 'src');
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (/\.(ts|tsx|css|html|md|mjs)$/.test(e.name)) {
      scanTextForPii(fs.readFileSync(full, 'utf8'), path.relative(ROOT, full), errors);
    }
  }
}
walk(srcDir);
for (const topFile of ['index.html', 'PRODUCT.md', 'README.md']) {
  const full = path.join(ROOT, topFile);
  if (fs.existsSync(full)) scanTextForPii(fs.readFileSync(full, 'utf8'), topFile, errors);
}

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

if (summary.length === 0) {
  console.log('Quiz validation passed: 0 packs installed (clean empty hub mode).');
} else {
  console.log(`Quiz validation passed: ${summary.length} pack(s).`);
  for (const s of summary) {
    console.log(`  - ${s.id} (${s.total} questions: ${s.tfCount} V/F, ${s.mcqCount} MCQ, ${s.compCount} competencies, expiresAt=${s.expiresAt ?? 'none'})`);
    for (const [tid, counts] of Object.entries(s.perTopic)) {
      console.log(`      ${tid}: ${counts.tf} V/F, ${counts.mcq} MCQ`);
    }
  }
}
