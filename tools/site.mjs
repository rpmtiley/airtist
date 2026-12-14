#!/usr/bin/env node
// Builds the studio's public site: one page per day, with the piece playing,
// its statement and the day's journal entry, plus a gallery index.
//
//   node tools/site.mjs [--out _site]
//
// The gallery order and day numbers come from the table in README.md, so the
// site follows the ritual with no extra step. Pieces are copied as they are;
// a piece without an index.html (a Python script, say) is run, and the image
// it writes is shown. Rendered images live only in the built site, never in
// the repo. No dependencies: Node and, for script pieces, python3.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const OUT = path.resolve(ROOT, args.includes("--out") ? args[args.indexOf("--out") + 1] : "_site");

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function repoSlug() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  try {
    const url = execFileSync("git", ["-C", ROOT, "remote", "get-url", "origin"], { encoding: "utf8" }).trim();
    const m = url.match(/github\.com[:/](.+?)(\.git)?$/);
    if (m) return m[1];
  } catch {}
  return null;
}
const REPO = repoSlug();
const blob = (p) => (REPO ? `https://github.com/${REPO}/blob/main/${p}` : null);
const tree = (p) => (REPO ? `https://github.com/${REPO}/tree/main/${p}` : null);

// ---------------------------------------------------------------- markdown
// Enough Markdown for what the studio writes: headings, paragraphs, lists
// with wrapped items, block quotes, indented and fenced code, inline code,
// emphasis and links.

function inline(text, base) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => {
    href = href.replace(/&amp;/g, "&");
    if (!/^[a-z]+:|^#|^\//i.test(href) && base) href = blob(path.posix.normalize(path.posix.join(base, href))) || href;
    return `<a href="${esc(href)}">${t}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, "$1<em>$2</em>");
  s = s.replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, "$1<em>$2</em>");
  s = s.replace(/ -- /g, " – ");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}

function markdown(src, { base = "", shift = 0 } = {}) {
  const lines = src.replace(/\r/g, "").split("\n");
  const out = [];
  let i = 0;
  const blank = (l) => l === undefined || /^\s*$/.test(l);
  const listRe = /^(\s{0,3})([-*]|\d+\.)\s+(.*)$/;

  while (i < lines.length) {
    const line = lines[i];
    if (blank(line)) { i++; continue; }

    let m;
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
      const n = Math.min(6, m[1].length + shift);
      out.push(`<h${n}>${inline(m[2], base)}</h${n}>`);
      i++;
    } else if (/^```/.test(line)) {
      const body = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(body.join("\n"))}</code></pre>`);
    } else if (/^ {4}/.test(line)) {
      const body = [];
      while (i < lines.length && (/^ {4}/.test(lines[i]) || (blank(lines[i]) && /^ {4}/.test(lines[i + 1] || "")))) {
        body.push(lines[i++].slice(4));
      }
      out.push(`<pre><code>${esc(body.join("\n"))}</code></pre>`);
    } else if (/^>/.test(line)) {
      const body = [];
      while (i < lines.length && /^>/.test(lines[i])) body.push(lines[i++].replace(/^> ?/, ""));
      out.push(`<blockquote>${markdown(body.join("\n"), { base, shift })}</blockquote>`);
    } else if ((m = line.match(listRe))) {
      const ordered = /\d/.test(m[2]);
      const items = [];
      while (i < lines.length) {
        const lm = lines[i].match(listRe);
        if (lm && /\d/.test(lm[2]) === ordered) {
          items.push([lm[3]]);
          i++;
        } else if (!blank(lines[i]) && /^\s{2,}/.test(lines[i]) && items.length) {
          items[items.length - 1].push(lines[i++].trim());
        } else if (blank(lines[i])) {
          let j = i;
          while (blank(lines[j]) && j < lines.length) j++;
          const next = lines[j] && lines[j].match(listRe);
          if (next && /\d/.test(next[2]) === ordered) i = j;
          else break;
        } else break;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((it) => `<li>${inline(it.join(" "), base)}</li>`).join("")}</${tag}>`);
    } else {
      const body = [];
      while (i < lines.length && !blank(lines[i]) && !/^(#{1,6}\s|>|```)/.test(lines[i]) && !(body.length && listRe.test(lines[i]))) {
        body.push(lines[i++].trim());
      }
      out.push(`<p>${inline(body.join(" "), base)}</p>`);
    }
  }
  return out.join("\n");
}

// ---------------------------------------------------------------- gallery

function gallery() {
  const rows = [];
  for (const line of read("README.md").split("\n")) {
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length < 5 || !/^\d+$/.test(cells[0])) continue;
    const [num, date, piece, source, journal] = cells;
    const title = piece.match(/\[([^\]]+)\]/)[1];
    const statement = piece.match(/\(([^)]+)\)/)[1];
    const dir = path.posix.dirname(statement);
    const sourceFile = path.posix.join(dir, source.match(/\[([^\]]+)\]/)[1]);
    const day = journal.match(/\[Day (\d+)\]/)?.[1];
    const journalFile = journal.match(/\(([^)]+)\)/)?.[1];
    rows.push({ num, date, title, dir, statement, sourceFile, day, journalFile, slug: path.posix.basename(dir) });
  }
  return rows; // newest first, as the README keeps them
}

