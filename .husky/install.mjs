// Husky is only needed for local git hooks; skip it in CI/production builds.
if (process.env.NODE_ENV === 'production' || process.env.CI || process.env.VERCEL) {
  process.exit(0);
}

let husky;
try {
  husky = (await import('husky')).default;
} catch {
  process.exit(0);
}
console.log(husky());
