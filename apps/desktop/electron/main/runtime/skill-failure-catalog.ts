import type { UserSkillRecord } from "@pi-desktop/shared";
import type { SessionSkillScopes } from "./session-skill-scopes";

type Host = {
  isAvailable(): boolean;
  call<T>(method: string, params?: Record<string, unknown>): Promise<T>;
};

/** User Skills named in a `Skill` tool failure. */
export async function userSkillsForSkillFailure(input: {
  sessionId: string;
  projectPath: string | null;
  skillScopes: Pick<SessionSkillScopes, "get">;
  host: Host | null;
  activeUserSkills: (projectPath: string | undefined) => Promise<UserSkillRecord[]>;
}): Promise<UserSkillRecord[]> {
  void input.sessionId;
  void input.skillScopes;
  void input.host;
  return input.activeUserSkills(input.projectPath ?? undefined);
}
