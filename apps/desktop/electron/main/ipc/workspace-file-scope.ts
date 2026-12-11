type FileHost = { call<T>(method: string, input?: unknown): Promise<T> };

export async function sessionForFiles(
  getHost: () => FileHost | null,
  sessionId: string,
  getSidecar?: () => FileHost | null,
): Promise<{ projectPath?: string; worktree?: unknown }> {
  const native = sessionId.startsWith("native-pi:");
  const getOwner = native ? getSidecar : getHost;
  const owner = getOwner?.();
  if (!owner) throw Object.assign(new Error("session source unavailable"), { errorCode: "HOST_UNAVAILABLE" });
  const { session } = await owner.call<{ session?: { projectPath?: string; worktree?: unknown } }>(
    native ? "native.session.get" : "session.get", { id: sessionId, messageLimit: 1 },
  );
  if (getOwner?.() !== owner) throw Object.assign(new Error("session source replaced"), { errorCode: "HOST_UNAVAILABLE" });
  if (!session) throw Object.assign(new Error("session not found"), { errorCode: "NOT_FOUND" });
  return session;
}
