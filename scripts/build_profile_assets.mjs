/**
 * Apple Liquid Glass — Bento GitHub Profile Generator
 *
 * Aggregates live commits, contributions, PRs, issues, repo counts, and coding
 * languages across ALL owned repositories (public + private when PROFILE_TOKEN
 * is configured) while strictly preventing any private repo name, description,
 * URL, or code from ever being exposed.
 */

import fs from "node:fs";
import path from "node:path";

const OWNER = "Mr-Gamiya";
const OUT = path.join("assets", "generated");
const README_PATH = "README.md";

// Apple Liquid Glass Palette (Tahoe Sapphire · Glacial Aqua · Crystal Frost)
const SKY = "#38bdf8";
const ICE = "#bae6fd";
const INDIGO = "#818cf8";
const MINT = "#34d399";
const CORAL = "#fb7185";
const AMBER = "#fde047";
const WHITE = "#ffffff";
const FROST_TEXT = "#e0f2fe";
const FROST_MUTED = "#bfdbfe";

const LANG_COLORS = {
  TypeScript: "#38bdf8",
  JavaScript: "#fde047",
  Python: "#34d399",
  HTML: "#fb7185",
  CSS: "#a78bfa",
  SCSS: "#f472b6",
  PowerShell: "#67e8f9",
  Rust: "#fb923c",
  Java: "#f59e0b",
  "C++": "#f43f5e",
  "C#": "#c084fc",
  C: "#cbd5e1",
  Dart: "#22d3ee",
  Go: "#2dd4bf",
  Kotlin: "#818cf8",
  PHP: "#93c5fd",
  Shell: "#4ade80",
  Dockerfile: "#60a5fa",
  Batchfile: "#94a3b8",
  Vue: "#34d399",
  Svelte: "#fb923c",
};

const SKILLICON_MAP = {
  TypeScript: "ts",
  JavaScript: "js",
  Python: "py",
  "Jupyter Notebook": "py",
  HTML: "html",
  CSS: "css",
  SCSS: "sass",
  PowerShell: "powershell",
  Java: "java",
  Rust: "rust",
  "C++": "cpp",
  "C#": "cs",
  C: "c",
  Dart: "dart",
  Go: "go",
  Kotlin: "kotlin",
  PHP: "php",
  Shell: "bash",
  Dockerfile: "docker",
  Vue: "vue",
  Svelte: "svelte",
  Ruby: "ruby",
  Swift: "swift",
};

