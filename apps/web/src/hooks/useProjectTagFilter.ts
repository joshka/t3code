import {
  collectProjectTags,
  filterGroupsByTags,
  type ProjectTagFilter,
  resolveProjectTagFilter,
  tagsForNewProject,
} from "@t3tools/client-runtime/state/project-tags";

import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { useRouter } from "@tanstack/react-router";

import { composerDraftHasUserContent, DraftId, useComposerDraftStore } from "../composerDraftStore";
import { useThreadSelectionStore } from "../threadSelectionStore";
import { useNewThreadHandler } from "./useHandleNewThread";
import type { SidebarProjectSnapshot } from "../sidebarProjectGrouping";
import { useAllEnvironmentProjectSnapshotsReady } from "../state/entities";
import { useUiStateStore } from "../uiStateStore";

/** The tags open projects carry, and the filter with tags that no longer exist left out. */
export function useProjectTagFilter(groups: ReadonlyArray<SidebarProjectSnapshot>) {
  const stored = useUiStateStore((store) => store.sidebarTagFilter);
  const snapshotsReady = useAllEnvironmentProjectSnapshotsReady();
  const tags = collectProjectTags(groups.filter((group) => !group.archived));
  return { tags, filter: snapshotsReady ? resolveProjectTagFilter(stored, tags) : stored };
}

/** New projects join the context they were added from, or they would be hidden at once. */
export function readNewProjectTags(): ReadonlyArray<string> {
  return tagsForNewProject(useUiStateStore.getState().sidebarTagFilter);
}

/** Switches context. An untouched new-thread page outside it moves to a project inside. */
export function useApplyTagFilter(groups: ReadonlyArray<SidebarProjectSnapshot>) {
  const router = useRouter();
  const handleNewThread = useNewThreadHandler();
  return (filter: ProjectTagFilter) => {
    // A selection made under one filter can hold threads the next one hides.
    useThreadSelectionStore.getState().clearSelection();
    useUiStateStore.getState().setSidebarTagFilter(filter);
    const draftId = /^\/draft\/([^/]+)$/.exec(router.state.location.pathname)?.[1];
    if (filter.length === 0 || draftId === undefined) return;
    const store = useComposerDraftStore.getState();
    const draft = store.getDraftSession(DraftId.make(draftId));
    if (!draft || composerDraftHasUserContent(store.draftsByThreadKey[draftId])) return;
    const inContext = filterGroupsByTags(
      groups.filter((group) => !group.archived),
      filter,
    );
    const target = inContext[0];
    const alreadyInside = inContext.some((group) =>
      group.memberProjectRefs.some(
        (ref) => ref.environmentId === draft.environmentId && ref.projectId === draft.projectId,
      ),
    );
    if (!target || alreadyInside) return;
    void handleNewThread(scopeProjectRef(target.environmentId, target.id), { replace: true });
  };
}
