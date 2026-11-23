# Project tags: filter T3 Code to the context you are working in

## Problem

I often work in contexts that span several projects. I want to focus on those and ignore the rest.

This isn't a folder view. Tags describe the sorting better, like email: a project can carry several
labels, and I look at one label at a time.

Today the project filter can hold several projects, but I rebuild it on every switch, it misses
projects I add later, and opening a thread outside it clears it.

Tags are not exclusive: a project can be `work` and `infra`. This differs from
[Spaces](https://github.com/pingdotgg/t3code/discussions/6733), whose author wants separate accounts
and history. It builds on
[the tags comment there](https://github.com/pingdotgg/t3code/discussions/6733#discussioncomment-19110646).

## Using it

![all](01-all.png)
![tag-menu](02-tag-menu.png)
![work](03-work.png)
![project-filter](04-project-filter.png)
![two-tags](05-two-tags.png)
![search](06-search.png)
![outside-thread](07-outside-thread.png)
![palette](08-palette.png)
![manage](09-manage.png)
![project-editor](10-project-editor.png)
![light](11-light.png)

- A tag icon sits beside the project filter. Opening it lists the tags, each with the projects it
  covers. Search matches tags and project names. Click a tag for that context only.
- Shift+click combines tags and shows projects with any of them, like the project filter.
- While a filter is on, the button shows the icon and the name, such as `work` or `work +1`.
- Picking a context moves an untouched new-thread page to a project inside it.
- The project filter lists only the context's projects, shows their tags, and finds projects by tag.
- The filter covers the thread list, drafts, thread search, the project picker, project folders and
  the palette's "New thread in...". Palette root search still finds every project.
- Opening a thread outside the context does not clear the tags.
- A project added, cloned or created in the web app gets the active tag when exactly one is active.


## Rules

- A tag icon marks tags; names are plain. Typing `#work` is accepted as `work`. `#` is not shown because
  it already means PRs and issues.

- Lowercase, single-spaced, 1-32 characters, no commas or control characters. 20 per project.
- No tag registry. A tag exists while a project carries it. Rename and delete edit each project that
  has it, one at a time (not atomic); renaming onto an existing tag merges them.
- Checkouts grouped as one project show the union of their tags. Edits apply to every checkout.
- Tags live on the server. The active filter is per browser, like the project filter.
- An active tag that no longer exists is ignored.

## Storage and API

- Migration 111 adds `projection_projects.tags_json` (default `[]`).
- `tags` on the project, its shell, and the created and meta-updated events. Old events need no change.
- Create takes `tags`. Update takes `tags` (replace), or `addTags` / `removeTags`, which apply under
  the project lock so concurrent clients keep each other's edits.
- Capability `projectTags`: clients disable editing on servers that would drop tags.
- MCP: `t3_project_create` and `t3_project_update` take the fields above; `t3_project_list` takes
  `tag`. `t3_project_tag_list` lists tags; `t3_project_tag_replace` renames, merges or removes one.

```text
t3 project list [--tag <tag>]... [--json]
t3 project add <path> --tag ratatui --tag infra
t3 project tag list [project]
t3 project tag add|remove <project> <tag>...
t3 project tag rename <tag> <new-tag>
t3 project tag delete <tag>
```

## Not built

- Thread tags. [#36187](https://github.com/pingdotgg/t3code/pull/36187) (edit and filter thread tags) was
  declined, so this covers projects only.
- Mobile. It receives tags and can reuse `client-runtime/state/project-tags`, but has no tag UI.
- PRs, Issues and Usage pages ignore the tag filter.
- No keybinding to cycle tags.
- No sign of hidden threads that need you. A small bottom panel, like Snoozed and Settled, could follow.
- No tag colors, saved combinations, or per-tag accounts and themes.

## Open questions

1. Should "No project" chats stay visible under a tag? Built: hidden unless that project is tagged.
