import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

const SUPPORTED_EXTENSIONS = new Set([".md", ".txt"]);

function listKnowledgeFiles(dir) {
  if (!existsSync(dir)) return [];

  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listKnowledgeFiles(path);
    if (!entry.isFile()) return [];
    return SUPPORTED_EXTENSIONS.has(extname(entry.name).toLowerCase()) ? [path] : [];
  });
}

export function loadKnowledge({ dir, maxChars }) {
  const root = resolve(process.cwd(), dir);
  const files = listKnowledgeFiles(root)
    .map((path) => ({
      path,
      name: relative(root, path),
      mtimeMs: statSync(path).mtimeMs,
      content: readFileSync(path, "utf8").trim()
    }))
    .filter((file) => file.content.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  let used = 0;
  const sections = [];
  const includedFiles = [];

  for (const file of files) {
    const header = `\n\n--- SOURCE: ${file.name} ---\n`;
    const remaining = maxChars - used - header.length;
    if (remaining <= 0) break;

    const content = file.content.slice(0, remaining);
    sections.push(`${header}${content}`);
    includedFiles.push(file.name);
    used += header.length + content.length;
  }

  return {
    text: sections.join("").trim(),
    files: includedFiles,
    totalFiles: files.length
  };
}
