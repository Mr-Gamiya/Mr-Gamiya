/**
 * Luxury Stealth Black — Live GitHub Profile Card Generator
 *
 * Aggregates stats, contributions, and coding languages across ALL owned
 * repositories (public + private when PROFILE_TOKEN is provided), while
 * strictly hiding private repository names, descriptions, and URLs.
 */

import fs from "node:fs";
import path from "node:path";

const OWNER = "Mr-Gamiya";
const OUT = path.join("assets", "generated");
const README_PATH = "README.md";

// Luxury Stealth Black Palette (Obsidian · Champagne Gold · Ice-Blue)
const BG_START = "#050507";
const BG_END = "#0b0d14";
const PANEL = "#0c0e16";
const PANEL_BORDER = "#1e2332";
const FRAME_BORDER = "#202636";
const GOLD = "#f5d08a";
const GOLD_DEEP = "#d4a24c";
const ICE = "#7dd3fc";
const ICE_DEEP = "#38bdf8";
const EMERALD = "#34d399";
const TEXT = "#f8fafc";
const MUTED = "#94a3b8";
const SUBTLE = "#5e687c";

const LANG_COLORS = {
  PowerShell: "#38bdf8",
  Rust: "#f59e0b",
  JavaScript: "#facc15",
  TypeScript: "#60a5fa",
  CSS: "#a78bfa",
  SCSS: "#ec4899",
  HTML: "#fb7185",
  Python: "#34d399",
  "C++": "#f472b6",
  "C#": "#c084fc",
  C: "#94a3b8",
  Java: "#fb923c",
  Kotlin: "#a855f7",
  Go: "#22d3ee",
  PHP: "#818cf8",
  Ruby: "#f43f5e",
  Swift: "#f97316",
  Dart: "#38bdf8",
  Vue: "#4ade80",
  Svelte: "#ff6b35",
  Shell: "#4ade80",
  Batchfile: "#64748b",
  Lua: "#60a5fa",
  Dockerfile: "#38bdf8",
  SQL: "#f5d08a",
};

const SKILLICON_MAP = {
  JavaScript: "js",
  TypeScript: "ts",
  HTML: "html",
  CSS: "css",
  SCSS: "sass",
  PowerShell: "powershell",
  Rust: "rust",
  "C++": "cpp",
  "C#": "cs",
  C: "c",
  Python: "py",
  "Jupyter Notebook": "py",
  Java: "java",
  Kotlin: "kotlin",
  Go: "go",
  PHP: "php",
  Ruby: "ruby",
  Swift: "swift",
  Dart: "dart",
  Vue: "vue",
  Svelte: "svelte",
  Shell: "bash",
  Lua: "lua",
  Dockerfile: "docker",
};

const CURATED_PROJECTS = {
  school: {
    title: "LUMIRA ’26",
    summary:
      "Event ticketing, QR generator & scanner, PDF/email delivery, and Firebase admin dashboard.",
    tag: "JavaScript · Firebase",
  },
  "MC-Cheat-detector": {
    title: "Minecraft Cheat Scanner",
    summary:
      "Portable, read-only local scanner for Minecraft Java profiles, mods, and runtime checks.",
    tag: "PowerShell · Rust",
  },
  "Aurora-MD-V1": {
    title: "Aurora-MD-V1",
    summary:
      "Aurora MD WhatsApp bot — lightweight messaging automation and modular command assistant.",
    tag: "WhatsApp Bot",
  },
};

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function api(endpoint, token, body = null) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Mr-Gamiya-stealth-profile",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers["Content-Type"] = "application/json";

  const res = await fetch(`https://api.github.com${endpoint}`, {
    method: body !== null ? "POST" : "GET",
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = new Error(`GitHub API ${endpoint} failed with ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

function shell(width, height, title, content, uid) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<defs>
  <linearGradient id="bg-${uid}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="${BG_START}"/>
    <stop offset="100%" stop-color="${BG_END}"/>
  </linearGradient>
  <linearGradient id="edge-${uid}" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${GOLD_DEEP}" stop-opacity="0.25"/>
    <stop offset="30%" stop-color="${GOLD}"/>
    <stop offset="70%" stop-color="${ICE}"/>
    <stop offset="100%" stop-color="${ICE}" stop-opacity="0.25"/>
  </linearGradient>
</defs>
<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="18" fill="url(#bg-${uid})" stroke="${FRAME_BORDER}" stroke-width="1.5"/>
<path d="M26 2H${width - 26}" stroke="url(#edge-${uid})" stroke-width="2.5" stroke-linecap="round"/>
${content}
</svg>`;
}

function label(
  x,
  y,
  content,
  {
    size = 13,
    color = MUTED,
    weight = 500,
    anchor = "start",
    mono = false,
    spacing = null,
  } = {},
) {
  const font = mono
    ? "Consolas,ui-monospace,monospace"
    : "Segoe UI,-apple-system,Arial,sans-serif";
  let extra = anchor !== "start" ? ` text-anchor="${anchor}"` : "";
  if (spacing !== null) extra += ` letter-spacing="${spacing}"`;
  return `<text x="${x}" y="${y}" fill="${color}" font-family="${font}" font-size="${size}" font-weight="${weight}"${extra}>${esc(content)}</text>`;
}

function save(name, svg) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), svg + "\n", "utf8");
}