const CURATED_PROJECTS = {
  school: {
    title: "LUMIRA ’26",
    summary:
      "Event ticketing, QR generator & scanner, PDF/email delivery, and Firebase admin dashboard.",
    tag: "JavaScript · Firebase",
    accent: SKY,
  },
  "MC-Cheat-detector": {
    title: "Minecraft Cheat Scanner",
    summary:
      "Portable, read-only local scanner for Minecraft Java profiles, mods, and runtime checks.",
    tag: "PowerShell · Rust",
    accent: INDIGO,
  },
  "Aurora-MD-V1": {
    title: "Aurora-MD-V1",
    summary:
      "Aurora MD WhatsApp bot — lightweight messaging automation and modular command assistant.",
    tag: "WhatsApp Bot",
    accent: MINT,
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
    "User-Agent": "Mr-Gamiya-liquid-glass",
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

function label(
  x,
  y,
  content,
  {
    size = 13,
    color = FROST_TEXT,
    opacity = null,
    weight = 500,
    anchor = "start",
    mono = false,
    spacing = null,
  } = {},
) {
  const font = mono
    ? "Consolas,ui-monospace,monospace"
    : "-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif";
  let extra = anchor !== "start" ? ` text-anchor="${anchor}"` : "";
  if (spacing !== null) extra += ` letter-spacing="${spacing}"`;
  if (opacity !== null) extra += ` fill-opacity="${opacity}"`;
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

async function fetchOwnedRepos(token) {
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
      // Fallback to public API when using default repo-scoped GITHUB_TOKEN.
    }
  }

  const publicRepos = await api(
    `/users/${encodeURIComponent(OWNER)}/repos?per_page=100&type=owner`,
    token,
  );
  return { repos: publicRepos, hasPrivateAccess: false };
}

async function fetchContributionsGraphQL(token) {
  const query = `query($login:String!) {
    user(login:$login) {
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }`;
  const result = await api("/graphql", token, {
    query,
    variables: { login: OWNER },
  });
  if (result.errors) {
    throw new Error("GitHub GraphQL contribution query failed");
  }
  return result.data.user.contributionsCollection;
}

async function fetchContributionsFallback() {
  const res = await fetch(
    `https://github.com/users/${encodeURIComponent(OWNER)}/contributions`,
    { headers: { "User-Agent": "Mr-Gamiya-liquid-glass" } },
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
  if (currentWeek.length > 0) weeks.push({ contributionDays: currentWeek });
  if (total === 0) total = [...dayMap.values()].reduce((a, b) => a + b, 0);

  return {
    totalCommitContributions: total,
    totalPullRequestContributions: 0,
    totalIssueContributions: 0,
    totalPullRequestReviewContributions: 0,
    restrictedContributionsCount: 0,
    contributionCalendar: { totalContributions: total, weeks },
  };
}

function computeActivityMetrics(collection) {
  const cal = collection.contributionCalendar;
  const days = cal.weeks.flatMap((w) => w.contributionDays);
  const counts = new Map(days.map((d) => [d.date, d.contributionCount]));
  const sortedDates = [...counts.keys()].sort();

  let activeDays = 0;
  let longest = 0;
  let run = 0;
  let peakDay = 0;
  const dayOfWeekTotals = [0, 0, 0, 0, 0, 0, 0]; // Sun..Sat
  for (const ds of sortedDates) {
    const c = counts.get(ds) || 0;
    const dow = new Date(`${ds}T00:00:00Z`).getUTCDay();
    dayOfWeekTotals[dow] += c;
    if (c > peakDay) peakDay = c;
    if (c > 0) {
      activeDays += 1;
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }

  const last30 = [];
  const todayUtc = new Date();
  const baseUtc = new Date(
    Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), todayUtc.getUTCDate()),
  );
  const isoFmt = (d) => d.toISOString().slice(0, 10);
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(baseUtc);
    d.setUTCDate(baseUtc.getUTCDate() - i);
    const key = isoFmt(d);
    last30.push({ date: key, count: counts.get(key) || 0 });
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

  const commits =
    (collection.totalCommitContributions || 0) +
    (collection.restrictedContributionsCount || 0);
  const prs = collection.totalPullRequestContributions || 0;
  const issues =
    (collection.totalIssueContributions || 0) +
    (collection.totalPullRequestReviewContributions || 0);

  return {
    total: cal.totalContributions,
    commits: commits > 0 ? commits : cal.totalContributions,
    prs,
    issues,
    activeDays,
    currentStreak: current,
    longestStreak: longest,
    peakDay,
    last30,
    dayOfWeekTotals,
  };
}

function iconSvg(kind, x, y, color) {
  const paths = {
    commit: `<circle cx="9" cy="9" r="3" fill="none" stroke="${color}" stroke-width="1.7"/><path d="M2 9h4M12 9h4" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/>`,
    pr: `<circle cx="5" cy="4.5" r="2" fill="none" stroke="${color}" stroke-width="1.6"/><circle cx="5" cy="13.5" r="2" fill="none" stroke="${color}" stroke-width="1.6"/><circle cx="13" cy="13.5" r="2" fill="none" stroke="${color}" stroke-width="1.6"/><path d="M5 6.5v5M13 11.5V7.5a3 3 0 0 0-3-3H9" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`,
    flame: `<path d="M9.6 2.2c.4 2.4-1.4 3.7-2.2 5-.7 1.1-.9 2-.9 2.9 0 2 1.5 3.6 3.5 3.6s3.5-1.6 3.5-3.8c0-2.7-1.7-5.5-3.9-7.7Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    spark: `<path d="M9 2l1.8 4.6L15.5 8.5l-4.7 1.9L9 15l-1.8-4.6L2.5 8.5l4.7-1.9L9 2Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    repo: `<path d="M3.5 4.2A1.5 1.5 0 0 1 5 2.7h8a1.5 1.5 0 0 1 1.5 1.5v10.6a.5.5 0 0 1-.8.4L9 11.5l-4.7 3.7a.5.5 0 0 1-.8-.4V4.2Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    lock: `<rect x="4" y="8" width="10" height="7.5" rx="2" fill="none" stroke="${color}" stroke-width="1.6"/><path d="M6.2 8V6a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="${color}" stroke-width="1.6"/>`,
  };
  return `<g transform="translate(${x},${y})">${paths[kind]}</g>`;
}

function liquidDefs(uid) {
  return `<defs>
  <linearGradient id="tahoe-${uid}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#071024"/>
    <stop offset="50%" stop-color="#0e2046"/>
    <stop offset="100%" stop-color="#08142b"/>
  </linearGradient>
  <radialGradient id="orb1-${uid}" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.62"/>
    <stop offset="60%" stop-color="#1d4ed8" stop-opacity="0.20"/>
    <stop offset="100%" stop-color="#071024" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="orb2-${uid}" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.56"/>
    <stop offset="60%" stop-color="#06b6d4" stop-opacity="0.16"/>
    <stop offset="100%" stop-color="#071024" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="orb3-${uid}" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#818cf8" stop-opacity="0.46"/>
    <stop offset="65%" stop-color="#6366f1" stop-opacity="0.12"/>
    <stop offset="100%" stop-color="#071024" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="orb4-${uid}" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#f472b6" stop-opacity="0.22"/>
    <stop offset="100%" stop-color="#071024" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="glass-${uid}" x1="0" y1="0" x2="0.7" y2="1">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/>
    <stop offset="45%" stop-color="#e0f2fe" stop-opacity="0.07"/>
    <stop offset="100%" stop-color="#ffffff" stop-opacity="0.04"/>
  </linearGradient>
  <linearGradient id="pill-${uid}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
    <stop offset="100%" stop-color="#e0f2fe" stop-opacity="0.05"/>
  </linearGradient>
  <linearGradient id="rim-${uid}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
    <stop offset="30%" stop-color="#bae6fd" stop-opacity="0.32"/>
    <stop offset="68%" stop-color="#c4b5fd" stop-opacity="0.18"/>
    <stop offset="100%" stop-color="#ffffff" stop-opacity="0.44"/>
  </linearGradient>
  <linearGradient id="pillrim-${uid}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.54"/>
    <stop offset="50%" stop-color="#bae6fd" stop-opacity="0.18"/>
    <stop offset="100%" stop-color="#ffffff" stop-opacity="0.30"/>
  </linearGradient>
  <linearGradient id="dome-${uid}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
    <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="sweep-${uid}" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
    <stop offset="50%" stop-color="#ffffff" stop-opacity="0.24"/>
    <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <filter id="shadow-${uid}" x="-10%" y="-10%" width="120%" height="130%">
    <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#020617" flood-opacity="0.46"/>
  </filter>
</defs>`;
}

function renderBentoDashboard(user, summary, totals, metrics) {
  const ranking = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const totalBytes = ranking.reduce((sum, [, v]) => sum + v, 0) || 1;
  const langCount = Object.keys(totals).length;
  const fallbackPalette = [SKY, AMBER, MINT, CORAL, INDIGO, "#f472b6", "#fb923c", "#67e8f9"];

  // Glossy Donut Chart inside Bottom Liquid Glass Card
  const cx = 132;
  const cy = 320;
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  const donutSlices = [];
  ranking.forEach(([name, amount], idx) => {
    const frac = amount / totalBytes;
    const rawLen = frac * circ;
    const segLen = Math.max(2.4, rawLen - 3.4);
    const color = LANG_COLORS[name] || fallbackPalette[idx % fallbackPalette.length];
    donutSlices.push(
      `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="14" stroke-dasharray="${segLen.toFixed(2)} ${(circ - segLen).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"/>`,
    );
    offset += rawLen;
  });

  // Frosted Glass Language Capsules (2 columns)
  const langRows = [];
  ranking.forEach(([name, amount], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 248 + col * 308;
    const y = 260 + row * 35;
    const pct = (amount / totalBytes) * 100;
    const pctText = pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
    const color = LANG_COLORS[name] || fallbackPalette[idx % fallbackPalette.length];
    const barW = Math.max(6, Math.round((amount / totalBytes) * 124));
    langRows.push(
      `<rect x="${x}" y="${y}" width="292" height="28" rx="14" fill="url(#pill-bd)" stroke="url(#pillrim-bd)" stroke-width="0.9"/>`,
      `<circle cx="${x + 16}" cy="${y + 14}" r="4.5" fill="${color}"/>`,
      label(x + 29, y + 18, name, { size: 12, color: WHITE, weight: 600 }),
      `<rect x="${x + 114}" y="${y + 10.5}" width="124" height="7" rx="3.5" fill="#ffffff" fill-opacity="0.14"/>`,
      `<rect x="${x + 114}" y="${y + 10.5}" width="${barW}" height="7" rx="3.5" fill="${color}"/>`,
      label(x + 280, y + 18, pctText, { size: 11.2, color: FROST_TEXT, opacity: 0.85, weight: 600, anchor: "end", mono: true }),
    );
  });

  const scopePill = summary.hasPrivateAccess ? "Public + Private" : "Public Sync";
  const repoSub = summary.privateTotal > 0
    ? `${summary.publicTotal} public · ${summary.privateTotal} private`
    : `${summary.ownTotal} original builds`;

  const commitPills = [
    ["Commits", String(metrics.commits), "commit", SKY],
    ["Pull Reqs", String(metrics.prs), "pr", INDIGO],
    ["Issues & Rev", String(metrics.issues), "spark", CORAL],
    ["Max Streak", `${metrics.longestStreak}d`, "flame", MINT],
  ];

  const commitPillSvg = [];
  commitPills.forEach(([title, val, icon, accent], idx) => {
    const px = 42 + idx * 124;
    commitPillSvg.push(
      `<rect x="${px}" y="118" width="114" height="64" rx="16" fill="url(#pill-bd)" stroke="url(#pillrim-bd)" stroke-width="1"/>`,
      iconSvg(icon, px + 88, 128, accent),
      label(px + 14, 150, val, { size: 18, color: WHITE, weight: 700 }),
      label(px + 14, 169, title, { size: 10.5, color: FROST_MUTED, opacity: 0.82, weight: 600 }),
    );
  });

  const totalLabelX = 42 + String(metrics.total).length * 26 + 14;
  const repoLabelX = 580 + String(summary.allTotal).length * 26 + 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="434" viewBox="0 0 900 434" role="img" aria-label="Apple Liquid Glass Bento Dashboard for Mr-Gamiya">
${liquidDefs("bd")}
<clipPath id="outer-bd"><rect x="4" y="4" width="892" height="426" rx="28"/></clipPath>
<clipPath id="tl-bd"><rect x="24" y="24" width="522" height="176" rx="22"/></clipPath>
<clipPath id="tr-bd"><rect x="562" y="24" width="314" height="176" rx="22"/></clipPath>
<clipPath id="bt-bd"><rect x="24" y="216" width="852" height="194" rx="22"/></clipPath>

<!-- Tahoe Refractive Wallpaper Frame with Living Drifting Liquid Orbs -->
<rect x="4" y="4" width="892" height="426" rx="28" fill="url(#tahoe-bd)" stroke="url(#rim-bd)" stroke-opacity="0.54" stroke-width="1.4"/>
<g clip-path="url(#outer-bd)">
  <circle cx="170" cy="110" r="260" fill="url(#orb1-bd)">
    <animate attributeName="cx" values="140;280;140" dur="14s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
    <animate attributeName="cy" values="90;160;90" dur="11s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
  <circle cx="770" cy="120" r="240" fill="url(#orb2-bd)">
    <animate attributeName="cx" values="790;640;790" dur="15s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
    <animate attributeName="cy" values="100;190;100" dur="12s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
  <circle cx="480" cy="370" r="280" fill="url(#orb3-bd)">
    <animate attributeName="cx" values="400;580;400" dur="16s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
  <circle cx="140" cy="360" r="190" fill="url(#orb4-bd)">
    <animate attributeName="cy" values="370;280;370" dur="13s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
</g>

<!-- TOP-LEFT LIQUID GLASS TILE: Contributions & Commits -->
<g filter="url(#shadow-bd)">
  <rect x="24" y="24" width="522" height="176" rx="22" fill="url(#glass-bd)" stroke="url(#rim-bd)" stroke-width="1.3"/>
</g>
<g clip-path="url(#tl-bd)">
  <ellipse cx="285" cy="14" rx="310" ry="54" fill="url(#dome-bd)"/>
  <rect x="-180" y="20" width="150" height="190" fill="url(#sweep-bd)" transform="skewX(-20)">
    <animate attributeName="x" values="-180;760" dur="8s" repeatCount="indefinite"/>
  </rect>
</g>
${label(42, 52, "Contributions & Commits", { size: 13.5, color: FROST_TEXT, opacity: 0.9, weight: 700 })}
<rect x="386" y="34" width="142" height="26" rx="13" fill="url(#pill-bd)" stroke="url(#pillrim-bd)" stroke-width="0.9"/>
<circle cx="402" cy="47" r="4" fill="none" stroke="${MINT}" stroke-width="1.4">
  <animate attributeName="r" values="4;9;4" dur="2.6s" repeatCount="indefinite"/>
  <animate attributeName="opacity" values="0.85;0;0.85" dur="2.6s" repeatCount="indefinite"/>
</circle>
<circle cx="402" cy="47" r="3.6" fill="${MINT}"/>
${label(414, 51, scopePill, { size: 10.5, color: WHITE, weight: 600 })}
${label(42, 100, String(metrics.total), { size: 42, color: WHITE, weight: 800 })}
${label(totalLabelX, 85, "past-year contributions", { size: 13.5, color: WHITE, weight: 600 })}
${label(totalLabelX, 104, `${metrics.activeDays} active days · peak ${metrics.peakDay}/day`, { size: 11.2, color: ICE, opacity: 0.85, weight: 500 })}
${commitPillSvg.join("\n")}

<!-- TOP-RIGHT LIQUID GLASS TILE: Repositories & Impact -->
<g filter="url(#shadow-bd)">
  <rect x="562" y="24" width="314" height="176" rx="22" fill="url(#glass-bd)" stroke="url(#rim-bd)" stroke-width="1.3"/>
</g>
<g clip-path="url(#tr-bd)">
  <ellipse cx="719" cy="14" rx="200" ry="52" fill="url(#dome-bd)"/>
  <rect x="400" y="20" width="130" height="190" fill="url(#sweep-bd)" transform="skewX(-20)">
    <animate attributeName="x" values="400;1060" dur="8s" begin="1.4s" repeatCount="indefinite"/>
  </rect>
</g>
${label(580, 52, "Repositories & Impact", { size: 13.5, color: FROST_TEXT, opacity: 0.9, weight: 700 })}
${iconSvg("repo", 840, 38, ICE)}
${label(580, 100, String(summary.allTotal), { size: 42, color: WHITE, weight: 800 })}
${label(repoLabelX, 85, "owned repos", { size: 13.5, color: WHITE, weight: 600 })}
${label(repoLabelX, 104, repoSub, { size: 11.2, color: ICE, opacity: 0.88, weight: 600 })}

<rect x="580" y="118" width="86" height="64" rx="16" fill="url(#pill-bd)" stroke="url(#pillrim-bd)" stroke-width="1"/>
${label(594, 150, String(summary.stars), { size: 20, color: WHITE, weight: 700 })}
${label(594, 169, "Stars", { size: 10.5, color: FROST_MUTED, opacity: 0.82, weight: 600 })}

<rect x="676" y="118" width="86" height="64" rx="16" fill="url(#pill-bd)" stroke="url(#pillrim-bd)" stroke-width="1"/>
${label(690, 150, String(user.followers), { size: 20, color: WHITE, weight: 700 })}
${label(690, 169, "Followers", { size: 10.5, color: FROST_MUTED, opacity: 0.82, weight: 600 })}

<rect x="772" y="118" width="86" height="64" rx="16" fill="url(#pill-bd)" stroke="url(#pillrim-bd)" stroke-width="1"/>
${label(786, 150, String(langCount), { size: 20, color: WHITE, weight: 700 })}
${label(786, 169, "Langs", { size: 10.5, color: FROST_MUTED, opacity: 0.82, weight: 600 })}

<!-- BOTTOM LIQUID GLASS TILE: Code DNA Donut + Languages -->
<g filter="url(#shadow-bd)">
  <rect x="24" y="216" width="852" height="194" rx="22" fill="url(#glass-bd)" stroke="url(#rim-bd)" stroke-width="1.3"/>
</g>
<g clip-path="url(#bt-bd)">
  <ellipse cx="450" cy="204" rx="480" ry="56" fill="url(#dome-bd)"/>
  <rect x="-200" y="210" width="170" height="210" fill="url(#sweep-bd)" transform="skewX(-20)">
    <animate attributeName="x" values="-200;1120" dur="9.5s" begin="2.5s" repeatCount="indefinite"/>
  </rect>
</g>
${label(42, 244, "Code DNA · Top Languages", { size: 13.5, color: FROST_TEXT, opacity: 0.9, weight: 700 })}
${label(856, 244, summary.hasPrivateAccess ? "Public + Private · Zero code leak" : "Public original repositories", { size: 11, color: ICE, opacity: 0.72, weight: 500, anchor: "end" })}

<!-- Crystal Glass Donut Ring with Orbiting Specular Halo -->
<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#ffffff" fill-opacity="0.06" stroke="#ffffff" stroke-opacity="0.16" stroke-width="14"/>
<g transform="rotate(-90 ${cx} ${cy})">
  ${donutSlices.join("\n  ")}
</g>
<circle cx="${cx}" cy="${cy}" r="${radius + 9}" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="48 340" stroke-linecap="round">
  <animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="10s" repeatCount="indefinite"/>
</circle>
<circle cx="${cx}" cy="${cy}" r="${radius - 9}" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1"/>
${label(cx, cy + 5, String(langCount), { size: 28, color: WHITE, weight: 800, anchor: "middle" })}
${label(cx, cy + 21, "LANGUAGES", { size: 9.2, color: ICE, opacity: 0.85, weight: 700, anchor: "middle", spacing: 0.9 })}

<!-- Frosted Language Capsules -->
${langRows.join("\n")}
</svg>`;
}

function smoothSparklinePath(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function renderMomentum(metrics, hasPrivateAccess) {
  const series = metrics.last30 || [];
  const total30 = series.reduce((sum, d) => sum + d.count, 0);
  const max30 = Math.max(1, ...series.map((d) => d.count));

  // Sparkline geometry inside left Liquid Glass card (x: 46..556, y: 74..152)
  const x0 = 46;
  const x1 = 556;
  const yTop = 76;
  const yBot = 152;
  const stepX = series.length > 1 ? (x1 - x0) / (series.length - 1) : 1;

  const pts = series.map((item, idx) => {
    const x = x0 + idx * stepX;
    const norm = item.count / max30;
    const y = yBot - norm * (yBot - yTop);
    return { x, y, count: item.count, date: item.date };
  });

  const linePath = smoothSparklinePath(pts);
  const areaPath = pts.length
    ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${yBot} L ${pts[0].x.toFixed(1)} ${yBot} Z`
    : "";

  let peakPt = pts[pts.length - 1] || { x: x1, y: yBot, count: 0 };
  for (const p of pts) {
    if (p.count >= peakPt.count && p.count > 0) peakPt = p;
  }
  const latestPt = pts[pts.length - 1] || { x: x1, y: yBot, count: 0 };

  // Weekly rhythm bars inside right Liquid Glass card (Sun..Sat)
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const fullDayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dow = metrics.dayOfWeekTotals || [0, 0, 0, 0, 0, 0, 0];
  const maxDow = Math.max(1, ...dow);
  const bestDowIdx = dow.indexOf(Math.max(...dow));
  const bestDayLabel = fullDayNames[bestDowIdx];

  const barSvg = [];
  dow.forEach((val, idx) => {
    const bx = 612 + idx * 36;
    const maxH = 66;
    const bh = Math.max(8, Math.round((val / maxDow) * maxH));
    const by = 148 - bh;
    const isPeak = idx === bestDowIdx && val > 0;
    const fill = isPeak ? "url(#waveStroke-mo)" : "#ffffff";
    const fillOp = isPeak ? "0.95" : "0.28";
    barSvg.push(
      `<rect x="${bx}" y="${148 - maxH}" width="18" height="${maxH}" rx="9" fill="#ffffff" fill-opacity="0.08"/>`,
      `<rect x="${bx}" y="${by}" width="18" height="${bh}" rx="9" fill="${fill}" fill-opacity="${fillOp}"/>`,
      label(bx + 9, 168, dayNames[idx], {
        size: 9.8,
        color: isPeak ? WHITE : FROST_MUTED,
        opacity: isPeak ? 1 : 0.72,
        weight: isPeak ? 700 : 500,
        anchor: "middle",
      }),
    );
  });

  const startDate = series[0]?.date ? series[0].date.slice(5) : "30d ago";
  const midDate = series[15]?.date ? series[15].date.slice(5) : "15d ago";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="212" viewBox="0 0 900 212" role="img" aria-label="30-Day Activity Wave and Weekly Rhythm for Mr-Gamiya">
${liquidDefs("mo")}
<defs>
  <linearGradient id="waveStroke-mo" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#38bdf8"/>
    <stop offset="50%" stop-color="#e0f2fe"/>
    <stop offset="100%" stop-color="#818cf8"/>
  </linearGradient>
  <linearGradient id="waveFill-mo" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>
    <stop offset="70%" stop-color="#6366f1" stop-opacity="0.12"/>
    <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
  </linearGradient>
</defs>
<clipPath id="outer-mo"><rect x="4" y="4" width="892" height="204" rx="28"/></clipPath>
<clipPath id="left-mo"><rect x="24" y="22" width="554" height="168" rx="22"/></clipPath>
<clipPath id="right-mo"><rect x="594" y="22" width="282" height="168" rx="22"/></clipPath>

<!-- Refractive Liquid Backdrop -->
<rect x="4" y="4" width="892" height="204" rx="28" fill="url(#tahoe-mo)" stroke="url(#rim-mo)" stroke-opacity="0.54" stroke-width="1.4"/>
<g clip-path="url(#outer-mo)">
  <circle cx="220" cy="120" r="240" fill="url(#orb2-mo)">
    <animate attributeName="cx" values="180;340;180" dur="14s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
  <circle cx="740" cy="90" r="210" fill="url(#orb3-mo)">
    <animate attributeName="cx" values="760;620;760" dur="15s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
</g>

<!-- LEFT LIQUID GLASS CARD: 30-Day Activity Sparkline Wave -->
<g filter="url(#shadow-mo)">
  <rect x="24" y="22" width="554" height="168" rx="22" fill="url(#glass-mo)" stroke="url(#rim-mo)" stroke-width="1.3"/>
</g>
<g clip-path="url(#left-mo)">
  <ellipse cx="301" cy="12" rx="320" ry="50" fill="url(#dome-mo)"/>
  <rect x="-180" y="18" width="140" height="180" fill="url(#sweep-mo)" transform="skewX(-20)">
    <animate attributeName="x" values="-180;740" dur="8.5s" repeatCount="indefinite"/>
  </rect>
</g>
${label(44, 49, "30-Day Activity Wave", { size: 13.5, color: WHITE, weight: 700 })}
<rect x="436" y="31" width="124" height="25" rx="12.5" fill="url(#pill-mo)" stroke="url(#pillrim-mo)" stroke-width="0.9"/>
${label(498, 47.5, `${total30} in 30d`, { size: 10.8, color: WHITE, weight: 600, anchor: "middle" })}

<!-- Subtle Frosted Horizontal Guides -->
<path d="M46 76H556M46 114H556M46 152H556" stroke="#ffffff" stroke-opacity="0.10" stroke-width="1" stroke-dasharray="3 5"/>

<!-- Glowing Liquid Wave Area & Stroke -->
<path d="${areaPath}" fill="url(#waveFill-mo)"/>
<path d="${linePath}" fill="none" stroke="url(#waveStroke-mo)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>

<!-- Peak & Live Latest Beacon Dots -->
${peakPt.count > 0 ? `<circle cx="${peakPt.x.toFixed(1)}" cy="${peakPt.y.toFixed(1)}" r="4.5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2"/>` : ""}
<circle cx="${latestPt.x.toFixed(1)}" cy="${latestPt.y.toFixed(1)}" r="4" fill="none" stroke="#34d399" stroke-width="1.5">
  <animate attributeName="r" values="4;10;4" dur="2.6s" repeatCount="indefinite"/>
  <animate attributeName="opacity" values="0.85;0;0.85" dur="2.6s" repeatCount="indefinite"/>
</circle>
<circle cx="${latestPt.x.toFixed(1)}" cy="${latestPt.y.toFixed(1)}" r="3.6" fill="#34d399"/>

<!-- Date Axis -->
${label(46, 174, startDate, { size: 10, color: ICE, opacity: 0.7, weight: 600, mono: true })}
${label(301, 174, midDate, { size: 10, color: ICE, opacity: 0.7, weight: 600, anchor: "middle", mono: true })}
${label(556, 174, hasPrivateAccess ? "Today · Public + Private" : "Today", { size: 10, color: ICE, opacity: 0.85, weight: 600, anchor: "end", mono: true })}

<!-- RIGHT LIQUID GLASS CARD: Weekly Rhythm -->
<g filter="url(#shadow-mo)">
  <rect x="594" y="22" width="282" height="168" rx="22" fill="url(#glass-mo)" stroke="url(#rim-mo)" stroke-width="1.3"/>
</g>
<g clip-path="url(#right-mo)">
  <ellipse cx="735" cy="12" rx="180" ry="48" fill="url(#dome-mo)"/>
  <rect x="440" y="18" width="120" height="180" fill="url(#sweep-mo)" transform="skewX(-20)">
    <animate attributeName="x" values="440;1020" dur="8.5s" begin="1.5s" repeatCount="indefinite"/>
  </rect>
</g>
${label(612, 49, "Weekly Rhythm", { size: 13.5, color: WHITE, weight: 700 })}
${label(858, 49, `Peak: ${bestDayLabel}`, { size: 10.5, color: ICE, opacity: 0.88, weight: 600, anchor: "end" })}
${barSvg.join("\n")}
</svg>`;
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

function renderShowcase(featured, privateTotal) {
  const cols = featured.length >= 3 ? 3 : Math.max(1, featured.length);
  const gap = 16;
  const cardW = Math.floor((852 - gap * (cols - 1)) / cols);
  const cardH = 152;
  const accents = [SKY, INDIGO, MINT, CORAL];

  const privBadgeText = privateTotal > 0
    ? `+${privateTotal} Private Builds (Hidden)`
    : `${featured.length} Public Releases`;
  const privBadgeW = privateTotal > 0 ? 196 : 140;

  const cards = [];
  const clips = [];
  featured.forEach((repo, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 24 + col * (cardW + gap);
    const y = 62 + row * (cardH + 16);

    const meta = CURATED_PROJECTS[repo.name] || {};
    const title = meta.title || repo.name;
    const summaryRaw = meta.summary || repo.description || "Public repository by Mr-Gamiya.";
    const tagText = meta.tag || repo.language || "Project";
    const accent = meta.accent || accents[idx % accents.length];
    const lines = wrapText(summaryRaw, cols === 3 ? 34 : 54, 3);
    const updated = formatMonthYear(repo.updated_at || repo.pushed_at);

    clips.push(`<clipPath id="sc-${idx}"><rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="20"/></clipPath>`);
    cards.push(
      `<g filter="url(#shadow-sc)"><rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="20" fill="url(#glass-sc)" stroke="url(#rim-sc)" stroke-width="1.3"/></g>`,
      `<g clip-path="url(#sc-${idx})"><ellipse cx="${x + cardW / 2}" cy="${y - 8}" rx="${cardW * 0.65}" ry="46" fill="url(#dome-sc)"/><rect x="${x - 140}" y="${y - 10}" width="110" height="${cardH + 20}" fill="url(#sweep-sc)" transform="skewX(-20)"><animate attributeName="x" values="${x - 140};${x + cardW + 140}" dur="7.5s" begin="${(idx * 1.1).toFixed(1)}s" repeatCount="indefinite"/></rect></g>`,
      iconSvg("repo", x + 18, y + 18, accent),
      label(x + 42, y + 32, title, { size: 15, color: WHITE, weight: 700 }),
      ...lines.map((line, li) =>
        label(x + 18, y + 58 + li * 16.5, line, { size: 11.4, color: FROST_TEXT, opacity: 0.82, weight: 500 }),
      ),
      `<path d="M${x + 18} ${y + 114}H${x + cardW - 18}" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1"/>`,
      `<circle cx="${x + 23}" cy="${y + 132}" r="4.5" fill="${accent}"><animate attributeName="opacity" values="0.55;1;0.55" dur="3.2s" begin="${(idx * 0.8).toFixed(1)}s" repeatCount="indefinite"/></circle>`,
      label(x + 34, y + 136, tagText, { size: 11, color: WHITE, weight: 600 }),
      label(x + cardW - 18, y + 136, `★ ${repo.stargazers_count} · ${updated}`, {
        size: 10.5,
        color: ICE,
        opacity: 0.78,
        weight: 600,
        anchor: "end",
        mono: true,
      }),
    );
  });

  const rows = Math.max(1, Math.ceil(featured.length / cols));
  const height = 82 + rows * (cardH + 16) - 8;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}" viewBox="0 0 900 ${height}" role="img" aria-label="Apple Liquid Glass Public Showcase for Mr-Gamiya">
