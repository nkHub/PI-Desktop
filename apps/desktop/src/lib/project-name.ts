import {
  MAX_PROJECT_NAME_CHARS,
  normalizeProjectPath,
} from "./sidebar-preferences";

/**
 * Default display names for the Create project dialog. A local pick is named
 * after its first (primary) folder and a git source after its repository, so a
 * user never has to type a title before Create becomes available. A typed name
 * always wins, and every derived name is cut to the length the name field and
 * the persisted sidebar preference accept.
 */

/** The last segment of a local path, in either slash direction. */
export function folderNameFromPath(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts.at(-1) ?? path.trim();
}

/**
 * Cut a derived name to the character budget the name field enforces. The
 * field counts UTF-16 units in `maxLength` and in its own counter, so the cut
 * happens there too, and a trailing high surrogate is dropped rather than left
 * as half a character. Both downstream checks (the sidebar preference and the
 * host's `chars().count()`) count code points, which such a cut still satisfies.
 */
export function clampProjectName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= MAX_PROJECT_NAME_CHARS) return trimmed;
  const cut = trimmed.slice(0, MAX_PROJECT_NAME_CHARS);
  const last = cut.charCodeAt(cut.length - 1);
  const splitPair = last >= 0xd800 && last <= 0xdbff;
  return splitPair ? cut.slice(0, -1) : cut;
}

/**
 * The name the dialog offers for the current source: the first selected
 * folder, or the parsed repository name for a git checkout.
 */
export function defaultProjectName(input: {
  source: "local" | "git";
  folders: readonly string[];
  repositoryName?: string | null;
}): string {
  const raw =
    input.source === "git"
      ? (input.repositoryName ?? "")
      : folderNameFromPath(input.folders[0] ?? "");
  return clampProjectName(raw);
}

/** A typed name wins; an empty field falls back to the derived default. */
export function resolveProjectName(typed: string, fallback: string): string {
  return typed.trim() || fallback.trim();
}

export type ProjectGroupSaveRename = { path: string; name: string };

/**
 * Renderer-only display names a project-group save must write.
 *
 * A folder that stays inside the group follows the group name. A folder the
 * save detached becomes its own project again: when it still carried a custom
 * display name (usually the old group name) it falls back to its folder name,
 * so two projects never show the same title. Returns normalized paths, primary
 * first.
 */
export function projectGroupSaveRenames(input: {
  previous: { path: string; roots?: readonly { path: string }[] };
  next: { name: string; primaryPath: string; roots: readonly { path: string }[] };
  projectMeta: Record<string, { name?: string }>;
  /** A primary path the host relocated onto the new primary; it no longer exists. */
  relocatedFrom?: string;
}): ProjectGroupSaveRename[] {
  const nextKeys = new Set(
    input.next.roots
      .map((root) => normalizeProjectPath(root.path))
      .filter((key): key is string => Boolean(key)),
  );
  const out: ProjectGroupSaveRename[] = [];
  const seen = new Set<string>();
  const push = (path: string, name: string) => {
    const key = normalizeProjectPath(path);
    const trimmed = name.trim();
    if (!key || !trimmed || seen.has(key)) return;
    seen.add(key);
    out.push({ path: key, name: trimmed });
  };
  push(input.next.primaryPath, input.next.name);
  const previousPaths = [
    input.previous.path,
    ...(input.previous.roots ?? []).map((root) => root.path),
  ];
  const relocatedKey = input.relocatedFrom
    ? normalizeProjectPath(input.relocatedFrom)
    : null;
  for (const path of previousPaths) {
    if (relocatedKey && normalizeProjectPath(path) === relocatedKey) continue;
    const key = normalizeProjectPath(path);
    if (!key) continue;
    if (nextKeys.has(key)) {
      push(path, input.next.name);
    } else if (input.projectMeta[key]?.name) {
      push(path, clampProjectName(folderNameFromPath(key)));
    }
  }
  return out;
}
