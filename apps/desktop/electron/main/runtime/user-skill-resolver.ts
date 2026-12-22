import { isActiveInProject, type UserSkillRecord } from "@pi-desktop/shared";
import type { Logger } from "../logger";
import type { LoadedSkillDocument } from "../skill-document";
import type { RuntimeState } from "./context";
import type { SessionSkillScopes } from "./session-skill-scopes";

export function createUserSkillResolver(
  state: RuntimeState, projects: Map<string, string | null>, logger: Logger, scopes: SessionSkillScopes,
) {
  void projects;
  void scopes;

  async function activeUserSkills(projectPath?: string): Promise<UserSkillRecord[]> {
    if (!state.host?.isAvailable()) return [];
    try {
      const result = await state.host.call<{ skills: UserSkillRecord[] }>("skills.active", {
        projectPath: projectPath ?? null,
      });
      return result.skills ?? [];
    } catch (error) {
      logger.app("plugin", "warn", "skills list failed", { data: String(error) });
      return [];
    }
  }

  /**
   * Capture the binding a launch starts from. Local launches read the current
   * catalog on demand, so the publication is a no-op placeholder kept so the
   * launch and IPC contract stay unchanged.
   */
  function prepareLaunch(_sessionId: string) {
    return (_projectPath: string | undefined, _records: UserSkillRecord[]) => {
      return (_turnId: string) => {};
    };
  }

  async function loadUserSkillBody(
    id: string, projectPath: string | null, _sessionId: string,
  ): Promise<LoadedSkillDocument | null> {
    if (id.includes("/")) return null;
    const host = state.host;
    if (!host) return null;
    const result = await host.call<{
      skill: UserSkillRecord | null;
      body: string | null;
    }>("skills.read", { id, projectPath });
    const skill = result.skill;
    if (!skill || typeof result.body !== "string") return null;
    if (!isActiveInProject(skill, projectPath)) {
      throw new Error(`skill "${id}" is not enabled for this project`);
    }
    return { id: skill.id, name: skill.name, body: result.body, location: skill.path };
  }

  return { activeUserSkills, prepareLaunch, loadUserSkillBody };
}
