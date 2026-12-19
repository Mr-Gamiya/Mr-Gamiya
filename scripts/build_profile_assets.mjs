/**
 * Render factual, public-only profile SVG cards from the GitHub API.
 *
 * Uses GITHUB_TOKEN (REST + GraphQL) in GitHub Actions, and supports a
 * public-only fallback when run locally without a token. Private repository
 * details are strictly excluded from every generated card.
 */

import fs from "node:fs";
import path from "node:path";

const OWNER = "Mr-Gamiya";
const OUT = path.join("assets", "generated");

// Cohesive Cyber-Minimal Dark Palette
const BG_START = "#060b18";
const BG_END = "#0d1730";
const PANEL = "#0f1c38";
const PANEL_BORDER = "#243d68";
const FRAME_BORDER = "#2c4975";
const CYAN = "#6ee7f9";
const PURPLE = "#a78bfa";
const BLUE = "#60a5fa";
const EMERALD = "#34d399";
const AMBER = "#fbbf24";
const PINK = "#f472b6";
const TEXT = "#e2eeff";
const MUTED = "#8fa7c9";
const SUBTLE = "#5e789c";

const LANG_COLORS = {
  PowerShell: "#38bdf8",
  Rust: "#fb923c",
  JavaScript: "#facc15",
  TypeScript: "#60a5fa",
  CSS: "#a78bfa",
  HTML: "#fb7185",
  Python: "#34d399",
  "C++": "#f472b6",
  C: "#94a3b8",
  Batchfile: "#94a3b8",
  Shell: "#4ade80",
  Java: "#f59e0b",
};

