import type { ProjectTagFilter } from "@t3tools/client-runtime/state/project-tags";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import { EnvironmentId, ProjectId } from "@t3tools/contracts";
import { useState } from "react";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { buildSidebarProjectSnapshots } from "../../sidebarProjectGrouping";
import { SidebarProvider } from "../ui/sidebar";
import { SidebarTagFilter } from "./SidebarTagFilter";

vi.mock(import("../ProjectFavicon"), async (original) => ({
  ...(await original()),
  ProjectFavicon: (() => null) as never,
}));

const project = (title: string, tags: string[]) => ({
  id: ProjectId.make(title),
  environmentId: EnvironmentId.make("env"),
  title,
  workspaceRoot: `/code/${title}`,
  defaultModelSelection: null,
  scripts: [],
  tags,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
});
const groups = buildSidebarProjectSnapshots({
  projects: [project("billing", ["work"]), project("homelab", ["home", "infra"])],
  settings: DEFAULT_CLIENT_SETTINGS,
  primaryEnvironmentId: null,
  resolveEnvironmentLabel: () => null,
});
const tags = ["home", "infra", "work"].map((tag) => ({ tag }));

function setup() {
  const onFilterChange = vi.fn<(filter: ProjectTagFilter) => void>();
  const onManage = vi.fn();
  function Filter() {
    const [filter, setFilter] = useState<ProjectTagFilter>([]);
    return (
      <SidebarTagFilter
        tags={tags}
        groups={groups}
        filter={filter}
        onFilterChange={(next) => {
          onFilterChange(next);
          setFilter(next);
        }}
        onManage={onManage}
      />
    );
  }
  return { onFilterChange, onManage, Filter };
}

it("picks one context, combines with Shift, and clears", async () => {
  const { onFilterChange, Filter } = setup();
  await using _screen = await render(
    <SidebarProvider>
      <Filter />
    </SidebarProvider>,
  );
  await userEvent.click(page.getByRole("combobox", { name: "Filter by tag" }));
  await userEvent.click(page.getByRole("option", { name: "work, billing" }));
  expect(onFilterChange).toHaveBeenLastCalledWith(["work"]);

  await userEvent.click(page.getByRole("combobox", { name: "Tags: work" }));
  await userEvent.keyboard("{Shift>}");
  await userEvent.click(page.getByRole("option", { name: "infra, homelab" }));
  expect(onFilterChange).toHaveBeenLastCalledWith(["work", "infra"]);
  // Shift keeps the menu open, and a second Shift+click takes the tag back out.
  await userEvent.click(page.getByRole("option", { name: "work, billing" }));
  await userEvent.keyboard("{/Shift}");
  expect(onFilterChange).toHaveBeenLastCalledWith(["infra"]);

  await userEvent.click(page.getByRole("option", { name: "All projects" }));
  expect(onFilterChange).toHaveBeenLastCalledWith([]);
});

it("finds a tag by its project's name and opens tag management", async () => {
  const { onFilterChange, onManage, Filter } = setup();
  await using _screen = await render(
    <SidebarProvider>
      <Filter />
    </SidebarProvider>,
  );
  await userEvent.click(page.getByRole("combobox", { name: "Filter by tag" }));
  await userEvent.fill(page.getByRole("combobox", { name: "Search tags" }), "billing");
  await expect.element(page.getByRole("option", { name: /infra/ })).not.toBeInTheDocument();
  await userEvent.keyboard("{Enter}");
  expect(onFilterChange).toHaveBeenLastCalledWith(["work"]);

  await userEvent.click(page.getByRole("combobox", { name: "Tags: work" }));
  await userEvent.click(page.getByRole("option", { name: "Manage tags" }));
  expect(onManage).toHaveBeenCalledOnce();
  expect(onFilterChange).toHaveBeenCalledOnce();
});
