import { defineConfig } from "vite";

// GitHub Pages serves project sites at /<repo-name>/, not the domain root,
// so a production build's asset URLs need that prefix - but dev/preview
// should stay at "/" for local testing. Overridable via BASE_PATH for other
// static hosts (Vercel/Netlify serve from the root).
export default defineConfig(({ command }) => ({
  base: command === "build" ? (process.env.BASE_PATH ?? "/myria-eidolon-hunters-web/") : "/",
}));
