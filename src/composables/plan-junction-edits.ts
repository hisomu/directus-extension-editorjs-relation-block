import type { OutputData } from "@editorjs/editorjs";
import type { DisplayItem } from "../core-clones/composables/use-relation-multiple";

type Blocks = OutputData["blocks"];

function relationBlockIds(blocks: Blocks): string[] {
  const ids: string[] = [];
  for (const block of blocks) {
    const id = block.type === "relationBlock" ? (block.data as any)?.id : undefined;
    if (id) ids.push(String(id));
  }
  return ids;
}

/**
 * Sort updates that bring junction rows in line with block order.
 *
 * A display item for a saved row is merged with the fetched preview of the related item, so
 * passing it to update() would stage the preview's target fields as nested edits. Patches carry
 * only the junction primary key, the sort value and what is already staged for the row.
 * Rows already marked deleted are skipped.
 */
export function planSortPatches(
  blocks: Blocks,
  items: DisplayItem[],
  options: {
    pkField: string;
    sortField: string;
    getItemEdits: (item: DisplayItem) => Record<string, any>;
  }
): DisplayItem[] {
  const { pkField, sortField, getItemEdits } = options;

  const byKey = new Map<string, DisplayItem>();
  for (const item of items) {
    if (item.$type === "deleted") continue;
    const pk = item[pkField];
    if (pk != null) byKey.set(String(pk), item);
  }

  const patches: DisplayItem[] = [];
  let position = 1;

  for (const id of relationBlockIds(blocks)) {
    const item = byKey.get(id);
    if (!item) continue;

    if (item[sortField] !== position) {
      // Fetched rows with no staged edits have no tracking info; update() pushes them as new edits.
      const staged = item.$type === undefined ? {} : getItemEdits(item);
      patches.push({ ...staged, [pkField]: item[pkField], [sortField]: position });
    }

    position++;
  }

  return patches;
}

/**
 * Rows whose block no longer exists, ordered for safe removal.
 *
 * remove() splices create[] / update[] by the item's $index, so removing a lower index first
 * shifts the rest and a later removal deletes the wrong entry. Highest index first keeps every
 * remaining index valid, and create[] and update[] are independent arrays.
 */
export function planRemovals(blocks: Blocks, items: DisplayItem[], pkField: string): DisplayItem[] {
  const active = new Set(relationBlockIds(blocks));

  return items
    .filter((item) => {
      if (item.$type === "deleted") return false;
      const pk = item[pkField];
      return pk != null && pk !== "" && !active.has(String(pk));
    })
    .sort((a, b) => (b.$index ?? -1) - (a.$index ?? -1));
}

/** Deleted junction rows whose blocks are back in the editor output, ordered by delete index. */
export function planRestores(blocks: Blocks, items: DisplayItem[], pkField: string): DisplayItem[] {
  const active = new Set(relationBlockIds(blocks));

  return items
    .filter((item) => {
      if (item.$type !== "deleted") return false;
      const pk = item[pkField];
      return pk != null && pk !== "" && active.has(String(pk));
    })
    .sort((a, b) => (b.$index ?? -1) - (a.$index ?? -1));
}