function wrapText(text, maxChars, maxLines) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines.slice(0, maxLines);
}

async function fetchOwnedRepos(token) {
  // When PROFILE_TOKEN (user PAT with repo scope) is available, /user/repos returns
  // BOTH public and private owned repositories for aggregate stats & language bytes.
  if (token) {
    try {
      const collected = [];
      for (let page = 1; page <= 5; page += 1) {
        const batch = await api(
          `/user/repos?per_page=100&page=${page}&affiliation=owner&visibility=all`,
          token,
        );
        if (!Array.isArray(batch) || batch.length === 0) break;
        collected.push(
          ...batch.filter(
            (r) => r.owner?.login?.toLowerCase() === OWNER.toLowerCase(),
          ),
        );
        if (batch.length < 100) break;
      }
      if (collected.length > 0) {
        return { repos: collected, hasPrivateAccess: true };
      }
    } catch {
      // Default GITHUB_TOKEN cannot call /user/repos — fall back cleanly to public API.
    }
  }

  const publicRepos = await api(
    `/users/${encodeURIComponent(OWNER)}/repos?per_page=100&type=owner`,
    token,
  );
  return { repos: publicRepos, hasPrivateAccess: false };
}

async function calendarGraphQL(token) {
  const query = `query($login:String!) { user(login:$login) { contributionsCollection {
    contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
  } } }`;
  const result = await api("/graphql", token, {
    query,
    variables: { login: OWNER },
  });
  if (result.errors) {
    throw new Error("GitHub GraphQL rejected the contribution request");
  }
  return result.data.user.contributionsCollection.contributionCalendar;
}

async function calendarPublicFallback() {
  const res = await fetch(
    `https://github.com/users/${encodeURIComponent(OWNER)}/contributions`,
    { headers: { "User-Agent": "Mr-Gamiya-stealth-profile" } },
  );
  const page = await res.text();

  const totalMatch = page.match(/([\d,]+)\s+contributions?\s+in the last year/i);
  let total = totalMatch ? Number(totalMatch[1].replaceAll(",", "")) : 0;

  const tooltips = new Map();
  for (const m of page.matchAll(
    /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g,
  )) {
    tooltips.set(m[1], m[2].trim());
  }

  const dayMap = new Map();
  for (const m of page.matchAll(
    /<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g,
  )) {
    const tag = m[0];
    const dateStr = m[1];
    const idMatch = tag.match(/id="([^"]+)"/);
    const levelMatch = tag.match(/data-level="(\d)"/);
    const tip = idMatch ? tooltips.get(idMatch[1]) || "" : "";
    const cntMatch = tip.match(/(\d+)\s+contribution/);
    const level = levelMatch ? Number(levelMatch[1]) : 0;
    const count = cntMatch ? Number(cntMatch[1]) : level > 0 ? level : 0;
    dayMap.set(dateStr, count);
  }

  const sortedDates = [...dayMap.keys()].sort();
  const weeks = [];
  let currentWeek = [];
  for (const ds of sortedDates) {
    const d = new Date(`${ds}T00:00:00Z`);
    if (d.getUTCDay() === 0 && currentWeek.length > 0) {
      weeks.push({ contributionDays: currentWeek });
      currentWeek = [];
    }
    currentWeek.push({ date: ds, contributionCount: dayMap.get(ds) });
  }
  if (currentWeek.length > 0) {
    weeks.push({ contributionDays: currentWeek });
  }
  if (total === 0) {
    total = [...dayMap.values()].reduce((a, b) => a + b, 0);
  }
  return { totalContributions: total, weeks };
}

