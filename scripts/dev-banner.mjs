/**
 * The `npm run dev` banner.
 *
 * A FILE rather than a `node -e "…"` one-liner in package.json, because npm
 * echoes every script's source before running it. With the URL inside that
 * one-liner, the echoed line read
 *
 *   > node -e "console.log('\n  App … http://localhost:3000/sibaapps\n')"
 *
 * so the address appeared twice — once wrapped in escape sequences and quotes,
 * which terminals happily linkify into a dead `…/sibaapps\n')` link. Keeping the
 * URL out of the command line leaves exactly one copy of it on screen: the one
 * printed below.
 *
 * Nothing is served at http://localhost:3000 itself — every route lives under
 * the /sibaapps basePath (see next.config.ts).
 */
console.log("")
console.log("  App (basePath /sibaapps):  http://localhost:3000/sibaapps")
console.log("")
