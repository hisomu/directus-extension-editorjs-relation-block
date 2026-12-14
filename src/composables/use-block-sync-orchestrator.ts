import { Ref, watch, nextTick } from "vue";
import EditorJS from "@editorjs/editorjs";
import type { RelationReference } from "../types";
import { broadcastToRelationBlocks } from "./broadcast-to-relation-blocks";
import { planRemovals, planRestores, planSortPatches } from "./plan-junction-edits";
import { unexpectedError } from "../core-clones/utils/unexpected-error";

export interface BlockSyncOrchestratorOptions {
  editorjsRef: Ref<EditorJS | undefined>;
  m2aRelation: RelationReference;
  pendingAddExisting: Ref<{ uuid: string; collection: string } | null>;
  haveValuesChanged: Ref<boolean>;
  relationsLocked: Ref<boolean>;
  emitInput: (result: EditorJS.OutputData) => void;
}

/**
 * Owns the sync/notify orchestration layer between EditorJS blocks and the M2A relation.
 *
 * Responsibilities:
 *  - Watches displayItems and fetchedSelectItems; notifies all relation blocks to re-render.
 *  - Guards notifications during sort-sync mutations (eliminates the old _setSyncingSort monkey-patch).
 *  - commit: syncs junction sort positions to block order, reconciles removed blocks, then yields
 *    one tick so the caller can emit the editor value after the M2A field update.
 *  - scheduleSortSync: waits two ticks for displayItems to settle, then saves + commits + emits.
 *  The decisions (which rows to patch or remove) live in plan-junction-edits.ts as pure functions.
 */