function computeActivityMetrics(cal) {
  const days = cal.weeks.flatMap((w) => w.contributionDays);
  const counts = new Map(days.map((d) => [d.date, d.contributionCount]));
  const sortedDates = [...counts.keys()].sort();

  let activeDays = 0;
  let longest = 0;
  let run = 0;
  for (const ds of sortedDates) {
    const c = counts.get(ds) || 0;
    if (c > 0) {
      activeDays += 1;
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }

  const now = new Date();
  const cursor = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const iso = (d) => d.toISOString().slice(0, 10);
  if ((counts.get(iso(cursor)) || 0) === 0) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  let current = 0;
  while ((counts.get(iso(cursor)) || 0) > 0) {
    current += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return {
    total: cal.totalContributions,
    activeDays,
    currentStreak: current,
    longestStreak: longest,
  };
}

function formatMonthYear(isoTs) {
  if (!isoTs) return "Active";
  const d = new Date(isoTs);
  if (Number.isNaN(d.getTime())) return "Active";
  return d.toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function iconSvg(kind, x, y, color) {
  const icons = {
    repo: `<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v10a.5.5 0 0 1-.8.4L9 11.2 3.8 14.9A.5.5 0 0 1 3 14.5v-10Z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`,
    star: `<path d="M9 2.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L9 13l-4.2 2.2.8-4.7-3.4-3.3 4.7-.7L9 2.2Z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`,
    pulse: `<path d="M2 9.5h3.2l2-5 3.2 9 2-4H16" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    flame: `<path d="M9.6 2.2c.4 2.4-1.4 3.7-2.2 5-.7 1.1-.9 2-.9 2.9 0 2 1.5 3.6 3.5 3.6s3.5-1.6 3.5-3.8c0-2.7-1.7-5.5-3.9-7.7Z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`,
    code: `<path d="M6.2 5.2L2.5 9l3.7 3.8M11.8 5.2L15.5 9l-3.7 3.8M10.2 3.8L7.8 14.2" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    shield: `<path d="M9 2.2l5.8 2.3v4.4c0 3.5-2.4 6.2-5.8 7.3-3.4-1.1-5.8-3.8-5.8-7.3V4.5L9 2.2Z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.6 9.1l1.7 1.7 3.3-3.4" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    trophy: `<path d="M5.5 3h7v4.2a3.5 3.5 0 0 1-7 0V3Z" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M5.5 4.5H3.3v1.8A2.2 2.2 0 0 0 5.5 8.5M12.5 4.5h2.2v1.8a2.2 2.2 0 0 1-2.2 2.2M9 10.7v3M6.2 14.5h5.6" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`,
    lock: `<rect x="4" y="8" width="10" height="7.5" rx="2" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M6.2 8V6a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="${color}" stroke-width="1.5"/>`,
  };
  return `<g transform="translate(${x},${y})">${icons[kind]}</g>`;
}

function renderStats(user, summary, totals, metrics) {
  const today = new Date().toISOString().slice(0, 10);
  const topLang = Object.entries(totals).sort((a, b) => b[1] - a[1])[0]?.[0] || "Code";
  const langCount = Object.keys(totals).length;

  const repoSub = summary.privateTotal > 0
    ? `${summary.publicTotal} pub · ${summary.privateTotal} priv`
    : `${summary.ownTotal} original`;

  const scopeBadge = summary.hasPrivateAccess ? "PUBLIC + STEALTH" : `SYNCED ${today}`;

  const items = [
    ["REPOSITORIES", String(summary.allTotal), repoSub, "repo", GOLD],
    ["CONTRIBUTIONS", String(metrics.total), `${metrics.activeDays} active days`, "pulse", ICE],
    ["LANGUAGES", String(langCount), `top: ${topLang}`, "code", GOLD],
    ["STARS & REACH", String(summary.stars), `${user.followers} followers`, "star", ICE],
    ["LONGEST STREAK", `${metrics.longestStreak}d`, `current: ${metrics.currentStreak}d`, "flame", GOLD],
  ];

  const blocks = [
    label(28, 38, "TELEMETRY // GITHUB METRICS", { size: 13.5, color: GOLD, weight: 700, spacing: 2.0 }),
    `<rect x="698" y="21" width="160" height="24" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
    `<circle cx="714" cy="33" r="3.8" fill="${EMERALD}"><animate attributeName="opacity" values="0.35;1;0.35" dur="2.2s" repeatCount="indefinite"/></circle>`,
    label(726, 37, scopeBadge, { size: 10.2, color: MUTED, weight: 700, mono: true }),
  ];

  items.forEach(([title, val, sub, icon, accent], i) => {
    const x = 28 + i * 169;
    blocks.push(
      `<rect x="${x}" y="58" width="154" height="118" rx="14" fill="${PANEL}" stroke="${PANEL_BORDER}" stroke-width="1.2"/>`,
      `<rect x="${x + 14}" y="58" width="46" height="2.5" rx="1.2" fill="${accent}"/>`,
      iconSvg(icon, x + 122, 72, accent),
      label(x + 16, 112, val, { size: 30, color: TEXT, weight: 800 }),
      label(x + 16, 138, title, { size: 10, color: accent, weight: 700, spacing: 1.0 }),
      label(x + 16, 158, sub, { size: 10.8, color: SUBTLE, weight: 600, mono: true }),
    );
  });

  return shell(886, 200, "Live GitHub telemetry for Mr-Gamiya", blocks.join("\n"), "stats");
}

function renderStatsMobile(user, summary, totals, metrics) {
  const items = [
    ["REPOSITORIES", String(summary.allTotal), GOLD],
    ["CONTRIBUTIONS", String(metrics.total), ICE],
    ["LANGUAGES", String(Object.keys(totals).length), GOLD],
    ["STARS EARNED", String(summary.stars), ICE],
    ["LONGEST STREAK", `${metrics.longestStreak}d`, GOLD],
  ];
  const blocks = [
    label(20, 36, "TELEMETRY // METRICS", { size: 13, color: GOLD, weight: 700, spacing: 1.5 }),
  ];
  items.forEach(([name, val, accent], i) => {
    const y = 52 + i * 50;
    blocks.push(
      `<rect x="20" y="${y}" width="360" height="42" rx="10" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
      `<rect x="20" y="${y + 10}" width="3.5" height="22" rx="1.8" fill="${accent}"/>`,
      label(36, y + 26, name, { size: 11.5, color: MUTED, weight: 700, spacing: 0.8 }),
      label(364, y + 27, val, { size: 20, color: TEXT, weight: 800, anchor: "end" }),
    );
  });
  return shell(400, 320, "Live GitHub telemetry (mobile)", blocks.join("\n"), "statsm");
}

function renderLanguages(totals, hasPrivateAccess) {
  const ranking = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const denominator = ranking.reduce((sum, [, v]) => sum + v, 0) || 1;
  const fallback = [GOLD, ICE, "#a78bfa", EMERALD, "#f472b6", "#fb923c", "#60a5fa", "#cbd5e1"];
  const totalCount = Object.keys(totals).length;
  const scopeLabel = hasPrivateAccess ? `${totalCount} LANGS · ALL REPOS` : `${totalCount} LANGS · PUBLIC`;

  const blocks = [
    label(28, 38, "CODE DNA // LANGUAGE SPECTRUM", { size: 13.5, color: GOLD, weight: 700, spacing: 2.0 }),
    `<rect x="698" y="21" width="160" height="24" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
    label(778, 37, scopeLabel, { size: 10, color: ICE, weight: 700, anchor: "middle", mono: true }),
    `<clipPath id="lang-bar-clip"><rect x="28" y="58" width="830" height="11" rx="5.5"/></clipPath>`,
    `<rect x="28" y="58" width="830" height="11" rx="5.5" fill="#141824"/>`,
  ];

  let cursorX = 28;
  const segs = [];
  ranking.forEach(([name, amount], idx) => {
    const color = LANG_COLORS[name] || fallback[idx % fallback.length];
    const segW = Math.max(4, (amount / denominator) * 830);
    segs.push(`<rect x="${cursorX.toFixed(1)}" y="58" width="${segW.toFixed(1)}" height="11" fill="${color}"/>`);
    cursorX += segW;
  });
  blocks.push(`<g clip-path="url(#lang-bar-clip)">${segs.join("")}</g>`);

  ranking.forEach(([name, amount], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 28 + col * 425;
    const y = 88 + row * 40;
    const pct = (amount / denominator) * 100;
    const pctStr = pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
    const color = LANG_COLORS[name] || fallback[idx % fallback.length];
    const fillW = Math.max(4, Math.round((amount / denominator) * 204));
    blocks.push(
      `<rect x="${x}" y="${y}" width="405" height="32" rx="9" fill="${PANEL}" stroke="#1a1f2d"/>`,
      `<circle cx="${x + 18}" cy="${y + 16}" r="4.5" fill="${color}"/>`,
      label(x + 32, y + 20, name, { size: 12.8, color: TEXT, weight: 600 }),
      `<rect x="${x + 144}" y="${y + 12.5}" width="204" height="7" rx="3.5" fill="#141824"/>`,
      `<rect x="${x + 144}" y="${y + 12.5}" width="${fillW}" height="7" rx="3.5" fill="${color}"/>`,
      label(x + 392, y + 20, pctStr, { size: 11.8, color: MUTED, weight: 600, anchor: "end", mono: true }),
    );
  });

  const rows = Math.max(1, Math.ceil(ranking.length / 2));
  const height = 104 + rows * 40;
  return shell(886, height, "Coding languages across repositories", blocks.join("\n"), "lang");
}

function renderTechStack(totals, hasPrivateAccess) {
  const detectedLangs = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  const coreTools = ["Firebase", "Git", "GitHub", "Actions"];
  const chips = [
    ...detectedLangs.map((name) => ({
      name,
      color: LANG_COLORS[name] || ICE,
      kind: "LANG",
    })),
    ...coreTools.map((name) => ({
      name,
      color: GOLD,
      kind: "CORE",
    })),
  ];

  const blocks = [
    label(28, 38, "ARSENAL // AUTO-DETECTED TECH STACK", { size: 13.5, color: GOLD, weight: 700, spacing: 2.0 }),
    label(858, 37, hasPrivateAccess ? "PUBLIC + PRIVATE CODE" : "AUTO-SYNCED FROM REPOS", {
      size: 10.2,
      color: SUBTLE,
      weight: 700,
      anchor: "end",
      mono: true,
    }),
  ];

  let x = 28;
  let y = 58;
  const maxX = 858;
  const chipH = 34;

  chips.forEach((chip) => {
    const chipW = Math.max(88, Math.round(chip.name.length * 8.4 + 44));
    if (x + chipW > maxX) {
      x = 28;
      y += chipH + 12;
    }
    blocks.push(
      `<rect x="${x}" y="${y}" width="${chipW}" height="${chipH}" rx="10" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
      `<circle cx="${x + 17}" cy="${y + 17}" r="4" fill="${chip.color}"/>`,
      label(x + 30, y + 21.5, chip.name, { size: 12.5, color: TEXT, weight: 600 }),
    );
    x += chipW + 10;
  });

  const height = y + chipH + 26;
  return shell(886, height, "Auto-detected coding languages and tech stack for Mr-Gamiya", blocks.join("\n"), "tech");
}

