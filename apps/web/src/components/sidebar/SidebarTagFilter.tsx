import {
  filterGroupsByTags,
  type ProjectTagFilter,
} from "@t3tools/client-runtime/state/project-tags";
import { T, useGT } from "gt-react";
import { CheckIcon, SettingsIcon, TagIcon, TagsIcon } from "lucide-react";
import { useState } from "react";

import type { SidebarProjectSnapshot } from "../../sidebarProjectGrouping";
import { ProjectFavicon } from "../ProjectFavicon";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxSearchInput,
  ComboboxTrigger,
} from "../ui/combobox";
import { SidebarHeaderIconButton } from "./SidebarThreadHeader";

const FAVICON_LIMIT = 4;

interface TagFilterItem {
  readonly value: string;
  readonly kind: "all" | "tag" | "manage";
  readonly tag: string;
  readonly label: string;
}

interface SidebarTagFilterProps {
  readonly tags: ReadonlyArray<{ readonly tag: string }>;
  readonly groups: ReadonlyArray<SidebarProjectSnapshot>;
  readonly filter: ProjectTagFilter;
  readonly onFilterChange: (filter: ProjectTagFilter) => void;
  readonly onManage: () => void;
}

/** Click picks one context; Shift+click combines tags and keeps the menu open. */
export function SidebarTagFilter(props: SidebarTagFilterProps) {
  const { tags, groups, filter, onFilterChange, onManage } = props;
  const gt = useGT();
  const [open, setOpen] = useState(false);
  const active = filter.length > 0;
  const groupsFor = (tag: string) => filterGroupsByTags(groups, [tag]);
  const items: TagFilterItem[] = [
    { value: "all", kind: "all", tag: "", label: gt("All projects") },
    ...tags.map(({ tag }) => ({
      value: `tag:${tag}`,
      kind: "tag" as const,
      tag,
      label: tag,
    })),
    { value: "manage", kind: "manage", tag: "", label: gt("Manage tags") },
  ];
  const label = active ? gt("Tags: {tags}", { tags: filter.join(", ") }) : gt("Filter by tag");
  return (
    <Combobox
      items={items}
      autoHighlight
      itemToStringLabel={(item) =>
        item.kind === "tag"
          ? [item.label, ...groupsFor(item.tag).map((group) => group.displayName)].join(" ")
          : item.label
      }
      isItemEqualToValue={(a, b) => a.value === b.value}
      open={open}
      onOpenChange={(next, details) => {
        if (!details.isCanceled) setOpen(next);
      }}
      value={null as TagFilterItem | null}
      onValueChange={(item, details) => {
        if (!item) return;
        if (item.kind === "manage") {
          setOpen(false);
          onManage();
        } else if (item.kind === "all") {
          onFilterChange([]);
        } else if (
          (details.event instanceof MouseEvent || details.event instanceof KeyboardEvent) &&
          details.event.shiftKey
        ) {
          details.cancel();
          onFilterChange(
            filter.includes(item.tag)
              ? filter.filter((tag) => tag !== item.tag)
              : [...filter, item.tag],
          );
        } else {
          onFilterChange([item.tag]);
        }
      }}
    >
      <ComboboxTrigger
        render={
          <SidebarHeaderIconButton
            label={label}
            size={active ? "sm" : "icon"}
            className={active ? "w-auto max-w-24" : undefined}
          />
        }
      >
        <TagIcon className={active ? "size-4 shrink-0 fill-current" : "size-4"} />
        {active ? (
          <span className="min-w-0 truncate text-xs">
            {filter[0]}
            {filter.length > 1 ? ` +${filter.length - 1}` : null}
          </span>
        ) : null}
      </ComboboxTrigger>
      <ComboboxPopup
        align="start"
        collisionAvoidance={{ side: "flip", align: "shift" }}
        className="w-[min(18rem,var(--available-width))] overflow-hidden"
        finalFocus={(closeType) => closeType === "keyboard"}
      >
        <ComboboxSearchInput aria-label={gt("Search tags")} placeholder={gt("Search tags...")} />
        <ComboboxEmpty>
          <T>No matching tags.</T>
        </ComboboxEmpty>
        <ComboboxList aria-multiselectable>
          {(item: TagFilterItem) => {
            if (item.kind !== "tag") {
              return (
                <ComboboxItem
                  key={item.value}
                  hideIndicator
                  value={item}
                  aria-selected={item.kind === "all" && !active}
                >
                  {item.kind === "manage" ? (
                    <SettingsIcon className="size-4 shrink-0" />
                  ) : (
                    <TagsIcon className="size-4 shrink-0" />
                  )}
                  <span className="min-w-0 truncate text-sm">{item.label}</span>
                  {item.kind === "all" && !active ? (
                    <CheckIcon className="ml-auto size-4 shrink-0" />
                  ) : null}
                </ComboboxItem>
              );
            }
            const tagged = groupsFor(item.tag);
            const selected = filter.includes(item.tag);
            return (
              <ComboboxItem
                key={item.value}
                hideIndicator
                value={item}
                aria-selected={selected}
                aria-label={[item.label, ...tagged.map((group) => group.displayName)].join(", ")}
              >
                <span className="relative flex shrink-0">
                  <TagIcon className={selected ? "size-4 fill-current" : "size-4"} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm">{item.label}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {tagged.map((group) => group.displayName).join(", ")}
                  </span>
                </span>
                <span className="flex shrink-0 gap-1">
                  {tagged.slice(0, FAVICON_LIMIT).map((group) => (
                    <ProjectFavicon key={group.projectKey} project={group} className="size-3.5" />
                  ))}
                </span>
                {selected ? <CheckIcon className="size-4 shrink-0" /> : null}
              </ComboboxItem>
            );
          }}
        </ComboboxList>
      </ComboboxPopup>
    </Combobox>
  );
}
