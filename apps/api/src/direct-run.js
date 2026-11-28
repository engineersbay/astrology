import { pathToFileURL } from "node:url";

export function isDirectRun(metaUrl, argv = process.argv) {
  const entry = argv[1];
  if (!entry) return false;
  return metaUrl === pathToFileURL(entry).href;
}
