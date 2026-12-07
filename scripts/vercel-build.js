const { execSync } = require("child_process");

// Automatically bridge Vercel's Supabase Integration env vars (NEXT_PUBLIC_* / SUPABASE_*)
// into Expo's EXPO_PUBLIC_* build-time variables so Expo Metro inlines them into the web bundle.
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

execSync("npx expo export --platform web", {
  stdio: "inherit",
  env,
});
