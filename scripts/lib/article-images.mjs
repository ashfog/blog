import { lstat, readFile, realpath } from "node:fs/promises";
import path from "node:path";

export const localImagePattern = /^\/images\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/;

export async function validateLocalImage(url, relativePath, root = process.cwd()) {
  const publicRoot = path.join(root, "public");
  if (!localImagePattern.test(url)) throw new Error(`${relativePath}: invalid local article image path ${url}`);
  const filename = path.join(publicRoot, url.slice(1));
  const publicDir = await realpath(publicRoot);
  let info, resolved;
  try {
    info = await lstat(filename);
    resolved = await realpath(filename);
  } catch {
    throw new Error(`${relativePath}: image file does not exist: ${url}`);
  }
  if (!info.isFile() || info.isSymbolicLink() || !resolved.startsWith(publicDir + path.sep)) {
    throw new Error(`${relativePath}: article image must be a regular file inside public: ${url}`);
  }
  const contents = await readFile(filename);
  if (contents.length < 12 || contents.length > 1024 * 1024 || contents.toString("ascii", 0, 4) !== "RIFF" || contents.toString("ascii", 8, 12) !== "WEBP") {
    throw new Error(`${relativePath}: article image must be a WebP file smaller than 1 MiB: ${url}`);
  }
}