function renderActivity(cal, metrics, hasPrivateAccess) {
  const weeks = cal.weeks.slice(-53);
  const maximum = Math.max(
    0,
    ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)),
  );
  // Stealth Black -> Deep Ice -> Ice-Blue -> Champagne Gold -> Liquid Gold
  const colors = ["#11141e", "#18304d", "#38bdf8", "#d4a24c", "#f5d08a"];

  const blocks = [
    label(28, 38, "PULSE // 365-DAY CONTRIBUTION MATRIX", { size: 13.5, color: GOLD, weight: 700, spacing: 2.0 }),
    label(718, 37, "Less", { size: 10.5, color: SUBTLE, weight: 600 }),
  ];
  colors.forEach((col, idx) => {
    blocks.push(`<rect x="${748 + idx * 15}" y="27" width="11" height="11" rx="2.5" fill="${col}"/>`);
  });
  blocks.push(label(828, 37, "More", { size: 10.5, color: SUBTLE, weight: 600 }));

  let lastMonth = "";
  weeks.forEach((week, wi) => {
    if (!week.contributionDays.length) return;
    const d = new Date(`${week.contributionDays[0].date}T00:00:00Z`);
    const mLabel = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    if (mLabel !== lastMonth && (wi === 0 || d.getUTCDate() <= 7)) {
      blocks.push(label(64 + wi * 15, 62, mLabel, { size: 10.5, color: SUBTLE, weight: 600, mono: true }));
      lastMonth = mLabel;
    }
  });

  for (const [rowIdx, dayName] of [[1, "Mon"], [3, "Wed"], [5, "Fri"]]) {
    blocks.push(label(28, 82 + rowIdx * 15, dayName, { size: 10.5, color: SUBTLE, weight: 600, mono: true }));
  }

  weeks.forEach((week, wi) => {
    week.contributionDays.forEach((day, di) => {
      const count = day.contributionCount;
      const level = count === 0 ? 0 : Math.min(4, 1 + Math.floor((count / Math.max(1, maximum)) * 3));
      const x = 64 + wi * 15;
      const y = 71 + di * 15;
      blocks.push(`<rect x="${x}" y="${y}" width="11.5" height="11.5" rx="2.8" fill="${colors[level]}"/>`);
    });
  });

  blocks.push(
    `<rect x="64" y="68" width="14" height="108" rx="7" fill="${GOLD}" opacity="0.10"><animate attributeName="x" values="64;844;64" dur="15s" repeatCount="indefinite"/></rect>`,
    `<path d="M28 194H858" stroke="#181c28" stroke-width="1"/>`,
    label(
      28,
      218,
      `${metrics.total} contributions  ·  ${metrics.activeDays} active days  ·  Longest streak: ${metrics.longestStreak}d`,
      { size: 11.8, color: MUTED, weight: 600, mono: true },
    ),
    label(
      858,
      218,
      hasPrivateAccess ? "PUBLIC + PRIVATE ACTIVITY" : "PUBLIC ACTIVITY",
      { size: 10.2, color: SUBTLE, weight: 700, anchor: "end", mono: true },
    ),
  );

  return shell(886, 238, "365-day contribution matrix for Mr-Gamiya", blocks.join("\n"), "act");
}

