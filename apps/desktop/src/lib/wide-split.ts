import type { PluginViewMeta } from "@pi-desktop/shared";
import type { AppState } from "../stores/app-state";
import { MAIN_PANE_MIN_WIDTH, WORK_PANEL_MIN_WIDTH } from "./work-panel-resize.ts";

export function canOpenDock(state: Pick<AppState, "activeSessionId" | "sessions">) {
  const id = state.activeSessionId;
  if (!id || id.startsWith("remote:")) return false;
  const session = state.sessions.find(s => s.id === id);
  return !session?.projectPath?.startsWith("remote-project:");
}

/** Both shortcut forms resolve against live grants; never follow a cross-plugin ref. */
export function sidebarDockTarget(views: readonly PluginViewMeta[], entry: PluginViewMeta) {
  const live = views.find(view => view.ref === entry.ref);
  if (live?.placement === "workPanel") return live.sidebarEntry ? live : undefined;
  if (!live?.dockTarget) return;
  return views.find(view => view.placement === "workPanel" &&
    view.pluginId === live.pluginId && view.viewId === live.dockTarget);
}

export function wideSplitTab(state: AppState) {
  if (!state.workPanelOpen || state.page !== "chat") return null;
  const tab = state.workPanelTabs.find(item => item.id === state.activeWorkPanelTabId);
  if (tab?.kind !== "plugin" || !state.pluginViews.some(view => view.ref === tab.resource &&
      view.placement === "workPanel" && view.layout === "wideSplit")) return null;
  return canOpenDock(state) ? tab : null;
}

/** The ordinary dock budget still caps this request during transitions and in narrow windows. */
export function wideSplitWidth(shellWidth: number, manual: number | null) {
  return Math.max(WORK_PANEL_MIN_WIDTH, Math.round(manual ?? shellWidth - MAIN_PANE_MIN_WIDTH));
}
