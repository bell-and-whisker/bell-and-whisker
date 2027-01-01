import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

function build(base) {
  execFileSync("npm", ["run", "build"], {
    stdio: "inherit",
    env: { ...process.env, GITHUB_PAGES: "true", PAGES_BASE: base },
  });
  const html = readFileSync("dist/index.html", "utf8");
  const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
  if (!html.includes('content="noindex"')) throw new Error(`${base}: noindex is missing`);
  if (manifest.start_url !== "./" || manifest.scope !== "./") {
    throw new Error(`${base}: manifest start_url and scope must stay relative`);
  }
  if (base === "/") {
    if (!html.includes('src="/assets/') && !html.includes('href="/assets/') && !html.includes('href="/manifest.webmanifest"')) {
      throw new Error("root build did not emit root asset URLs");
    }
  } else if (!html.includes("/bell-and-whisker/")) {
    throw new Error("project build did not emit the /bell-and-whisker/ base");
  }
  if (existsSync("dist/CNAME") || existsSync("CNAME") || existsSync("public/CNAME")) {
    throw new Error("a CNAME file is present before the custom domain is activated");
  }
}

build("/bell-and-whisker/");
build("/");
execFileSync("npm", ["run", "build"], { stdio: "inherit", env: { ...process.env, GITHUB_PAGES: "", PAGES_BASE: "" } });
console.log("Pages base builds passed for /bell-and-whisker/ and /.");