function rankInfo(value, [t1, t2, t3]) {
  if (value >= t3) return ["RANK S", 1.0];
  if (value >= t2) return ["RANK II", Math.min(0.94, 0.52 + (0.45 * (value - t2)) / Math.max(1, t3 - t2))];
  if (value >= t1) return ["RANK I", Math.min(0.82, 0.28 + (0.45 * (value - t1)) / Math.max(1, t2 - t1))];
  return ["RISING", Math.max(0.2, (value / Math.max(1, t1)) * 0.4)];
}

function renderTrophies(user, summary, totals, metrics) {
  const reach = summary.stars + user.followers;
  const langCount = Object.keys(totals).length;
  const cards = [
    ["ARCHITECT", `${summary.ownTotal} Builds`, summary.privateTotal > 0 ? `${summary.privateTotal} stealth private` : "Original repositories", summary.ownTotal, [3, 8, 20], "repo", GOLD],
    ["POLYGLOT", `${langCount} Langs`, "Multi-language stack", langCount, [3, 6, 10], "code", ICE],
    ["MOMENTUM", `${metrics.activeDays} Days`, `Max streak ${metrics.longestStreak}d`, metrics.activeDays, [10, 35, 120], "trophy", GOLD],
    ["IMPACT", `${reach} Reach`, `${summary.stars}★ · ${user.followers} followers`, reach, [3, 15, 50], "shield", ICE],
  ];

  const blocks = [
    label(28, 38, "HONORS // MILESTONE CRESTS", { size: 13.5, color: GOLD, weight: 700, spacing: 2.0 }),
  ];

  cards.forEach(([title, metricTxt, subTxt, rawVal, thresh, icon, accent], i) => {
    const [rankLabel, pct] = rankInfo(rawVal, thresh);
    const x = 28 + i * 211;
    const barW = Math.round(165 * pct);
    blocks.push(
      `<rect x="${x}" y="58" width="197" height="134" rx="14" fill="${PANEL}" stroke="${PANEL_BORDER}" stroke-width="1.2"/>`,
      `<rect x="${x + 16}" y="72" width="32" height="32" rx="9" fill="#07080d" stroke="${accent}" stroke-opacity="0.55"/>`,
      iconSvg(icon, x + 23, 79, accent),
      `<rect x="${x + 119}" y="77" width="62" height="22" rx="11" fill="#07080d" stroke="${accent}" stroke-opacity="0.4"/>`,
      label(x + 150, 91.5, rankLabel, { size: 9.5, color: accent, weight: 700, anchor: "middle", mono: true }),
      label(x + 16, 130, metricTxt, { size: 22, color: TEXT, weight: 800 }),
      label(x + 16, 149, title, { size: 10.5, color: accent, weight: 700, spacing: 1.2 }),
      label(x + 16, 165, subTxt, { size: 10.5, color: MUTED, weight: 500 }),
      `<rect x="${x + 16}" y="176" width="165" height="4.5" rx="2.2" fill="#151926"/>`,
      `<rect x="${x + 16}" y="176" width="${barW}" height="4.5" rx="2.2" fill="${accent}"/>`,
    );
  });

  return shell(886, 214, "Milestone crests for Mr-Gamiya", blocks.join("\n"), "trp");
}

