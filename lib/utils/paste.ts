import {webUtils} from 'electron';

// The quoted paths of files that were copied in Finder, or null for anything else
export default function getPastedPaths(event: ClipboardEvent) {
  const paths = Array.from(event.clipboardData?.files ?? [], (file) => webUtils.getPathForFile(file)).filter(Boolean);
  return paths.length > 0 ? paths.map((path) => `'${path.replace(/'/g, `'\\''`)}'`).join(' ') : null;
}
