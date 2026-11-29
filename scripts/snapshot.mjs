import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT_DIR = process.cwd();
const OUTPUT_FILE = 'CODEBASE_SNAPSHOT.md';
const OUTPUT_PATH = path.join(ROOT_DIR, OUTPUT_FILE);

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  '.next',
  '.git',
  '.firebase',
  '.vercel',
  'coverage',
]);

const EXCLUDED_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  OUTPUT_FILE,
]);

const BINARY_MEDIA_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.otf',
  '.mp4',
  '.webm',
  '.mp3',
  '.wav',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
]);

const SOURCE_DIRS = [
  'src',
  'server',
  'app',
  'pages',
  'components',
  'lib',
  'utils',
  'hooks',
  'api',
  'supabase',
];

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function isExcludedFile(relPath) {
  const posix = toPosix(relPath);
  const base = path.basename(posix);
  const lowerBase = base.toLowerCase();
  const ext = path.extname(lowerBase);

  if (EXCLUDED_FILES.has(base)) return true;
  if (lowerBase.startsWith('.env')) return true;
  if (lowerBase.endsWith('.json') && (lowerBase.includes('service-account') || lowerBase.includes('credentials'))) {
    return true;
  }
  if (BINARY_MEDIA_EXTS.has(ext)) return true;

  const segments = posix.split('/');
  for (const seg of segments.slice(0, -1)) {
    if (EXCLUDED_DIRS.has(seg)) return true;
  }
  return false;
}

function getFenceLang(filePath) {
  const base = path.basename(filePath).toLowerCase();
  if (base === 'dockerfile') return 'dockerfile';
  const ext = path.extname(base);
  switch (ext) {
    case '.ts':
    case '.mts':
    case '.cts':
      return 'typescript';
    case '.tsx':
      return 'tsx';
    case '.js':
    case '.mjs':
    case '.cjs':
      return 'javascript';
    case '.jsx':
      return 'jsx';
    case '.json':
      return 'json';
    case '.html':
      return 'html';
    case '.css':
      return 'css';
    case '.scss':
      return 'scss';
    case '.rules':
      return 'javascript';
    case '.yml':
    case '.yaml':
      return 'yaml';
    case '.prisma':
      return 'prisma';
    case '.sql':
      return 'sql';
    case '.md':
      return 'markdown';
    case '.sh':
      return 'bash';
    default:
      return '';
  }
}

function runGitCommand(cmd) {
  try {
    return execSync(cmd, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return null;
  }
}

function extractEnvVarNames(fileName) {
  const fullPath = path.join(ROOT_DIR, fileName);
  if (!fs.existsSync(fullPath)) return null;
  const content = fs.readFileSync(fullPath, 'utf8');
  const names = [];
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (match) {
      names.push(match[1]);
    }
  }
  return names;
}

function collectRootConfigAndSchemaFiles() {
  const rootEntries = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
  const rootFileNames = rootEntries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);

  const exactMatches = new Set([
    'package.json',
    'tsconfig.json',
    'firebase.json',
    'firestore.rules',
    'Dockerfile',
    'docker-compose.yml',
    'server.ts',
    'index.ts',
    'app.ts',
  ]);

  const collected = [];
  for (const name of rootFileNames) {
    if (
      exactMatches.has(name) ||
      /^tsconfig\..+\.json$/i.test(name) ||
      /^vite\.config\..+$/i.test(name) ||
      /^next\.config\..+$/i.test(name)
    ) {
      if (!isExcludedFile(name)) {
        collected.push(name);
      }
    }
  }

  const prismaSchema = path.join('prisma', 'schema.prisma');
  if (fs.existsSync(path.join(ROOT_DIR, prismaSchema)) && !isExcludedFile(prismaSchema)) {
    collected.push(toPosix(prismaSchema));
  }

  return collected.sort((a, b) => a.localeCompare(b));
}

function walkDir(relDir, results) {
  const absDir = path.join(ROOT_DIR, relDir);
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const relPath = toPosix(path.join(relDir, entry.name));
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) {
        walkDir(relPath, results);
      }
    } else if (entry.isFile()) {
      if (!isExcludedFile(relPath)) {
        results.push(relPath);
      }
    }
  }
}

