import { parseProjectTagInput } from "@t3tools/client-runtime/state/project-tags";
import { XIcon } from "lucide-react";
import { useGT } from "gt-react";
import { useId, useState } from "react";

import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface TagEditorProps {
  readonly tags: ReadonlyArray<string>;
  readonly suggestions: ReadonlyArray<string>;
  readonly disabled: boolean;
  /** Resolves to whether the tags were saved. */
  readonly onAdd: (tags: ReadonlyArray<string>) => Promise<boolean>;
  readonly onRemove: (tag: string) => void;
}

export function TagEditor(props: TagEditorProps) {
  const { tags, suggestions, disabled, onAdd, onRemove } = props;
  const gt = useGT();
  const listId = useId();
  const [draft, setDraft] = useState("");
  const addDraft = async () => {
    const added = parseProjectTagInput(draft).filter((tag) => !tags.includes(tag));
    if (added.length === 0) return;
    if (await onAdd(added)) setDraft("");
  };
  return (
    <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary" size="lg">
          {tag}
          {disabled ? null : (
            <Button
              size="icon-micro"
              variant="ghost-muted"
              aria-label={gt("Remove tag {tag}", { tag })}
              onClick={() => onRemove(tag)}
            >
              <XIcon className="size-3" />
            </Button>
          )}
        </Badge>
      ))}
      <div className="w-32">
        <Input
          size="sm"
          list={listId}
          aria-label={gt("Add tags")}
          placeholder={gt("Add tag")}
          disabled={disabled}
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onBlur={() => void addDraft()}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key !== "Enter" && event.key !== ",") return;
            event.preventDefault();
            void addDraft();
          }}
        />
        <datalist id={listId}>
          {suggestions
            .filter((tag) => !tags.includes(tag))
            .map((tag) => (
              <option key={tag} value={tag} />
            ))}
        </datalist>
      </div>
    </div>
  );
}