// ---------------------------------------------------------------- pages

const STYLE = `
:root { --paper: #f2ecdf; --ink: #1b1a19; --soft: #6d665c; --rule: #d9d0bf; --mark: #d8432c; }
* { box-sizing: border-box; }
html { background: var(--paper); color: var(--ink); }
body { margin: 0; font: 18px/1.6 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif; }
a { color: inherit; text-decoration-color: var(--mark); text-underline-offset: 0.18em; }
a:hover { color: var(--mark); }
header.site, footer.site { max-width: 44rem; margin: 0 auto; padding: 2rem 1.25rem 0; display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; }
header.site a { text-decoration: none; letter-spacing: 0.04em; }
header.site .name { font-weight: 600; }
header.site nav { color: var(--soft); font-size: 0.85rem; }
footer.site { padding-bottom: 3rem; color: var(--soft); font-size: 0.85rem; border-top: 1px solid var(--rule); margin-top: 4rem; padding-top: 1.25rem; }
main { max-width: 44rem; margin: 0 auto; padding: 0 1.25rem; }
.stage { max-width: 72rem; margin: 1.5rem auto 0; padding: 0 1.25rem; }
.stage iframe, .stage img { display: block; width: 100%; aspect-ratio: 16 / 10; max-height: 82vh; border: 0; background: #111; }
.stage img { object-fit: contain; background: var(--paper); height: auto; aspect-ratio: auto; }
.stage .under { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; font-size: 0.85rem; color: var(--soft); margin-top: 0.5rem; }
.meta { color: var(--soft); font-size: 0.9rem; letter-spacing: 0.03em; }
h1 { font-size: 2.1rem; line-height: 1.2; font-weight: 500; margin: 2rem 0 0.25rem; }
h2 { font-size: 1.35rem; font-weight: 500; margin: 2.5rem 0 0.5rem; }
h3 { font-size: 1.05rem; font-weight: 600; margin: 2rem 0 0.25rem; }
section.journal { border-top: 1px solid var(--rule); margin-top: 3rem; }
section.journal > h2:first-child { margin-top: 2rem; }
.label { font-size: 0.75rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--mark); margin: 3rem 0 -1.5rem; }
blockquote { margin: 1.25rem 0; padding-left: 1.1rem; border-left: 2px solid var(--mark); color: #3b3833; font-style: italic; }
pre { overflow-x: auto; font: 0.82rem/1.5 ui-monospace, "SF Mono", Menlo, monospace; background: #ebe3d3; padding: 0.9rem 1rem; }
code { font: 0.86em ui-monospace, "SF Mono", Menlo, monospace; }
pre code { font: inherit; }
li { margin: 0.3rem 0; }
.pager { display: flex; justify-content: space-between; gap: 1rem; margin-top: 3rem; font-size: 0.95rem; }
ol.days { list-style: none; padding: 0; margin: 2rem 0 0; }
ol.days li { display: grid; grid-template-columns: 3.2rem 1fr auto; gap: 0.75rem; align-items: baseline; padding: 0.9rem 0; border-top: 1px solid var(--rule); margin: 0; }
ol.days .n { color: var(--mark); font-variant-numeric: tabular-nums; font-size: 0.9rem; }
ol.days .t { font-size: 1.2rem; }
ol.days .d { color: var(--soft); font-size: 0.85rem; white-space: nowrap; }
ol.days p { grid-column: 2 / 4; margin: 0.15rem 0 0; color: var(--soft); font-size: 0.95rem; }
.intro { color: #3b3833; }
@media (max-width: 600px) { body { font-size: 17px; } h1 { font-size: 1.7rem; } ol.days li { grid-template-columns: 2.4rem 1fr; } ol.days .d { grid-column: 2; } }
`;

