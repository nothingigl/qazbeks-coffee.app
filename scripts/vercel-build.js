const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

// 1. Bridge Vercel Supabase Integration env vars into Expo's EXPO_PUBLIC_* variables
const supabaseUrl = (
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  ""
).trim();

const supabaseAnonKey = (
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  ""
).trim();

const env = {
  ...process.env,
  EXPO_PUBLIC_SUPABASE_URL: supabaseUrl,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
};

console.log(
  `[vercel-build] Supabase URL: ${supabaseUrl ? "OK" : "MISSING"} | Key: ${
    supabaseAnonKey ? "OK" : "MISSING"
  }`
);

// 2. Run Expo Web export
execSync("npx expo export --platform web", {
  stdio: "inherit",
  env,
});

// 3. Stamp unique build version into dist/sw.js so browsers auto-detect every Vercel deploy
const buildVersion =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) || String(Date.now());
const distSwPath = path.join(__dirname, "..", "dist", "sw.js");
if (fs.existsSync(distSwPath)) {
  const swContent = fs
    .readFileSync(distSwPath, "utf8")
    .replace(/__BUILD_VERSION__/g, buildVersion);
  fs.writeFileSync(distSwPath, swContent, "utf8");
  console.log(`[vercel-build] Stamped Service Worker version: ${buildVersion}`);
}

// 4. Inject mobile-first viewport + full-screen iOS/Android PWA meta tags into dist/index.html
const distIndexPath = path.join(__dirname, "..", "dist", "index.html");
if (fs.existsSync(distIndexPath)) {
  let html = fs.readFileSync(distIndexPath, "utf8");

  html = html.replace('<html lang="en">', '<html lang="ru">');

  html = html.replace(
    /<meta name="viewport"[^>]*>/i,
    '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
  );

  const pwaHeadTags = [
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
    '<meta name="apple-mobile-web-app-title" content="QAZBEK\'S COFFEE" />',
    '<meta name="mobile-web-app-capable" content="yes" />',
    '<link rel="manifest" href="/manifest.json" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
    '<link rel="icon" type="image/png" href="/favicon.png" />',
    "<style>html,body,#root{height:100dvh;min-height:100dvh;width:100%;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}</style>",
  ].join("\n");

  if (!html.includes('name="apple-mobile-web-app-capable"')) {
    html = html.replace("</head>", `${pwaHeadTags}\n</head>`);
  }

  fs.writeFileSync(distIndexPath, html, "utf8");
  console.log("[vercel-build] Injected mobile viewport & PWA meta tags into dist/index.html");
}