const CURATED_PROJECTS = {
  school: {
    title: "LUMIRA ’26",
    summary:
      "Event ticketing, QR generation & scanner, PDF/email delivery, and live Firebase admin dashboard.",
    tag: "JavaScript · Firebase",
  },
  "MC-Cheat-detector": {
    title: "Minecraft Cheat Scanner",
    summary:
      "Portable, read-only local scanner for Minecraft Java profiles, mods, and runtime diagnostics.",
    tag: "PowerShell · Rust",
  },
  "Aurora-MD-V1": {
    title: "Aurora-MD-V1",
    summary:
      "Aurora MD WhatsApp bot project — lightweight automation and messaging assistant.",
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
    "User-Agent": "Mr-Gamiya-profile-assets",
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
    throw new Error(`GitHub API ${endpoint} failed with ${res.status}`);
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
    <stop offset="0%" stop-color="${CYAN}"/>
    <stop offset="50%" stop-color="${BLUE}"/>
    <stop offset="100%" stop-color="${PURPLE}"/>
  </linearGradient>
</defs>
<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="18" fill="url(#bg-${uid})" stroke="${FRAME_BORDER}" stroke-width="1.5"/>
<path d="M22 2H${width - 22}" stroke="url(#edge-${uid})" stroke-width="3" stroke-linecap="round"/>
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
    { headers: { "User-Agent": "Mr-Gamiya-profile-assets" } },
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
  for (const m of page.matchAll(/<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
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
    repo: `<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5v10a.5.5 0 0 1-.8.4L9 11.2 3.8 14.9A.5.5 0 0 1 3 14.5v-10Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    star: `<path d="M9 2.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L9 13l-4.2 2.2.8-4.7-3.4-3.3 4.7-.7L9 2.2Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    users: `<circle cx="6.8" cy="6.5" r="2.6" fill="none" stroke="${color}" stroke-width="1.6"/><path d="M2.5 14.5c.4-2.4 2.2-3.7 4.3-3.7s3.9 1.3 4.3 3.7" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/><circle cx="12.8" cy="7.2" r="2" fill="none" stroke="${color}" stroke-width="1.4"/><path d="M12.2 11.1c1.7.3 3 1.4 3.4 3.4" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`,
    pulse: `<path d="M2 9.5h3.2l2-5 3.2 9 2-4H16" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
    flame: `<path d="M9.6 2.2c.4 2.4-1.4 3.7-2.2 5-.7 1.1-.9 2-.9 2.9 0 2 1.5 3.6 3.5 3.6s3.5-1.6 3.5-3.8c0-2.7-1.7-5.5-3.9-7.7Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.2 9.2c-1 .8-1.7 2-1.7 3.3 0 2.1 1.7 3.5 4.5 3.5" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`,
    code: `<path d="M6.2 5.2L2.5 9l3.7 3.8M11.8 5.2L15.5 9l-3.7 3.8M10.2 3.8L7.8 14.2" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    shield: `<path d="M9 2.2l5.8 2.3v4.4c0 3.5-2.4 6.2-5.8 7.3-3.4-1.1-5.8-3.8-5.8-7.3V4.5L9 2.2Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.6 9.1l1.7 1.7 3.3-3.4" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    trophy: `<path d="M5.5 3h7v4.2a3.5 3.5 0 0 1-7 0V3Z" fill="none" stroke="${color}" stroke-width="1.6"/><path d="M5.5 4.5H3.3v1.8A2.2 2.2 0 0 0 5.5 8.5M12.5 4.5h2.2v1.8a2.2 2.2 0 0 1-2.2 2.2M9 10.7v3M6.2 14.5h5.6" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round"/>`,
  };
  return `<g transform="translate(${x},${y})">${icons[kind]}</g>`;
}

function renderStats(user, ownRepos, metrics) {
  const today = new Date().toISOString().slice(0, 10);
  const stars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const items = [
    ["PUBLIC REPOS", String(user.public_repos), `${ownRepos.length} original`, "repo", CYAN],
    ["STARS EARNED", String(stars), "public repos", "star", AMBER],
    ["FOLLOWERS", String(user.followers), `${user.following} following`, "users", PURPLE],
    ["CONTRIBUTIONS", String(metrics.total), `${metrics.activeDays} active days`, "pulse", EMERALD],
    ["LONGEST STREAK", `${metrics.longestStreak}d`, `current: ${metrics.currentStreak}d`, "flame", PINK],
  ];

  const blocks = [
    label(28, 38, "GITHUB / LIVE PUBLIC OVERVIEW", { size: 14, color: CYAN, weight: 700, spacing: 1.5 }),
    `<circle cx="712" cy="33" r="4" fill="${EMERALD}"><animate attributeName="opacity" values="0.35;1;0.35" dur="2.2s" repeatCount="indefinite"/></circle>`,
    label(724, 37, `SYNCED ${today}`, { size: 11, color: MUTED, weight: 600, mono: true }),
  ];

  items.forEach(([title, val, sub, icon, accent], i) => {
    const x = 28 + i * 169;
    blocks.push(
      `<rect x="${x}" y="56" width="154" height="114" rx="14" fill="${PANEL}" stroke="${PANEL_BORDER}" stroke-width="1.2"/>`,
      `<rect x="${x + 14}" y="56" width="44" height="3" rx="1.5" fill="${accent}"/>`,
      iconSvg(icon, x + 122, 70, accent),
      label(x + 16, 108, val, { size: 30, color: TEXT, weight: 800 }),
      label(x + 16, 134, title, { size: 10.5, color: MUTED, weight: 700, spacing: 0.8 }),
      label(x + 16, 154, sub, { size: 11, color: SUBTLE, weight: 500, mono: true }),
    );
  });

  return shell(886, 194, "Live public GitHub statistics for Mr-Gamiya", blocks.join("\n"), "stats");
}

function renderStatsMobile(user, ownRepos, metrics) {
  const stars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const items = [
    ["PUBLIC REPOS", String(user.public_repos), CYAN],
    ["STARS EARNED", String(stars), AMBER],
    ["FOLLOWERS", String(user.followers), PURPLE],
    ["YEAR CONTRIBUTIONS", String(metrics.total), EMERALD],
    ["LONGEST STREAK", `${metrics.longestStreak}d`, PINK],
  ];
  const blocks = [
    label(20, 36, "GITHUB / PUBLIC OVERVIEW", { size: 13, color: CYAN, weight: 700, spacing: 1.2 }),
  ];
  items.forEach(([name, val, accent], i) => {
    const y = 52 + i * 50;
    blocks.push(
      `<rect x="20" y="${y}" width="360" height="42" rx="10" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
      `<rect x="20" y="${y + 10}" width="4" height="22" rx="2" fill="${accent}"/>`,
      label(36, y + 26, name, { size: 12, color: MUTED, weight: 700, spacing: 0.6 }),
      label(364, y + 27, val, { size: 20, color: TEXT, weight: 800, anchor: "end" }),
    );
  });
  return shell(400, 320, "Live public GitHub statistics for Mr-Gamiya (mobile)", blocks.join("\n"), "statsm");
}

function renderLanguages(totals) {
  const ranking = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const denominator = ranking.reduce((sum, [, v]) => sum + v, 0) || 1;
  const fallback = [CYAN, PURPLE, BLUE, EMERALD, PINK, AMBER];
  const totalCount = Object.keys(totals).length;

  const blocks = [
    label(28, 38, "LANGUAGES / PUBLIC ORIGINAL REPOS", { size: 14, color: CYAN, weight: 700, spacing: 1.5 }),
    `<rect x="742" y="21" width="116" height="24" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
    label(800, 37, `${totalCount} LANGUAGES`, { size: 10.5, color: PURPLE, weight: 700, anchor: "middle", mono: true }),
    `<clipPath id="lang-bar-clip"><rect x="28" y="56" width="830" height="12" rx="6"/></clipPath>`,
    `<rect x="28" y="56" width="830" height="12" rx="6" fill="#17284a"/>`,
  ];

  let cursorX = 28;
  const segs = [];
  ranking.forEach(([name, amount], idx) => {
    const color = LANG_COLORS[name] || fallback[idx % fallback.length];
    const segW = Math.max(4, (amount / denominator) * 830);
    segs.push(`<rect x="${cursorX.toFixed(1)}" y="56" width="${segW.toFixed(1)}" height="12" fill="${color}"/>`);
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
    const fillW = Math.max(4, Math.round((amount / denominator) * 210));
    blocks.push(
      `<rect x="${x}" y="${y}" width="405" height="32" rx="9" fill="${PANEL}" stroke="#1c3157"/>`,
      `<circle cx="${x + 18}" cy="${y + 16}" r="5" fill="${color}"/>`,
      label(x + 32, y + 20, name, { size: 13, color: TEXT, weight: 600 }),
      `<rect x="${x + 140}" y="${y + 12}" width="210" height="8" rx="4" fill="#1a2c4f"/>`,
      `<rect x="${x + 140}" y="${y + 12}" width="${fillW}" height="8" rx="4" fill="${color}"/>`,
      label(x + 392, y + 20, pctStr, { size: 12, color: MUTED, weight: 600, anchor: "end", mono: true }),
    );
  });

  const rows = Math.ceil(ranking.length / 2);
  const height = 104 + rows * 40;
  return shell(886, height, "Languages in public original repositories", blocks.join("\n"), "lang");
}

function renderActivity(cal, metrics) {
  const weeks = cal.weeks.slice(-53);
  const maximum = Math.max(
    0,
    ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)),
  );
  const colors = ["#13213e", "#1b4469", "#1e6d92", "#38bdf8", "#a78bfa"];

  const blocks = [
    label(28, 38, "CONTRIBUTION ACTIVITY / PAST 12 MONTHS", { size: 14, color: CYAN, weight: 700, spacing: 1.5 }),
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
    `<rect x="64" y="68" width="14" height="108" rx="7" fill="#6ee7f9" opacity="0.11"><animate attributeName="x" values="64;844;64" dur="14s" repeatCount="indefinite"/></rect>`,
    `<path d="M28 194H858" stroke="#1b2f52" stroke-width="1"/>`,
    label(
      28,
      218,
      `${metrics.total} contributions  ·  ${metrics.activeDays} active days  ·  Longest streak: ${metrics.longestStreak}d`,
      { size: 12, color: MUTED, weight: 600, mono: true },
    ),
    label(858, 218, "PUBLIC ACTIVITY ONLY", { size: 10.5, color: SUBTLE, weight: 700, anchor: "end", mono: true }),
  );

  return shell(886, 238, "GitHub contribution activity calendar for Mr-Gamiya", blocks.join("\n"), "act");
}

function tierInfo(value, [t1, t2, t3]) {
  if (value >= t3) return ["TIER III", 1.0];
  if (value >= t2) return ["TIER II", Math.min(0.95, 0.5 + (0.5 * (value - t2)) / Math.max(1, t3 - t2))];
  if (value >= t1) return ["TIER I", Math.min(0.85, 0.25 + (0.5 * (value - t1)) / Math.max(1, t2 - t1))];
  return ["RISING", Math.max(0.18, (value / Math.max(1, t1)) * 0.4)];
}

function renderTrophies(user, ownRepos, totals, metrics) {
  const stars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const reach = stars + user.followers;
  const langCount = Object.keys(totals).length;
  const cards = [
    ["BUILDER", `${ownRepos.length} Repos`, "Original public builds", ownRepos.length, [2, 5, 10], "repo", CYAN],
    ["POLYGLOT", `${langCount} Langs`, "Multi-language stack", langCount, [3, 6, 10], "code", PURPLE],
    ["CONSISTENCY", `${metrics.activeDays} Days`, `Max streak ${metrics.longestStreak}d`, metrics.activeDays, [10, 30, 100], "trophy", EMERALD],
    ["COMMUNITY", `${reach} Reach`, `${stars}★ · ${user.followers} followers`, reach, [3, 15, 50], "shield", AMBER],
  ];

  const blocks = [
    label(28, 38, "MILESTONES & ACHIEVEMENTS / PUBLIC PROFILE", { size: 14, color: CYAN, weight: 700, spacing: 1.5 }),
  ];

  cards.forEach(([title, metricTxt, subTxt, rawVal, thresh, icon, accent], i) => {
    const [tierLabel, pct] = tierInfo(rawVal, thresh);
    const x = 28 + i * 211;
    const barW = Math.round(165 * pct);
    blocks.push(
      `<rect x="${x}" y="56" width="197" height="134" rx="14" fill="${PANEL}" stroke="${PANEL_BORDER}" stroke-width="1.2"/>`,
      `<rect x="${x + 16}" y="70" width="32" height="32" rx="9" fill="#0b152c" stroke="${accent}" stroke-opacity="0.6"/>`,
      iconSvg(icon, x + 23, 77, accent),
      `<rect x="${x + 119}" y="75" width="62" height="22" rx="11" fill="#0b152c" stroke="${accent}" stroke-opacity="0.45"/>`,
      label(x + 150, 89.5, tierLabel, { size: 9.5, color: accent, weight: 700, anchor: "middle", mono: true }),
      label(x + 16, 128, metricTxt, { size: 22, color: TEXT, weight: 800 }),
      label(x + 16, 147, title, { size: 11, color: accent, weight: 700, spacing: 1.0 }),
      label(x + 16, 163, subTxt, { size: 10.5, color: MUTED, weight: 500 }),
      `<rect x="${x + 16}" y="174" width="165" height="5" rx="2.5" fill="#182a4c"/>`,
      `<rect x="${x + 16}" y="174" width="${barW}" height="5" rx="2.5" fill="${accent}"/>`,
    );
  });

  return shell(886, 212, "GitHub milestone and achievement cards for Mr-Gamiya", blocks.join("\n"), "trp");
}

function renderTrophiesMobile(user, ownRepos, totals, metrics) {
  const stars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const cards = [
    ["BUILDER", `${ownRepos.length} Repos`, CYAN],
    ["POLYGLOT", `${Object.keys(totals).length} Langs`, PURPLE],
    ["ACTIVE DAYS", `${metrics.activeDays} Days`, EMERALD],
    ["COMMUNITY", `${stars + user.followers} Reach`, AMBER],
  ];
  const blocks = [
    label(20, 36, "MILESTONES / PUBLIC DATA", { size: 13, color: CYAN, weight: 700, spacing: 1.2 }),
  ];
  cards.forEach(([title, val, accent], i) => {
    const x = 20 + (i % 2) * 185;
    const y = 52 + Math.floor(i / 2) * 102;
    blocks.push(
      `<rect x="${x}" y="${y}" width="175" height="90" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
      `<rect x="${x + 14}" y="${y}" width="40" height="3" rx="1.5" fill="${accent}"/>`,
      label(x + 14, y + 42, val, { size: 22, color: TEXT, weight: 800 }),
      label(x + 14, y + 68, title, { size: 11, color: accent, weight: 700, spacing: 0.8 }),
    );
  });
  return shell(400, 266, "GitHub milestone cards (mobile)", blocks.join("\n"), "trpm");
}

function selectFeaturedProjects(ownRepos) {
  const preferredOrder = ["school", "MC-Cheat-detector", "Aurora-MD-V1"];
  return ownRepos
    .filter((r) => r.name.toLowerCase() !== OWNER.toLowerCase() && !r.private)
    .sort((a, b) => {
      const pa = preferredOrder.includes(a.name) ? preferredOrder.indexOf(a.name) : 99;
      const pb = preferredOrder.includes(b.name) ? preferredOrder.indexOf(b.name) : 99;
      if (pa !== pb) return pa - pb;
      return (b.stargazers_count || 0) - (a.stargazers_count || 0);
    });
}

function renderProjects(featured) {
  const cols = featured.length >= 3 ? 3 : Math.max(1, featured.length);
  const gap = 16;
  const cardW = Math.floor((830 - gap * (cols - 1)) / cols);
  const cardH = 152;

  const blocks = [
    label(28, 38, "FEATURED / ORIGINAL PUBLIC PROJECTS", { size: 14, color: CYAN, weight: 700, spacing: 1.5 }),
    label(858, 37, `${featured.length} PUBLIC BUILDS`, { size: 11, color: SUBTLE, weight: 700, anchor: "end", mono: true }),
  ];

  featured.forEach((repo, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 28 + col * (cardW + gap);
    const y = 56 + row * (cardH + 16);

    const meta = CURATED_PROJECTS[repo.name] || {};
    const title = meta.title || repo.name;
    const summaryRaw = meta.summary || repo.description || "Public repository by Mr-Gamiya.";
    const tagText = meta.tag || repo.language || "Project";
    const accent = LANG_COLORS[repo.language] || (idx % 2 === 0 ? CYAN : PURPLE);
    const lines = wrapText(summaryRaw, cols === 3 ? 33 : 54, 3);
    const updated = formatMonthYear(repo.updated_at || repo.pushed_at);

    blocks.push(
      `<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="14" fill="${PANEL}" stroke="${PANEL_BORDER}" stroke-width="1.2"/>`,
      `<rect x="${x + 16}" y="${y}" width="56" height="3" rx="1.5" fill="${accent}"/>`,
      iconSvg("repo", x + 16, y + 18, accent),
      label(x + 40, y + 32, title, { size: 14.5, color: TEXT, weight: 700 }),
    );
    lines.forEach((line, li) => {
      blocks.push(label(x + 16, y + 58 + li * 16.5, line, { size: 11.2, color: MUTED, weight: 500 }));
    });
    blocks.push(
      `<path d="M${x + 16} ${y + 114}H${x + cardW - 16}" stroke="#1c3157" stroke-width="1"/>`,
      `<circle cx="${x + 21}" cy="${y + 133}" r="4.5" fill="${accent}"/>`,
      label(x + 32, y + 137, tagText, { size: 10.8, color: TEXT, weight: 600 }),
      label(x + cardW - 16, y + 137, `★ ${repo.stargazers_count} · ${updated}`, {
        size: 10.2,
        color: SUBTLE,
        weight: 600,
        anchor: "end",
        mono: true,
      }),
    );
  });

  const rows = Math.max(1, Math.ceil(featured.length / cols));
  const height = 72 + rows * (cardH + 16);
  return shell(886, height, "Featured original public GitHub repositories", blocks.join("\n"), "proj");
}

function renderProjectsMobile(featured) {
  const cardH = 128;
  const blocks = [
    label(20, 36, "FEATURED / PUBLIC PROJECTS", { size: 13, color: CYAN, weight: 700, spacing: 1.2 }),
  ];
  featured.forEach((repo, idx) => {
    const y = 52 + idx * (cardH + 12);
    const meta = CURATED_PROJECTS[repo.name] || {};
    const title = meta.title || repo.name;
    const summaryRaw = meta.summary || repo.description || "Public repository by Mr-Gamiya.";
    const tagText = meta.tag || repo.language || "Project";
    const accent = LANG_COLORS[repo.language] || CYAN;
    const lines = wrapText(summaryRaw, 44, 2);
    const updated = formatMonthYear(repo.updated_at);
    blocks.push(
      `<rect x="20" y="${y}" width="360" height="${cardH}" rx="12" fill="${PANEL}" stroke="${PANEL_BORDER}"/>`,
      `<rect x="34" y="${y}" width="48" height="3" rx="1.5" fill="${accent}"/>`,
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
  return shell(400, height, "Featured original public repositories (mobile)", blocks.join("\n"), "projm");
}

async function main() {
  const token = process.env.GITHUB_TOKEN || null;
  const user = await api(`/users/${encodeURIComponent(OWNER)}`, token);
  const rawRepos = await api(
    `/users/${encodeURIComponent(OWNER)}/repos?per_page=100&type=owner`,
    token,
  );

  // Strictly public repositories only — never include private repo details.
  const publicRepos = rawRepos.filter((r) => !r.private);
  const ownRepos = publicRepos.filter((r) => !r.fork);

  const cal = token ? await calendarGraphQL(token) : await calendarPublicFallback();
  const metrics = computeActivityMetrics(cal);

  const totals = {};
  for (const repo of ownRepos) {
    const languages = await api(
      `/repos/${encodeURIComponent(OWNER)}/${encodeURIComponent(repo.name)}/languages`,
      token,
    );
    for (const [name, amount] of Object.entries(languages)) {
      totals[name] = (totals[name] || 0) + amount;
    }
  }

  const featured = selectFeaturedProjects(ownRepos);

  save("stats.svg", renderStats(user, ownRepos, metrics));
  save("stats-mobile.svg", renderStatsMobile(user, ownRepos, metrics));
  save("languages.svg", renderLanguages(totals));
  save("trophies.svg", renderTrophies(user, ownRepos, totals, metrics));
  save("trophies-mobile.svg", renderTrophiesMobile(user, ownRepos, totals, metrics));
  save("activity.svg", renderActivity(cal, metrics));
  save("projects.svg", renderProjects(featured));
  save("projects-mobile.svg", renderProjectsMobile(featured));

  console.log(
    `Generated 8 live public SVG cards (${featured.length} featured repos, ${Object.keys(totals).length} languages, ${metrics.total} contributions)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
