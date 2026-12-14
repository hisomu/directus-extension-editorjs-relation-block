import EditorJS from "@editorjs/editorjs";

/**
 * Dispatch a method call to every relation block in the EditorJS instance.
 *
 * Handles two block categories:
 *  - `relationBlock` — called directly with `args`
 *  - container types (default: `['columns']`) — forwarded via `forwardToNestedRelationBlocks`
 *    so nested relation blocks inside columns/tabs/accordion are also reached
 *
 * Call once per method. For multiple dispatches, call multiple times.
 *
 * @param editor         Live EditorJS instance
 * @param method         Method name to dispatch (e.g. 'cancelPending', 'onDisplayItemsChanged')
 * @param args           Optional args object passed to the method
 * @param containerTypes Block names that forward to nested relation blocks (default: ['columns'])
 */
export function broadcastToRelationBlocks(
  editor: EditorJS,
  method: string,
  args?: Record<string, any>,
  containerTypes: string[] = ['columns'],
): void {
  // Editor.js has no `blocks` API until it is ready, and none again once it is destroyed.
  if (!editor.blocks) return;

  const count = editor.blocks.getBlocksCount();
  for (let i = 0; i < count; i++) {
    const block = editor.blocks.getBlockByIndex(i);
    if (!block) continue;
    if (block.name === 'relationBlock') {
      block.call(method, args);
    } else if (containerTypes.includes(block.name)) {
      block.call('forwardToNestedRelationBlocks', { method, args });
    }
  }
}
