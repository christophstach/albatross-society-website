import { useBlocker } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";

const QUESTION = "You have unsaved changes. Leave this page and discard them?";

/**
 * Asks before a move to another page, or closing the tab, discards unsaved changes. After saving,
 * apply the cleared value with `flush()` before navigating, or this still reads the old one.
 */
export function useConfirmLeave(hasUnsavedChanges: Accessor<boolean>): void {
  // When the next page's script is missing, the router reloads the new address while this page is
  // still mounted. That must not ask again.
  let confirmedPath: string | undefined;

  useBlocker({
    enableBeforeUnload: () => hasUnsavedChanges() && window.location.pathname !== confirmedPath,
    // Filters and editor steps change only the query, which discards nothing.
    shouldBlockFn: ({ current, next }) => {
      if (!hasUnsavedChanges() || current.pathname === next.pathname) return false;
      if (!window.confirm(QUESTION)) return true;
      confirmedPath = next.pathname;
      return false;
    },
  });
}
