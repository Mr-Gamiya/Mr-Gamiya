/**
 * Aurora Midnight Glass — Bento GitHub Profile Generator
 *
 * Pulls live commits, contributions, PRs, issues, repo counts, and coding
 * languages across ALL owned repositories (public + private when PROFILE_TOKEN
 * is configured) while strictly preventing any private repo name, description,
 * URL, or code from ever being exposed.
 */

import fs from "node:fs";
import path from "node:path";

const OWNER = "Mr-Gamiya";
const OUT = path.join("assets", "generated");
const README_PATH = "README.md";

// Aurora Midnight Glass Palette
const BG_1 = "#0b1021";
const BG_2 = "#111830";
const CARD = "#131c35";
const CARD_INNER = "#0d1428";
const BORDER = "#263354";
const BORDER_SOFT = "#1f2a47";
const CYAN = "#22d3ee";
const VIOLET = "#a855f7";
const INDIGO = "#6366f1";
const ROSE = "#f43f5e";
const EMERALD = "#10b981";
const AMBER = "#fbbf24";
const TEXT = "#f8fafc";
const MUTED = "#94a3b8";
const SUBTLE = "#64748b";

const LANG_COLORS = {
  TypeScript: "#38bdf8",
  JavaScript: "#facc15",
  Python: "#10b981",
  HTML: "#fb7185",
  CSS: "#a855f7",
  SCSS: "#ec4899",
  PowerShell: "#22d3ee",
  Rust: "#fb923c",
  Java: "#f97316",
  "C++": "#f43f5e",
  "C#": "#c084fc",
  C: "#94a3b8",
  Dart: "#06b6d4",
  Go: "#2dd4bf",
  Kotlin: "#8b5cf6",
  PHP: "#818cf8",
  Shell: "#4ade80",
  Dockerfile: "#60a5fa",
  Batchfile: "#64748b",
  Vue: "#34d399",
  Svelte: "#ff6b35",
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
    accent: CYAN,
  },
  "MC-Cheat-detector": {
    title: "Minecraft Cheat Scanner",
    summary:
      "Portable, read-only local scanner for Minecraft Java profiles, mods, and runtime checks.",
    tag: "PowerShell · Rust",
    accent: VIOLET,
  },
  "Aurora-MD-V1": {
    title: "Aurora-MD-V1",
    summary:
      "Aurora MD WhatsApp bot — lightweight messaging automation and modular command assistant.",
    tag: "WhatsApp Bot",
    accent: ROSE,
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
    "User-Agent": "Mr-Gamiya-aurora-bento",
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
    { headers: { "User-Agent": "Mr-Gamiya-aurora-bento" } },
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
  for (const ds of sortedDates) {
    const c = counts.get(ds) || 0;
    if (c > peakDay) peakDay = c;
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
  };
}

function iconSvg(kind, x, y, color) {
  const paths = {
    commit: `<circle cx="9" cy="9" r="3" fill="none" stroke="${color}" stroke-width="1.6"/><path d="M2 9h4M12 9h4" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`,
    pr: `<circle cx="5" cy="4.5" r="2" fill="none" stroke="${color}" stroke-width="1.5"/><circle cx="5" cy="13.5" r="2" fill="none" stroke="${color}" stroke-width="1.5"/><circle cx="13" cy="13.5" r="2" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M5 6.5v5M13 11.5V7.5a3 3 0 0 0-3-3H9" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round"/>`,
    flame: `<path d="M9.6 2.2c.4 2.4-1.4 3.7-2.2 5-.7 1.1-.9 2-.9 2.9 0 2 1.5 3.6 3.5 3.6s3.5-1.6 3.5-3.8c0-2.7-1.7-5.5-3.9-7.7Z" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>`,
    spark: `<path d="M9 2l1.8 4.6L15.5 8.5l-4.7 1.9L9 15l-1.8-4.6L2.5 8.5l4.7-1.9L9 2Z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`,
    repo: `<path d="M3.5 4.2A1.5 1.5 0 0 1 5 2.7h8a1.5 1.5 0 0 1 1.5 1.5v10.6a.5.5 0 0 1-.8.4L9 11.5l-4.7 3.7a.5.5 0 0 1-.8-.4V4.2Z" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`,
    lock: `<rect x="4" y="8" width="10" height="7.5" rx="2" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M6.2 8V6a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="${color}" stroke-width="1.5"/>`,
  };
  return `<g transform="translate(${x},${y})">${paths[kind]}</g>`;
}