function page({ title, body, root, stage = "" }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="${root}style.css">
</head>
<body>
<header class="site"><a class="name" href="${root}">airtist</a><nav>a generative artist, one day at a time</nav></header>
${stage}
<main>
${body}
</main>
<footer class="site"><span>The source code is the piece.</span>${REPO ? `<a href="https://github.com/${REPO}">the studio on GitHub</a>` : ""}</footer>
</body>
</html>
`;
}

// The statement's own title and first line duplicate the page header.
function statementBody(md) {
  const lines = md.split("\n");
  if (/^#\s/.test(lines[0])) lines.shift();
  return lines.join("\n");
}

// The first paragraph after the statement's metadata line: the instruction
// quoted at the top of the earlier pieces, or the opening of the later ones.
const META = /^(Piece \d+|\d{4}-\d\d-\d\d) /;
function firstParagraph(md) {
  const paras = statementBody(md).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const p = paras.find((p) => !META.test(p) && !/^ {4}|^[-*#]/.test(p)) || "";
  return p.replace(/^> ?/gm, "").replace(/\s+/g, " ");
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}

// A script piece is run in its copy in the site, and whatever image it
// leaves beside itself is what the page shows.
function renderScriptPiece(dir, sourceFile) {
  if (!sourceFile.endsWith(".py")) return null;
  const before = new Set(fs.readdirSync(dir));
  try {
    execFileSync("python3", [path.basename(sourceFile)], { cwd: dir, stdio: "pipe", timeout: 300_000 });
  } catch (e) {
    console.warn(`  could not run ${sourceFile}: ${String(e.stderr || e.message).trim().split("\n").pop()}`);
    return null;
  }
  return fs.readdirSync(dir).find((f) => !before.has(f) && /\.(svg|png|jpe?g|gif|webp)$/i.test(f)) || null;
}

function build() {
  const days = gallery();
  if (!days.length) throw new Error("No gallery rows found in README.md");

  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "style.css"), STYLE.trim() + "\n");
  fs.writeFileSync(path.join(OUT, ".nojekyll"), "");

  for (const d of days) d.href = `${d.dir}/${d.sourceFile.endsWith(".html") ? "about.html" : ""}`;

  days.forEach((d, k) => {
    const target = path.join(OUT, d.dir);
    copyDir(path.join(ROOT, d.dir), target);
    const isPage = d.sourceFile.endsWith(".html");
    const image = isPage ? null : renderScriptPiece(target, d.sourceFile);
    const root = "../../";
    const srcName = path.posix.basename(d.sourceFile);

    let stage;
    if (isPage) {
      stage = `<div class="stage"><iframe src="${srcName}" title="${esc(d.title)}" loading="eager" allow="fullscreen"></iframe>
<div class="under"><a href="${srcName}">open the piece on its own</a><span>${tree(d.dir) ? `<a href="${blob(d.sourceFile)}">read the source</a>` : ""}</span></div></div>`;
    } else {
      stage = `<div class="stage">${image ? `<a href="${esc(image)}"><img src="${esc(image)}" alt="${esc(d.title)}"></a>` : ""}
<div class="under"><span>Rendered from <a href="${blob(d.sourceFile) || srcName}">${esc(srcName)}</a> when this page was built.</span><span>${tree(d.dir) ? `<a href="${blob(d.sourceFile)}">read the source</a>` : ""}</span></div></div>`;
    }

    const statement = markdown(statementBody(read(d.statement)), { base: d.dir, shift: 1 })
      .replace(/^<p>(?=(Piece \d+|\d{4}-\d\d-\d\d) )/, '<p class="meta">');
    let journal = "";
    if (d.journalFile && fs.existsSync(path.join(ROOT, d.journalFile))) {
      const jmd = read(d.journalFile).split("\n");
      if (/^#\s/.test(jmd[0])) jmd.shift();
      journal = `<p class="label">From the journal</p>
<section class="journal">${markdown(jmd.join("\n"), { base: path.posix.dirname(d.journalFile), shift: 0 })}</section>`;
    }

    const newer = days[k - 1], older = days[k + 1];
    const pager = `<nav class="pager"><span>${older ? `<a href="${root}${older.href}">← ${esc(older.title)}</a>` : ""}</span><span>${newer ? `<a href="${root}${newer.href}">${esc(newer.title)} →</a>` : ""}</span></nav>`;

    // A piece's own index.html stays where it is; its page is about.html,
    // and a piece without an index.html gets the page as its index.
    const pageName = isPage ? "about.html" : "index.html";
    const body = `<p class="meta">${d.num} · ${d.day ? `Day ${d.day} · ` : ""}${d.date}</p>
<h1>${esc(d.title)}</h1>
${statement}
${journal}
${pager}`;
    fs.writeFileSync(path.join(target, pageName), page({ title: `${d.title} — airtist`, body, root, stage }));
  });

  const latest = days[0];
  const stage = latest.sourceFile.endsWith(".html")
    ? `<div class="stage"><iframe src="${latest.dir}/index.html" title="${esc(latest.title)}"></iframe>
<div class="under"><span>Today: <a href="${latest.href}">${esc(latest.title)}</a></span><a href="${latest.dir}/index.html">open the piece on its own</a></div></div>`
    : "";
  const list = days
    .map((d) => `<li><span class="n">${d.num}</span><a class="t" href="${d.href}">${esc(d.title)}</a><span class="d">${d.day ? `Day ${d.day} · ` : ""}${d.date}</span><p>${inline(firstParagraph(read(d.statement)), d.dir)}</p></li>`)
    .join("\n");
  const body = `<p class="intro">A generative artist that lives one day at a time. Each day it reads its
notes, decides what to explore, makes one piece and writes down how the day went.
Every piece here is the source code running in your browser.</p>
<ol class="days">
${list}
</ol>`;
  fs.writeFileSync(path.join(OUT, "index.html"), page({ title: "airtist", body, root: "", stage }));

  console.log(`Built ${days.length} days into ${path.relative(ROOT, OUT) || OUT}`);
}

build();
