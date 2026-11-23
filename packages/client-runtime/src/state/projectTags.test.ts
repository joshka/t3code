import { expect, it } from "vite-plus/test";

import {
  collectProjectTags,
  filterGroupsByTags,
  parseProjectTagInput,
  resolveProjectTagFilter,
  tagsForNewProject,
  type ProjectTagFilter,
} from "./projectTags.ts";

const group = (name: string, ...members: string[][]) => ({
  name,
  memberProjects: members.map((tags) => ({ tags })),
});
const groups = [
  group("ratatui", ["ratatui"]),
  group("website", ["ratatui"], ["infra"]),
  group("dotfiles", ["joshka", "infra"]),
  { name: "older server", memberProjects: [{}] },
];

it.each<[ProjectTagFilter, string[]]>([
  [[], ["ratatui", "website", "dotfiles", "older server"]],
  [["infra"], ["website", "dotfiles"]],
  [
    ["ratatui", "joshka"],
    ["ratatui", "website", "dotfiles"],
  ],
])("filters project groups by %j", (filter, names) => {
  expect(filterGroupsByTags(groups, filter).map(({ name }) => name)).toEqual(names);
});

it("counts each grouped project once per tag and forgets tags nobody carries", () => {
  const known = collectProjectTags([...groups, group("two checkouts", ["joshka"], ["joshka"])]);
  expect(known).toEqual([
    { tag: "infra", count: 2 },
    { tag: "joshka", count: 2 },
    { tag: "ratatui", count: 2 },
  ]);
  expect(resolveProjectTagFilter(["gone", "infra"], known)).toEqual(["infra"]);
});

it("tags a new project only when the filter names one context", () => {
  expect(tagsForNewProject(["work"])).toEqual(["work"]);
  expect(tagsForNewProject(["work", "infra"])).toEqual([]);
});

it("reads comma-separated tags", () => {
  expect(parseProjectTagInput(" #Work, day   job,work,, #")).toEqual(["work", "day job"]);
});