function renderBentoDashboard(user, summary, totals, metrics) {
  const ranking = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const totalBytes = ranking.reduce((sum, [, v]) => sum + v, 0) || 1;
  const langCount = Object.keys(totals).length;
  const fallbackPalette = [CYAN, AMBER, EMERALD, ROSE, VIOLET, INDIGO, "#fb923c", "#60a5fa"];

  // Donut Chart (left side of bottom Bento card)
  const cx = 132;
  const cy = 312;
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  const donutSlices = [];
  ranking.forEach(([name, amount], idx) => {
    const frac = amount / totalBytes;
    const rawLen = frac * circ;
    const segLen = Math.max(2.2, rawLen - 3.2);
    const color = LANG_COLORS[name] || fallbackPalette[idx % fallbackPalette.length];
    donutSlices.push(
      `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="14" stroke-dasharray="${segLen.toFixed(2)} ${(circ - segLen).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"/>`,
    );
    offset += rawLen;
  });

  // Language 2-column bars on right side of bottom Bento card
  const langRows = [];
  ranking.forEach(([name, amount], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 250 + col * 308;
    const y = 254 + row * 34;
    const pct = (amount / totalBytes) * 100;
    const pctText = pct < 10 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
    const color = LANG_COLORS[name] || fallbackPalette[idx % fallbackPalette.length];
    const barW = Math.max(5, Math.round((amount / totalBytes) * 130));
    langRows.push(
      `<rect x="${x}" y="${y}" width="292" height="27" rx="8" fill="${CARD_INNER}" stroke="${BORDER_SOFT}"/>`,
      `<circle cx="${x + 15}" cy="${y + 13.5}" r="4.2" fill="${color}"/>`,
      label(x + 28, y + 17.5, name, { size: 12, color: TEXT, weight: 600 }),
      `<rect x="${x + 114}" y="${y + 10.5}" width="126" height="6" rx="3" fill="#18223d"/>`,
      `<rect x="${x + 114}" y="${y + 10.5}" width="${barW}" height="6" rx="3" fill="${color}"/>`,
      label(x + 280, y + 17.5, pctText, { size: 11.2, color: MUTED, weight: 600, anchor: "end", mono: true }),
    );
  });

  const scopePill = summary.hasPrivateAccess ? "PUBLIC + PRIVATE SYNC" : "PUBLIC SYNC";
  const repoSub = summary.privateTotal > 0
    ? `${summary.publicTotal} public · ${summary.privateTotal} private`
    : `${summary.ownTotal} original builds`;

  const commitPills = [
    ["COMMITS", String(metrics.commits), "commit", CYAN],
    ["PULL REQS", String(metrics.prs), "pr", VIOLET],
    ["ISSUES / REV", String(metrics.issues), "spark", ROSE],
    ["STREAK", `${metrics.longestStreak}d max`, "flame", EMERALD],
  ];

  const commitPillSvg = [];
  commitPills.forEach(([title, val, icon, accent], idx) => {
    const px = 42 + idx * 124;
    commitPillSvg.push(
      `<rect x="${px}" y="114" width="114" height="62" rx="12" fill="${CARD_INNER}" stroke="${BORDER_SOFT}"/>`,
      `<rect x="${px + 12}" y="114" width="32" height="2.5" rx="1.2" fill="${accent}"/>`,
      iconSvg(icon, px + 88, 124, accent),
      label(px + 12, 146, val, { size: 17, color: TEXT, weight: 800 }),
      label(px + 12, 165, title, { size: 9.2, color: MUTED, weight: 700, spacing: 0.7 }),
    );
  });

  const totalLabelX = 42 + String(metrics.total).length * 26 + 14;
  const repoLabelX = 580 + String(summary.allTotal).length * 26 + 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="422" viewBox="0 0 900 422" role="img" aria-label="Aurora Bento GitHub Dashboard for Mr-Gamiya">
<defs>
  <linearGradient id="bg-bento" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="${BG_1}"/>
    <stop offset="100%" stop-color="${BG_2}"/>
  </linearGradient>
  <linearGradient id="aurora-bar" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${CYAN}"/>
    <stop offset="50%" stop-color="${VIOLET}"/>
    <stop offset="100%" stop-color="${ROSE}"/>
  </linearGradient>
  <linearGradient id="hero-num" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#ffffff"/>
    <stop offset="55%" stop-color="#a5f3fc"/>
    <stop offset="100%" stop-color="#d8b4fe"/>
  </linearGradient>
  <radialGradient id="glow-tl" cx="20%" cy="15%" r="55%">
    <stop offset="0%" stop-color="${INDIGO}" stop-opacity="0.22"/>
    <stop offset="100%" stop-color="${BG_1}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glow-br" cx="85%" cy="85%" r="55%">
    <stop offset="0%" stop-color="${ROSE}" stop-opacity="0.16"/>
    <stop offset="100%" stop-color="${BG_1}" stop-opacity="0"/>
  </radialGradient>
  <clipPath id="bento-clip"><rect x="2" y="2" width="896" height="418" rx="22"/></clipPath>
</defs>

<rect x="2" y="2" width="896" height="418" rx="22" fill="url(#bg-bento)" stroke="${BORDER}" stroke-width="1.5"/>
<g clip-path="url(#bento-clip)">
  <rect x="2" y="2" width="896" height="418" fill="url(#glow-tl)"/>
  <rect x="2" y="2" width="896" height="418" fill="url(#glow-br)"/>
  <rect x="2" y="2" width="896" height="3" fill="url(#aurora-bar)"/>
</g>

<!-- TOP-LEFT BENTO CARD: Commits & Contributions -->
<rect x="24" y="24" width="522" height="170" rx="16" fill="${CARD}" stroke="${BORDER}" stroke-width="1.2"/>
${label(42, 50, "CONTRIBUTIONS & COMMITS", { size: 11.5, color: CYAN, weight: 700, spacing: 1.4 })}
<rect x="366" y="34" width="162" height="22" rx="11" fill="${CARD_INNER}" stroke="${EMERALD}" stroke-opacity="0.45"/>
<circle cx="380" cy="45" r="3.5" fill="${EMERALD}"><animate attributeName="opacity" values="0.35;1;0.35" dur="2.2s" repeatCount="indefinite"/></circle>
${label(390, 48.5, scopePill, { size: 9.2, color: "#a7f3d0", weight: 700, mono: true })}
<text x="42" y="96" fill="url(#hero-num)" font-family="Segoe UI,-apple-system,Arial,sans-serif" font-size="42" font-weight="900">${esc(metrics.total)}</text>
${label(totalLabelX, 82, "contributions in the past year", { size: 13, color: TEXT, weight: 600 })}
${label(totalLabelX, 100, `${metrics.activeDays} active days  ·  peak: ${metrics.peakDay}/day`, { size: 11, color: MUTED, weight: 500, mono: true })}
${commitPillSvg.join("\n")}

<!-- TOP-RIGHT BENTO CARD: Repos & Impact -->
<rect x="562" y="24" width="314" height="170" rx="16" fill="${CARD}" stroke="${BORDER}" stroke-width="1.2"/>
${label(580, 50, "REPOSITORIES & IMPACT", { size: 11.5, color: VIOLET, weight: 700, spacing: 1.4 })}
${iconSvg("repo", 840, 36, VIOLET)}
<text x="580" y="96" fill="url(#hero-num)" font-family="Segoe UI,-apple-system,Arial,sans-serif" font-size="42" font-weight="900">${esc(summary.allTotal)}</text>
${label(repoLabelX, 82, "owned repos", { size: 13.5, color: TEXT, weight: 600 })}
${label(repoLabelX, 100, repoSub, { size: 11, color: "#c4b5fd", weight: 600, mono: true })}

<rect x="580" y="114" width="86" height="62" rx="12" fill="${CARD_INNER}" stroke="${BORDER_SOFT}"/>
<rect x="592" y="114" width="28" height="2.5" rx="1.2" fill="${AMBER}"/>
${label(592, 146, String(summary.stars), { size: 19, color: TEXT, weight: 800 })}
${label(592, 165, "STARS", { size: 9.2, color: MUTED, weight: 700, spacing: 0.7 })}

<rect x="676" y="114" width="86" height="62" rx="12" fill="${CARD_INNER}" stroke="${BORDER_SOFT}"/>
<rect x="688" y="114" width="28" height="2.5" rx="1.2" fill="${CYAN}"/>
${label(688, 146, String(user.followers), { size: 19, color: TEXT, weight: 800 })}
${label(688, 165, "FOLLOWERS", { size: 9.2, color: MUTED, weight: 700, spacing: 0.7 })}

<rect x="772" y="114" width="86" height="62" rx="12" fill="${CARD_INNER}" stroke="${BORDER_SOFT}"/>
<rect x="784" y="114" width="28" height="2.5" rx="1.2" fill="${ROSE}"/>
${label(784, 146, String(langCount), { size: 19, color: TEXT, weight: 800 })}
${label(784, 165, "LANGS", { size: 9.2, color: MUTED, weight: 700, spacing: 0.7 })}

<!-- BOTTOM BENTO CARD: Code DNA Donut + Top 8 Languages -->
<rect x="24" y="210" width="852" height="190" rx="16" fill="${CARD}" stroke="${BORDER}" stroke-width="1.2"/>
${label(42, 236, "CODE DNA · TOP LANGUAGES", { size: 11.5, color: ROSE, weight: 700, spacing: 1.4 })}
${label(856, 236, summary.hasPrivateAccess ? "AGGREGATED ACROSS PUBLIC & PRIVATE REPOS · ZERO CODE LEAK" : "PUBLIC ORIGINAL REPOS", { size: 9.5, color: SUBTLE, weight: 700, anchor: "end", mono: true })}

<!-- Donut Chart -->
<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#18223d" stroke-width="14"/>
<g transform="rotate(-90 ${cx} ${cy})">
  ${donutSlices.join("\n  ")}
</g>
${label(cx, cy + 4, String(langCount), { size: 28, color: TEXT, weight: 900, anchor: "middle" })}
${label(cx, cy + 21, "LANGUAGES", { size: 9, color: MUTED, weight: 700, anchor: "middle", spacing: 1.0 })}

<!-- Language Breakdown Bars -->
${langRows.join("\n")}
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
  const cardH = 148;
  const accents = [CYAN, VIOLET, ROSE, EMERALD];

  const privBadgeText = privateTotal > 0
    ? `+${privateTotal} PRIVATE BUILDS (HIDDEN)`
    : `${featured.length} PUBLIC RELEASES`;
  const privBadgeW = privateTotal > 0 ? 206 : 148;

  const cards = [];
  featured.forEach((repo, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 24 + col * (cardW + gap);
    const y = 58 + row * (cardH + 16);

    const meta = CURATED_PROJECTS[repo.name] || {};
    const title = meta.title || repo.name;
    const summaryRaw = meta.summary || repo.description || "Public repository by Mr-Gamiya.";
    const tagText = meta.tag || repo.language || "Project";
    const accent = meta.accent || accents[idx % accents.length];
    const lines = wrapText(summaryRaw, cols === 3 ? 34 : 54, 3);
    const updated = formatMonthYear(repo.updated_at || repo.pushed_at);

    cards.push(
      `<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="15" fill="${CARD}" stroke="${BORDER}" stroke-width="1.2"/>`,
      `<rect x="${x + 16}" y="${y}" width="64" height="3" rx="1.5" fill="${accent}"/>`,
      iconSvg("repo", x + 16, y + 18, accent),
      label(x + 40, y + 32, title, { size: 14.5, color: TEXT, weight: 700 }),
      ...lines.map((line, li) =>
        label(x + 16, y + 57 + li * 16.5, line, { size: 11.2, color: MUTED, weight: 500 }),
      ),
      `<path d="M${x + 16} ${y + 112}H${x + cardW - 16}" stroke="${BORDER_SOFT}" stroke-width="1"/>`,
      `<circle cx="${x + 21}" cy="${y + 130}" r="4.5" fill="${accent}"/>`,
      label(x + 32, y + 134, tagText, { size: 10.8, color: TEXT, weight: 600 }),
      label(x + cardW - 16, y + 134, `★ ${repo.stargazers_count} · ${updated}`, {
        size: 10.2,
        color: SUBTLE,
        weight: 600,
        anchor: "end",
        mono: true,
      }),
    );
  });

  const rows = Math.max(1, Math.ceil(featured.length / cols));
  const height = 74 + rows * (cardH + 16) - 8;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}" viewBox="0 0 900 ${height}" role="img" aria-label="Featured public releases by Mr-Gamiya">
