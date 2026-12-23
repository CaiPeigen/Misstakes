const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const ISSUES_DIR = path.join(ROOT_DIR, 'issues');
const DOCS_DATA_DIR = path.join(ROOT_DIR, 'docs', 'data');

function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: normalized };
  }

  const yamlText = match[1];
  const body = match[2];
  const meta = {};
  let currentArrayKey = null;

  for (const line of yamlText.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (currentArrayKey && /^\s*-\s+/.test(line)) {
      const value = line.replace(/^\s*-\s+/, '').trim().replace(/^['"]|['"]$/g, '');
      if (value) meta[currentArrayKey].push(value);
      continue;
    }

    currentArrayKey = null;
    const kvMatch = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kvMatch) continue;

    const key = kvMatch[1].trim();
    const rawVal = kvMatch[2].trim();
    if (!rawVal) {
      meta[key] = [];
      currentArrayKey = key;
    } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
      meta[key] = rawVal
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
    } else {
      meta[key] = rawVal.replace(/^['"]|['"]$/g, '');
    }
  }

  return { meta, body };
}

function parseSections(body) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const sections = [];
  let current = null;

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      if (current) {
        current.content = current.lines.join('\n').trim();
        delete current.lines;
        sections.push(current);
      }
      current = { heading: h2[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }

  if (current) {
    current.content = current.lines.join('\n').trim();
    delete current.lines;
    sections.push(current);
  }

  return sections;
}

function stripMarkdown(md) {
  return (md || '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\n+/g, '；')
    .replace(/([：。；！？])\s*；+/g, '$1')
    .replace(/；+/g, '；')
    .trim();
}

function extractNumericId(id) {
  const m = String(id || '').match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

function loadIssues() {
  if (!fs.existsSync(ISSUES_DIR)) {
    return [];
  }

  const files = fs
    .readdirSync(ISSUES_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const issues = files.map((fileName) => {
    const fullPath = path.join(ISSUES_DIR, fileName);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const { meta, body } = parseFrontmatter(raw);
    const sections = parseSections(body);

    const findSection = (keywords) => {
      const sec = sections.find((s) =>
        keywords.some((kw) => s.heading.includes(kw))
      );
      return sec ? sec.content : '';
    };

    const phenomenon = findSection(['问题现象', '现象']);
    const cause = findSection(['原因', '排查']);
    const solution = findSection(['解决方案', '处理办法', '解决办法']);
    const tips = findSection(['排查要点', '复用提示', '注意事项']);

    const extraSections = sections.filter(
      (s) =>
        !['基本信息', '问题现象', '现象', '原因', '解决方案', '处理办法', '解决办法', '排查要点', '复用提示', '注意事项'].some(
          (kw) => s.heading.includes(kw)
        )
    );

    const tags = Array.isArray(meta.tags)
      ? meta.tags
      : meta.tags
        ? [String(meta.tags)]
        : [];

    const equipment = meta.equipment && meta.equipment !== '—' ? String(meta.equipment) : '';

    return {
      id: meta.id || path.basename(fileName, '.md'),
      title: meta.title || path.basename(fileName, '.md'),
      date: meta.date || '',
      equipment,
      category: meta.category || '未分类',
      tags,
      status: meta.status || '已解决',
      file: `issues/${fileName}`,
      phenomenon,
      cause,
      solution,
      tips,
      extraSections,
      phenomenonSummary: stripMarkdown(phenomenon),
      solutionSummary: stripMarkdown(solution),
      searchText: [
        meta.id,
        meta.title,
        meta.category,
        equipment,
        tags.join(' '),
        stripMarkdown(phenomenon),
        stripMarkdown(cause),
        stripMarkdown(solution),
        stripMarkdown(tips),
        extraSections.map((s) => `${s.heading} ${stripMarkdown(s.content)}`).join(' ')
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
    };
  });

  issues.sort((a, b) => extractNumericId(b.id) - extractNumericId(a.id));
  return issues;
}

function build() {
  const issues = loadIssues();
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const generatedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const payload = {
    generatedAt,
    total: issues.length,
    issues
  };

  fs.mkdirSync(DOCS_DATA_DIR, { recursive: true });

  const jsonPath = path.join(DOCS_DATA_DIR, 'issues.json');
  const jsPath = path.join(DOCS_DATA_DIR, 'issues.js');

  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    jsPath,
    `// Auto-generated by scripts/build-site.js — do not edit manually\nwindow.ISSUES_DATA = ${JSON.stringify(payload, null, 2)};\n`,
    'utf8'
  );

  console.log(`Built ${issues.length} issue(s) -> docs/data/issues.js & docs/data/issues.json`);
}

build();