function collectSourceFiles() {
  const results = [];
  for (const dir of SOURCE_DIRS) {
    const absDir = path.join(ROOT_DIR, dir);
    if (fs.existsSync(absDir) && fs.statSync(absDir).isDirectory()) {
      walkDir(dir, results);
    }
  }
  return results;
}

function buildDirectoryTree(filePaths) {
  const root = {};
  for (const filePath of filePaths) {
    const parts = filePath.split('/');
    let node = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1) {
        node[part] = null;
      } else {
        if (!node[part] || typeof node[part] !== 'object') {
          node[part] = {};
        }
        node = node[part];
      }
    }
  }

  const lines = [];
  function render(node, prefix) {
    const keys = Object.keys(node).sort((a, b) => {
      const aIsDir = node[a] !== null;
      const bIsDir = node[b] !== null;
      if (aIsDir !== bIsDir) return aIsDir ? -1 : 1;
      return a.localeCompare(b);
    });

    keys.forEach((key, idx) => {
      const isLast = idx === keys.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      const isDir = node[key] !== null;
      lines.push(`${prefix}${connector}${key}${isDir ? '/' : ''}`);
      if (isDir) {
        render(node[key], prefix + (isLast ? '    ' : '│   '));
      }
    });
  }

  render(root, '');
  return lines.join('\n');
}

function makeCodeBlock(content, lang) {
  let fence = '```';
  while (content.includes(fence)) {
    fence += '`';
  }
  const normalized = content.endsWith('\n') ? content.slice(0, -1) : content;
  return `${fence}${lang}\n${normalized}\n${fence}`;
}

function main() {
  const rootConfigs = collectRootConfigAndSchemaFiles();
  const sourceFiles = collectSourceFiles();

  // Deduplicate while preserving order (root configs first, then source files)
  const seen = new Set();
  const allFiles = [];
  for (const f of [...rootConfigs, ...sourceFiles]) {
    if (!seen.has(f)) {
      seen.add(f);
      allFiles.push(f);
    }
  }

  const branch = runGitCommand('git rev-parse --abbrev-ref HEAD') || 'Not a Git repository';
  const commits = runGitCommand('git log -n 5 --oneline') || 'No Git commit history available';

  const envFiles = ['.env', '.env.local'];
  const envLines = [];
  for (const envFile of envFiles) {
    const vars = extractEnvVarNames(envFile);
    if (vars !== null) {
      if (vars.length === 0) {
        envLines.push(`- \`${envFile}\`: *(no variables defined)*`);
      } else {
        envLines.push(`- \`${envFile}\`: ${vars.map((v) => `\`${v}\``).join(', ')}`);
      }
    }
  }
  if (envLines.length === 0) {
    envLines.push('- No `.env` or `.env.local` files found.');
  }

  const sections = [];
  sections.push('# Codebase Snapshot');
  sections.push(`Generated: ${new Date().toISOString()}`);
  sections.push('');
  sections.push('## Git & Environment Overview');
  sections.push('');
  sections.push(`- **Current Git Branch:** \`${branch}\``);
  sections.push('');
  sections.push('### Latest 5 Commits');
  sections.push('');
  sections.push(makeCodeBlock(commits, 'text'));
  sections.push('');
  sections.push('### Environment Variable Names (Values Omitted)');
  sections.push('');
  sections.push(envLines.join('\n'));
  sections.push('');
  sections.push('### Active Directory Tree');
  sections.push('');
  sections.push(makeCodeBlock(buildDirectoryTree(allFiles), 'text'));
  sections.push('');
  sections.push('---');
  sections.push('');

  for (const relPath of allFiles) {
    const absPath = path.join(ROOT_DIR, relPath);
    const content = fs.readFileSync(absPath, 'utf8');
    const lang = getFenceLang(relPath);
    sections.push(`## File: ${relPath}`);
    sections.push('');
    sections.push(makeCodeBlock(content, lang));
    sections.push('');
  }

  fs.writeFileSync(OUTPUT_PATH, sections.join('\n'), 'utf8');
  const stats = fs.statSync(OUTPUT_PATH);

  console.log(`Snapshot written to ${OUTPUT_FILE} (${stats.size} bytes)`);
  console.log(`Included ${allFiles.length} files:`);
  for (const file of allFiles) {
    console.log(`  - ${file}`);
  }
}

main();
