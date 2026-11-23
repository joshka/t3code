import {
  parseProjectTagInput,
  projectGroupTags,
  collectProjectTags,
} from "@t3tools/client-runtime/state/project-tags";
import { AuthOrchestrationOperateScope } from "@t3tools/contracts";
import { Trash2Icon } from "lucide-react";
import { useGT } from "gt-react";

import { useProjectGroupUpdate } from "../../hooks/useProjectGroupUpdate";
import { useSidebarProjectGroups } from "../../hooks/useSidebarProjectGroups";
import type { SidebarProjectGroupMember } from "../../sidebarProjectGrouping";
import { useEnvironmentsWithScope } from "../../state/session";
import { useUiStateStore } from "../../uiStateStore";
import { TagEditor } from "../TagEditor";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { SettingsRow, SettingsSection } from "./settingsLayout";

export function ProjectTagsSetting({
  members,
  disabled,
}: {
  readonly members: ReadonlyArray<SidebarProjectGroupMember>;
  readonly disabled: boolean;
}) {
  const gt = useGT();
  const { updateProjectGroup, canTagProjectGroup } = useProjectGroupUpdate();
  const knownTags = collectProjectTags(useSidebarProjectGroups());
  const tags = projectGroupTags({ memberProjects: members });
  const readOnly = disabled || !canTagProjectGroup(members);
  const update = (input: { addTags?: ReadonlyArray<string>; removeTags?: ReadonlyArray<string> }) =>
    updateProjectGroup(members, input, gt("Failed to update tags"));
  return (
    <SettingsRow
      id="project-tags"
      title={gt("Tags")}
      description={gt("Contexts this project belongs to. Filter by them in the sidebar.")}
      control={
        <TagEditor
          tags={tags}
          suggestions={knownTags.map(({ tag }) => tag)}
          disabled={readOnly}
          onAdd={async (added) => (await update({ addTags: added }))._tag === "Success"}
          onRemove={(tag) => void update({ removeTags: [tag] })}
        />
      }
    />
  );
}

/** Every tag in use. A tag has no record of its own; it exists while a project carries it. */
export function ProjectTagsOverview() {
  const gt = useGT();
  const groups = useSidebarProjectGroups();
  const { updateProjectGroup, canTagProjectGroup } = useProjectGroupUpdate();
  const tags = collectProjectTags(groups);
  const operable = useEnvironmentsWithScope(
    [...new Set(groups.flatMap((group) => group.memberProjects.map((m) => m.environmentId)))].map(
      (environmentId) => ({ environmentId }),
    ),
    AuthOrchestrationOperateScope,
  );
  if (tags.length === 0) return null;
  const membersTagged = (tag: string) =>
    groups.flatMap((group) => group.memberProjects.filter((member) => member.tags?.includes(tag)));
  const replace = async (tag: string, replacement: string | undefined) => {
    const result = await updateProjectGroup(
      membersTagged(tag),
      { removeTags: [tag], ...(replacement === undefined ? {} : { addTags: [replacement] }) },
      replacement === undefined ? gt("Failed to delete tag") : gt("Failed to rename tag"),
    );
    if (result._tag === "Failure") return;
    const { sidebarTagFilter, setSidebarTagFilter } = useUiStateStore.getState();
    if (!sidebarTagFilter.includes(tag)) return;
    const next = sidebarTagFilter.flatMap((other) => (other === tag ? (replacement ?? []) : other));
    setSidebarTagFilter([...new Set(next)]);
  };
  return (
    <SettingsSection id="project-tags" title={gt("Tags")}>
      {tags.map(({ tag, count }) => {
        const members = membersTagged(tag);
        const disabled =
          !canTagProjectGroup(members) ||
          members.some((member) => !operable.has(member.environmentId));
        return (
          <SettingsRow
            key={tag}
            title={tag}
            description={gt("{count, plural, one {{count} project} other {{count} projects}}", {
              count,
            })}
            control={
              <div className="flex items-center gap-2">
                <div className="w-40">
                  <Input
                    size="sm"
                    aria-label={gt("Rename tag {tag}", { tag })}
                    defaultValue={tag}
                    disabled={disabled}
                    onBlur={(event) => {
                      const [renamed] = parseProjectTagInput(event.currentTarget.value);
                      if (renamed !== undefined && renamed !== tag) void replace(tag, renamed);
                      else event.currentTarget.value = tag;
                    }}
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                      if (event.key === "Enter") event.currentTarget.blur();
                    }}
                  />
                </div>
                <Button
                  size="icon-xs"
                  variant="ghost-muted"
                  aria-label={gt("Delete tag {tag}", { tag })}
                  disabled={disabled}
                  onClick={() => void replace(tag, undefined)}
                >
                  <Trash2Icon />
                </Button>
              </div>
            }
          />
        );
      })}
    </SettingsSection>
  );
}