function renderTrophiesMobile(user, summary, totals, metrics) {
  const cards = [
    ["ARCHITECT", `${summary.ownTotal} Builds`, GOLD],
    ["POLYGLOT", `${Object.keys(totals).length} Langs`, ICE],
    ["MOMENTUM", `${metrics.activeDays} Days`, GOLD],
    ["IMPACT", `${summary.stars + user.followers} Reach`, ICE],
  ];
  const blocks = [
    label(20, 36, "HONORS // MILESTONES", { size: 13, color: GOLD, weight: 700, spacing: 1.4 }),
  ];
  cards.forEach(([title, val, accent], i) => {
    const x = 20 + (i % 2) * 185;
    const y = 52 + Math.floor(i / 2) * 102;
    blocks.push(
      `<rect x="${x}" y="${y}" width="175" height="90" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
      `<rect x="${x + 14}" y="${y}" width="42" height="2.5" rx="1.2" fill="${accent}"/>`,
      label(x + 14, y + 42, val, { size: 22, color: TEXT, weight: 800 }),
      label(x + 14, y + 68, title, { size: 10.5, color: accent, weight: 700, spacing: 1.0 }),
    );
  });
  return shell(400, 266, "Milestone crests (mobile)", blocks.join("\n"), "trpm");
}

function selectPublicFeatured(repos) {
  const preferredOrder = ["school", "MC-Cheat-detector", "Aurora-MD-V1"];
  // Strictly PUBLIC, non-fork, non-profile repos ONLY — private repo details NEVER shown.
  return repos
    .filter((r) => !r.private && !r.fork && r.name.toLowerCase() !== OWNER.toLowerCase())
    .sort((a, b) => {
      const pa = preferredOrder.includes(a.name) ? preferredOrder.indexOf(a.name) : 99;
      const pb = preferredOrder.includes(b.name) ? preferredOrder.indexOf(b.name) : 99;
      if (pa !== pb) return pa - pb;
      return (b.stargazers_count || 0) - (a.stargazers_count || 0);
    });
}

function renderProjects(featured, privateTotal) {
  const cols = featured.length >= 3 ? 3 : Math.max(1, featured.length);
  const gap = 16;
  const cardW = Math.floor((830 - gap * (cols - 1)) / cols);
  const cardH = 154;

  const badgeText = privateTotal > 0
    ? `${featured.length} PUBLIC · +${privateTotal} STEALTH PRIVATE`
    : `${featured.length} PUBLIC RELEASES`;
  const badgeW = privateTotal > 0 ? 228 : 148;

  const blocks = [
    label(28, 38, "SHOWCASE // PUBLIC RELEASES", { size: 13.5, color: GOLD, weight: 700, spacing: 2.0 }),
    `<rect x="${858 - badgeW}" y="21" width="${badgeW}" height="24" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
    label(858 - badgeW / 2, 37, badgeText, { size: 10, color: privateTotal > 0 ? GOLD : ICE, weight: 700, anchor: "middle", mono: true }),
  ];

  featured.forEach((repo, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 28 + col * (cardW + gap);
    const y = 58 + row * (cardH + 16);

    const meta = CURATED_PROJECTS[repo.name] || {};
    const title = meta.title || repo.name;
    const summaryRaw = meta.summary || repo.description || "Public repository by Mr-Gamiya.";
    const tagText = meta.tag || repo.language || "Project";
    const accent = idx % 2 === 0 ? GOLD : ICE;
    const dotColor = LANG_COLORS[repo.language] || accent;
    const lines = wrapText(summaryRaw, cols === 3 ? 33 : 54, 3);
    const updated = formatMonthYear(repo.updated_at || repo.pushed_at);

    blocks.push(
      `<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="14" fill="${PANEL}" stroke="${PANEL_BORDER}" stroke-width="1.2"/>`,
      `<rect x="${x + 16}" y="${y}" width="56" height="2.5" rx="1.2" fill="${accent}"/>`,
      iconSvg("repo", x + 16, y + 18, accent),
      label(x + 40, y + 32, title, { size: 14.5, color: TEXT, weight: 700 }),
    );
    lines.forEach((line, li) => {
      blocks.push(label(x + 16, y + 58 + li * 16.5, line, { size: 11.2, color: MUTED, weight: 500 }));
    });
    blocks.push(
      `<path d="M${x + 16} ${y + 116}H${x + cardW - 16}" stroke="#181c28" stroke-width="1"/>`,
      `<circle cx="${x + 21}" cy="${y + 135}" r="4.5" fill="${dotColor}"/>`,
      label(x + 32, y + 139, tagText, { size: 10.8, color: TEXT, weight: 600 }),
      label(x + cardW - 16, y + 139, `★ ${repo.stargazers_count} · ${updated}`, {
        size: 10.2,
        color: SUBTLE,
        weight: 600,
        anchor: "end",
        mono: true,
      }),
    );
  });

  const rows = Math.max(1, Math.ceil(featured.length / cols));
  const height = 74 + rows * (cardH + 16);
  return shell(886, height, "Public featured repositories for Mr-Gamiya", blocks.join("\n"), "proj");
}

function renderProjectsMobile(featured) {
  const cardH = 128;
  const blocks = [
    label(20, 36, "SHOWCASE // PUBLIC RELEASES", { size: 13, color: GOLD, weight: 700, spacing: 1.4 }),
  ];
  featured.forEach((repo, idx) => {
    const y = 52 + idx * (cardH + 12);
    const meta = CURATED_PROJECTS[repo.name] || {};
    const title = meta.title || repo.name;
    const summaryRaw = meta.summary || repo.description || "Public repository by Mr-Gamiya.";
    const tagText = meta.tag || repo.language || "Project";
    const accent = idx % 2 === 0 ? GOLD : ICE;
    const lines = wrapText(summaryRaw, 44, 2);
    const updated = formatMonthYear(repo.updated_at);
    blocks.push(
      `<rect x="20" y="${y}" width="360" height="${cardH}" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
      `<rect x="34" y="${y}" width="48" height="2.5" rx="1.2" fill="${accent}"/>`,
      label(34, y + 30, title, { size: 15, color: TEXT, weight: 700 }),
    );
    lines.forEach((line, li) => {
      blocks.push(label(34, y + 54 + li * 17, line, { size: 11.5, color: MUTED, weight: 500 }));
    });
    blocks.push(
      `<circle cx="40" cy="${y + 104}" r="4.5" fill="${accent}"/>`,
      label(51, y + 108, tagText, { size: 11, color: TEXT, weight: 600 }),
      label(366, y + 108, `★ ${repo.stargazers_count} · ${updated}`, {
        size: 10.5,
        color: SUBTLE,
        weight: 600,
        anchor: "end",
        mono: true,
      }),
    );
  });
  const height = 68 + Math.max(1, featured.length) * (cardH + 12);
  return shell(400, height, "Public featured repositories (mobile)", blocks.join("\n"), "projm");
}

function syncReadmeTechIcons(totals) {
  if (!fs.existsSync(README_PATH)) return;
  const readme = fs.readFileSync(README_PATH, "utf8");
  const startMarker = "<!-- TECH-STACK:START -->";
  const endMarker = "<!-- TECH-STACK:END -->";
  const startIdx = readme.indexOf(startMarker);
  const endIdx = readme.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return;

  const rankedLangs = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .map(([lang]) => SKILLICON_MAP[lang])
    .filter(Boolean);

  const defaults = ["js", "html", "css", "firebase", "powershell", "rust", "cpp", "git", "github"];
  const uniqueIcons = [];
  for (const slug of [...rankedLangs, ...defaults]) {
    if (!uniqueIcons.includes(slug)) uniqueIcons.push(slug);
  }
  const iconsQuery = uniqueIcons.slice(0, 15).join(",");
  const block = `${startMarker}\n<img src="https://skillicons.dev/icons?i=${iconsQuery}&amp;theme=dark" alt="Auto-detected tech stack icons" />\n${endMarker}`;
  const updated = readme.slice(0, startIdx) + block + readme.slice(endIdx + endMarker.length);
  if (updated !== readme) {
    fs.writeFileSync(README_PATH, updated, "utf8");
  }
}

async function main() {
  const token = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN || null;
  const user = await api(`/users/${encodeURIComponent(OWNER)}`, token);
  const { repos, hasPrivateAccess } = await fetchOwnedRepos(token);

  const ownRepos = repos.filter((r) => !r.fork);
  const publicRepos = repos.filter((r) => !r.private);
  const privateRepos = repos.filter((r) => r.private);

  const summary = {
    allTotal: hasPrivateAccess ? repos.length : user.public_repos,
    publicTotal: publicRepos.length,
    privateTotal: privateRepos.length,
    ownTotal: ownRepos.length,
    stars: ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0),
    hasPrivateAccess,
  };

  const cal = token ? await calendarGraphQL(token) : await calendarPublicFallback();
  const metrics = computeActivityMetrics(cal);

  // Aggregate coding language bytes across ALL original owned repos (public + private).
  // Private repo names are never stored, logged, or rendered.
  const totals = {};
  for (const repo of ownRepos) {
    try {
      const languages = await api(
        `/repos/${encodeURIComponent(OWNER)}/${encodeURIComponent(repo.name)}/languages`,
        token,
      );
      for (const [name, amount] of Object.entries(languages)) {
        totals[name] = (totals[name] || 0) + amount;
      }
    } catch {
      // Skip inaccessible language endpoints cleanly.
    }
  }

  const featured = selectPublicFeatured(repos);

  save("stats.svg", renderStats(user, summary, totals, metrics));
  save("stats-mobile.svg", renderStatsMobile(user, summary, totals, metrics));
  save("languages.svg", renderLanguages(totals, hasPrivateAccess));
  save("tech-stack.svg", renderTechStack(totals, hasPrivateAccess));
  save("trophies.svg", renderTrophies(user, summary, totals, metrics));
  save("trophies-mobile.svg", renderTrophiesMobile(user, summary, totals, metrics));
  save("activity.svg", renderActivity(cal, metrics, hasPrivateAccess));
  save("projects.svg", renderProjects(featured, summary.privateTotal));
  save("projects-mobile.svg", renderProjectsMobile(featured));
  syncReadmeTechIcons(totals);

  console.log(
    `Generated 9 Luxury Stealth Black SVG cards (${featured.length} public featured, ${summary.privateTotal} private counted anonymously, ${Object.keys(totals).length} languages, ${metrics.total} contributions)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