${liquidDefs("sc")}
<clipPath id="outer-sc"><rect x="4" y="4" width="892" height="${height - 8}" rx="28"/></clipPath>
${clips.join("\n")}

<rect x="4" y="4" width="892" height="${height - 8}" rx="28" fill="url(#tahoe-sc)" stroke="url(#rim-sc)" stroke-opacity="0.54" stroke-width="1.4"/>
<g clip-path="url(#outer-sc)">
  <circle cx="150" cy="60" r="220" fill="url(#orb1-sc)">
    <animate attributeName="cx" values="120;280;120" dur="14s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
  <circle cx="760" cy="180" r="230" fill="url(#orb2-sc)">
    <animate attributeName="cx" values="780;610;780" dur="15s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
  <circle cx="450" cy="210" r="200" fill="url(#orb3-sc)">
    <animate attributeName="cy" values="220;130;220" dur="12s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
  </circle>
</g>

${label(28, 41, "Public Showcase", { size: 15, color: WHITE, weight: 700 })}
<rect x="${876 - privBadgeW}" y="22" width="${privBadgeW}" height="28" rx="14" fill="url(#pill-sc)" stroke="url(#pillrim-sc)" stroke-width="1"/>
${privateTotal > 0 ? iconSvg("lock", 876 - privBadgeW + 9, 27, ICE) : ""}
${label(876 - privBadgeW / 2 + (privateTotal > 0 ? 8 : 0), 40, privBadgeText, { size: 10.8, color: WHITE, weight: 600, anchor: "middle" })}
${cards.join("\n")}
</svg>`;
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

  const defaults = ["ts", "js", "py", "html", "css", "powershell", "java", "rust", "cpp", "docker", "dart", "firebase", "git", "github"];
  const uniqueIcons = [];
  for (const slug of [...rankedLangs, ...defaults]) {
    if (!uniqueIcons.includes(slug)) uniqueIcons.push(slug);
  }
  const iconsQuery = uniqueIcons.slice(0, 15).join(",");
  const block = `${startMarker}\n<img src="https://skillicons.dev/icons?i=${iconsQuery}&amp;theme=dark" alt="Auto-detected tech stack across public and private repositories" />\n${endMarker}`;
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

  const collection = token
    ? await fetchContributionsGraphQL(token)
    : await fetchContributionsFallback();
  const metrics = computeActivityMetrics(collection);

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

  save("bento-dashboard.svg", renderBentoDashboard(user, summary, totals, metrics));
  save("momentum.svg", renderMomentum(metrics, summary.hasPrivateAccess));
  save("showcase.svg", renderShowcase(featured, summary.privateTotal));
  syncReadmeTechIcons(totals);

  console.log(
    `Generated 3 Apple Liquid Glass SVGs (${featured.length} public featured, ${summary.privateTotal} private counted anonymously, ${Object.keys(totals).length} langs, ${metrics.total} contributions, ${metrics.commits} commits)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
