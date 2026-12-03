import {
  type SideThreadOpenIntent,
  sideThreadOpenIntentOf,
} from "@t3tools/client-runtime/side-thread";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { threadChipCopyTarget } from "@t3tools/client-runtime/thread-reference";
import type { ScopedThreadRef } from "@t3tools/contracts";
import { useGT } from "gt-react";
import { createContext, use, type KeyboardEvent, type MouseEvent } from "react";

import { stackedThreadToast, toastManager } from "../components/ui/toast";
import { contextMenuSourceOf } from "../contextMenuSource";
import { configuredHostedAppUrl } from "../hostedPairing";
import { m } from "../i18n/messages";
import { copyThreadReference } from "../lib/copyThreadReference";
import { isMacPlatform } from "../lib/utils";
import { readLocalApi } from "../localApi";
import { useCopyToClipboard } from "./useCopyToClipboard";

/**
 * False where the threads a view names cannot be opened from it, such as a read-only timeline
 * with no environment behind it. Nothing that would open one is offered there.
 */
export const SideThreadsOpenContext = createContext(true);

/**
 * The handlers every row, card and chip that opens a subagent, a side chat or a linked thread
 * shares: click and Enter open it where the setting says, the modifier or a middle click in the
 * other place, and the context menu names both. Pass `panel: false` where no panel can show it.
 * Where threads cannot be opened (`SideThreadsOpenContext`) it gives no handlers at all.
 */
export function useSideThreadTrigger() {
  const gt = useGT();
  const canOpen = use(SideThreadsOpenContext);
  const { copyToClipboard: copyThreadId } = useCopyToClipboard<{ threadId: string }>({
    onError: (error) => {
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: gt`Failed to copy thread ID`,
          description: thrownErrorMessage(error, m) ?? gt`An error occurred.`,
        }),
      );
    },
  });
  return (
    open: (intent: SideThreadOpenIntent) => void,
    options?: {
      readonly panel?: boolean;
      readonly copy?: { readonly threadRef: ScopedThreadRef; readonly title: string };
    },
  ) => {
    if (!canOpen) return {};
    const mac = isMacPlatform(navigator.platform);
    return {
      onClick: (event: MouseEvent) => open(sideThreadOpenIntentOf(event, mac)),
      // Middle button: keeps the browser's autoscroll from starting under the click.
      onMouseDown: (event: MouseEvent) => {
        if (event.button === 1) event.preventDefault();
      },
      onAuxClick: (event: MouseEvent) => {
        if (event.button !== 1) return;
        event.preventDefault();
        open("alternate");
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "Enter" || sideThreadOpenIntentOf(event, mac) !== "alternate") return;
        event.preventDefault();
        open("alternate");
      },
      onContextMenu: (event: MouseEvent) => {
        const api = readLocalApi();
        if (!api) return;
        event.preventDefault();
        event.stopPropagation();
        const items = [
          ...(options?.panel === false
            ? []
            : ([{ id: "panel", label: gt`Open in side panel` }] as const)),
          { id: "main", label: gt`Open in main view` },
          ...(options?.copy
            ? ([
                {
                  id: "copy-thread",
                  label: gt`Copy thread`,
                  icon: "message-square",
                  separatorBefore: true,
                },
                { id: "copy-thread-id", label: gt`Copy thread ID`, icon: "hash" },
              ] as const)
            : []),
        ] as const;
        void api.contextMenu
          .show(items, { x: event.clientX, y: event.clientY }, contextMenuSourceOf(event))
          .then(
            (clicked) => {
              if (clicked === "panel" || clicked === "main") open(clicked);
              const copy = options?.copy;
              if (!copy) return;
              if (clicked === "copy-thread") {
                void copyThreadReference(
                  threadChipCopyTarget(copy.threadRef, copy.title, configuredHostedAppUrl(), m),
                );
              } else if (clicked === "copy-thread-id") {
                const { threadId } = copy.threadRef;
                copyThreadId(threadId, { threadId });
              }
            },
            () => undefined,
          );
      },
    };
  };
}
