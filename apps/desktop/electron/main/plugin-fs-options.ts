import type { PluginFsReadOptions } from "@pi-desktop/plugin-sdk";

const failure = (code: string, message: string) => Object.assign(new Error(message), { code });

export function pluginFsReadOptions(value: unknown): PluginFsReadOptions | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw failure("INVALID_ARGUMENT", "workspacePath must be a string");
  return { workspacePath: value };
}

/**
 * `remote-project:` identities survive in stored project groups from earlier
 * builds. Nothing resolves them any more, so plugin file access must fail
 * closed instead of treating the identity as a relative local path.
 */
export function assertLocalPluginRoot(root: string | null): void {
  if (root?.startsWith("remote-project:")) {
    throw failure("UNSUPPORTED", "This file operation does not support remote workspaces");
  }
}
