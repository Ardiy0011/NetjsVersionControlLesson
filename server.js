// Custom Next.js server for hosting under IIS + iisnode as a sub-application.
//
// Why a custom server instead of `next start` / standalone `server.js`:
//   iisnode hands the listen target to the app as a NAMED PIPE via
//   process.env.PORT (e.g. \\.\pipe\xxxx). Next's own start scripts do
//   parseInt(process.env.PORT), which turns the pipe into NaN and breaks
//   binding. Here we pass process.env.PORT straight to server.listen().
const { createServer } = require("http");
const next = require("next");

const BASE_PATH = "/sibaapps";
const app = next({ dev: false });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    // Under an IIS virtual application, iisnode may present the URL without
    // the app's base path. Next is configured with basePath, so normalize the
    // incoming URL to always include it (idempotent — safe if already present).
    const url = req.url || "/";
    if (url !== BASE_PATH && !url.startsWith(BASE_PATH + "/")) {
      req.url = BASE_PATH + (url === "/" ? "" : url);
    }
    handle(req, res);
  }).listen(process.env.PORT || 3000);
});
