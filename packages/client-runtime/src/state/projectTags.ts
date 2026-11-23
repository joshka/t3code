import { normalizeProjectTag, PROJECT_TAG_MAX_LENGTH } from "@t3tools/contracts";

/** The tags a client filters by; a project needs any one of them. None means every project. */
export type ProjectTagFilter = ReadonlyArray<string>;

interface TaggedGroup {
  readonly memberProjects: ReadonlyArray<{
    readonly tags?: ReadonlyArray<string> | undefined;
  }>;
}

/** A project's checkouts on several environments show as one, so it carries all their tags. */
export function projectGroupTags(group: TaggedGroup): string[] {
  return [...new Set(group.memberProjects.flatMap((member) => member.tags ?? []))];
}

export function collectProjectTags(
  groups: ReadonlyArray<TaggedGroup>,
): Array<{ readonly tag: string; readonly count: number }> {
  const counts = new Map<string, number>();
  for (const tag of groups.flatMap(projectGroupTags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((left, right) => left.tag.localeCompare(right.tag));
}

/** Drops tags no project carries, so a tag deleted elsewhere cannot leave an empty list. */
export function resolveProjectTagFilter(
  filter: ProjectTagFilter,
  knownTags: ReadonlyArray<{ readonly tag: string }>,
): ProjectTagFilter {
  return filter.filter((tag) => knownTags.some((known) => known.tag === tag));
}

export function filterGroupsByTags<TGroup extends TaggedGroup>(
  groups: ReadonlyArray<TGroup>,
  tags: ProjectTagFilter,
): TGroup[] {
  if (tags.length === 0) return [...groups];
  return groups.filter((group) => projectGroupTags(group).some((tag) => tags.includes(tag)));
}

/** A new project joins the active context. Several tags name no single context. */
export function tagsForNewProject(filter: ProjectTagFilter): ReadonlyArray<string> {
  return filter.length === 1 ? filter : [];
}

export function parseProjectTagInput(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map(normalizeProjectTag)
        .filter((tag) => tag.length > 0 && tag.length <= PROJECT_TAG_MAX_LENGTH),
    ),
  ];
}
