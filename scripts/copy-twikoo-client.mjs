import { createRequire } from "node:module";
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

if (process.env.PUBLIC_TWIKOO_ORIGIN?.trim()) {
  const resolve = createRequire(import.meta.url).resolve;
  const packageDir = path.resolve(path.dirname(resolve("twikoo")), "..");
  const target = new URL("../dist/vendor/twikoo/", import.meta.url);
  await mkdir(target, { recursive: true });
  await Promise.all([
    copyFile(path.join(packageDir, "dist/twikoo.min.js"), new URL("twikoo.min.js", target)),
    copyFile(path.join(packageDir, "LICENSE"), new URL("LICENSE", target)),
  ]);
}