<defs>
  <linearGradient id="bg-show" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="${BG_1}"/>
    <stop offset="100%" stop-color="${BG_2}"/>
  </linearGradient>
  <linearGradient id="edge-show" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${CYAN}"/>
    <stop offset="50%" stop-color="${VIOLET}"/>
    <stop offset="100%" stop-color="${ROSE}"/>
  </linearGradient>
  <clipPath id="show-clip"><rect x="2" y="2" width="896" height="${height - 4}" rx="22"/></clipPath>
</defs>
<rect x="2" y="2" width="896" height="${height - 4}" rx="22" fill="url(#bg-show)" stroke="${BORDER}" stroke-width="1.5"/>
<g clip-path="url(#show-clip)">
  <rect x="2" y="2" width="896" height="3" fill="url(#edge-show)"/>
</g>
${label(26, 38, "PUBLIC SHOWCASE", { size: 12.5, color: CYAN, weight: 700, spacing: 1.8 })}
<rect x="${876 - privBadgeW}" y="21" width="${privBadgeW}" height="24" rx="12" fill="${CARD_INNER}" stroke="${VIOLET}" stroke-opacity="0.45"/>
${privateTotal > 0 ? iconSvg("lock", 876 - privBadgeW + 8, 24, "#c4b5fd") : ""}
${label(876 - privBadgeW / 2 + (privateTotal > 0 ? 8 : 0), 36.5, privBadgeText, { size: 9.5, color: "#d8b4fe", weight: 700, anchor: "middle", mono: true })}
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

  // Aggregate language bytes across ALL owned non-fork repos (public + private).
  // Private repo names, descriptions, and code are NEVER logged or emitted.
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
  save("showcase.svg", renderShowcase(featured, summary.privateTotal));
  syncReadmeTechIcons(totals);

  console.log(
    `Generated Aurora Bento SVGs (${featured.length} public featured, ${summary.privateTotal} private counted anonymously, ${Object.keys(totals).length} langs, ${metrics.total} contributions, ${metrics.commits} commits)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