export function useBlockSyncOrchestrator({
  editorjsRef,
  m2aRelation,
  pendingAddExisting,
  haveValuesChanged,
  relationsLocked,
  emitInput,
}: BlockSyncOrchestratorOptions) {
  // Guard flag: syncSortOrder calls update() which mutates displayItems, which would
  // re-fire the notifyRelationBlocks watcher causing hundreds of redundant re-renders.
  // The flag must remain raised until AFTER Vue flushes its watcher queue (microtask),
  // so it is cleared in a nextTick rather than synchronously.
  let _isSyncingSort = false;
  let _sortSyncClearScheduled = false;
  let _syncPendingUntilFetch = false;

  function _setSyncingSort(v: boolean) {
    if (v) {
      _isSyncingSort = true;
      _sortSyncClearScheduled = false;
    } else if (!_sortSyncClearScheduled) {
      _sortSyncClearScheduled = true;
      nextTick(() => {
        _isSyncingSort = false;
        _sortSyncClearScheduled = false;
      });
    }
  }

  const notifyRelationBlocks = () => {
    if (_isSyncingSort) return;
    const editor = editorjsRef.value;
    if (!editor) return;
    // Consume the pending add-existing UUID only when we have a live editor.
    // Leave it set if the editor is null so the next watcher call (fetchedSelectItems) can use it.
    const pending = pendingAddExisting.value;
    if (pending) pendingAddExisting.value = null;
    // ONLY re-render blocks. Must not call syncSortOrder, update(), or emit() here
    // — any of those mutate displayItems which re-fires this watcher causing a loop.
    Promise.resolve(editor.isReady).then(() => {
      if (pending) broadcastToRelationBlocks(editor, 'setItemKey', { id: pending.uuid });
      broadcastToRelationBlocks(editor, 'onDisplayItemsChanged');
    }).catch(() => {});
  };

  watch(m2aRelation.displayItems, notifyRelationBlocks, { deep: true });
  watch(m2aRelation.fetchedSelectItems, notifyRelationBlocks, { deep: true });
  watch(m2aRelation.fetchState, notifyRelationBlocks);
  watch(m2aRelation.fetchState, (state) => {
    if (state === "success" && _syncPendingUntilFetch) {
      retryPendingSynchronization();
    }
  });

  async function retryPendingSynchronization() {
    const editor = editorjsRef.value;
    if (
      !editor ||
      relationsLocked.value ||
      m2aRelation.selectingFrom.value !== null ||
      m2aRelation.editModalActive.value ||
      pendingAddExisting.value !== null
    ) return;

    try {
      await editor.isReady;
      const result = await editor.save();
      if (!result) return;
      _syncPendingUntilFetch = false;
      await commit(result.blocks);
    } catch (error) {
      _syncPendingUntilFetch = false;
      unexpectedError(error);
    }
  }

  /**
   * Sync the M2A junction sort field to match the current EditorJS block order.
   * Called only from commit() (emitValue and scheduleSortSync).
   * Never called from notifyRelationBlocks — that watcher only re-renders blocks
   * and must not call update() to avoid a displayItems mutation → watcher loop.
   */
  function syncSortOrder(blocks: EditorJS.OutputData['blocks']) {
    if (m2aRelation.fetchState.value !== "success") return;
    const sortField = m2aRelation.relationInfo.value?.sortField;
    if (!sortField) return;

    const info: any = m2aRelation.relationInfo.value;
    const junctionPkField = info?.junctionPrimaryKeyField?.field;
    if (!junctionPkField) return;

    // Only rows whose sort actually changed are patched — avoids marking the form dirty
    // and a displayItems mutation that would re-trigger notifyRelationBlocks.
    const patches = planSortPatches(blocks, m2aRelation.displayItems.value, {
      pkField: junctionPkField,
      sortField,
      getItemEdits: m2aRelation.getItemEdits,
    });
    if (patches.length === 0) return;

    _setSyncingSort(true);
    m2aRelation.update(...patches);
    _setSyncingSort(false);
  }

  /**
   * Remove M2A junction items that no longer have a corresponding EditorJS block.
   * Safety net for all deletion paths (tunes menu, keyboard, etc.).
   * Skipped while drawers are open or an Add Existing is in-flight so we don't
   * prematurely remove items whose block hasn't received its UUID yet.
   */
  function reconcileM2aWithBlocks(blocks: EditorJS.OutputData['blocks']) {
    if (
      m2aRelation.fetchState.value !== "success" ||
      m2aRelation.selectingFrom.value !== null ||
      m2aRelation.editModalActive.value ||
      pendingAddExisting.value !== null
    ) return;

    const info: any = m2aRelation.relationInfo.value;
    const junctionPkField = info?.junctionPrimaryKeyField?.field;
    if (!junctionPkField) return;

    // Rows already marked deleted are excluded: calling remove() on them again would splice
    // them out of delete[], undoing the deletion.
    const removals = planRemovals(blocks, m2aRelation.displayItems.value, junctionPkField);
    if (removals.length > 0) m2aRelation.remove(...removals);
  }

  function restoreRemovedRows(blocks: EditorJS.OutputData['blocks']) {
    if (m2aRelation.fetchState.value !== "success") return;
    const junctionPkField = m2aRelation.relationInfo.value?.junctionPrimaryKeyField?.field;
    if (!junctionPkField) return;

    const restores = planRestores(blocks, m2aRelation.displayItems.value, junctionPkField);
    if (restores.length > 0) m2aRelation.remove(...restores);
  }

  /**
   * Sync sort order, optionally reconcile, then yield one tick.
   * The M2A field's setFieldValue must reach the form before the editor value is emitted,
   * otherwise the second update overwrites the junction changes. Callers emit after awaiting this.
   */
  async function commit(blocks: EditorJS.OutputData['blocks'], options: { reconcile?: boolean } = {}) {
    if (relationsLocked.value) {
      _syncPendingUntilFetch = false;
    } else if (m2aRelation.fetchState.value !== "success") {
      _syncPendingUntilFetch = true;
    } else {
      restoreRemovedRows(blocks);
      syncSortOrder(blocks);
      if (options.reconcile !== false) reconcileM2aWithBlocks(blocks);
    }
    await nextTick();
  }

  /**
   * Schedule a sort sync + emit after item add/create completes.
   * Waits two ticks: one for displayItems to update and notifyRelationBlocks
   * to re-render blocks with real itemKeys, one more for those renders to settle.
   * Then saves EditorJS and calls syncSortOrder outside the reactive watcher path.
   */
  function scheduleSortSync() {
    nextTick(() => nextTick(async () => {
      const editor = editorjsRef.value;
      if (!editor) return;
      try {
        await editor.isReady;
        const result = await editor.save();
        if (!result || result.blocks.length < 1) return;
        await commit(result.blocks, { reconcile: false });
        haveValuesChanged.value = true;
        emitInput(result);
      } catch (_) { /* ignore */ }
    }));
  }

  return { commit, scheduleSortSync };
}
