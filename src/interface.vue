<template>
  <div class="input-block-editor">
    <v-notice v-for="error in (m2aRelation?.errors?.value ?? [])" :key="error" type="warning">
      {{ error }}
    </v-notice>
    <div ref="editorElement" :class="{ [font]: true, disabled, bordered }"></div>

    <div v-if="m2aRelation && relationInfo && allowedCollections.length > 0" class="actions">
      <v-menu v-if="!relationAccess.relationsLocked.value && isJunctionUuid" show-arrow>
        <template #activator="{ toggle }">
          <v-button :disabled="relationAccess.relationsLocked.value" @click="toggle">
            Create New
            <v-icon name="arrow_drop_down" right />
          </v-button>
        </template>

        <v-list>
          <v-list-item
            v-for="availableCollection of allowedCollections"
            :key="availableCollection.collection"
            clickable
            @click="createNewRelationItem(availableCollection.collection)"
          >
            <v-list-item-icon>
              <v-icon :name="availableCollection.icon" />
            </v-list-item-icon>
            <v-text-overflow :text="availableCollection.name" />
          </v-list-item>
        </v-list>
      </v-menu>

      <v-menu v-if="!relationAccess.relationsLocked.value && isJunctionUuid" show-arrow>
        <template #activator="{ toggle }">
          <v-button :disabled="relationAccess.relationsLocked.value" @click="toggle">
            Add Existing
            <v-icon name="arrow_drop_down" right />
          </v-button>
        </template>

        <v-list>
          <v-list-item
            v-for="availableCollection of allowedCollections"
            :key="availableCollection.collection"
            clickable
            @click="selectFromCollection(availableCollection.collection)"
          >
            <v-list-item-icon>
              <v-icon :name="availableCollection.icon" />
            </v-list-item-icon>
            <v-text-overflow :text="availableCollection.name" />
          </v-list-item>
        </v-list>
      </v-menu>
    </div>

    <v-drawer
      v-if="haveFilesAccess && !disabled"
      :model-value="fileHandler !== null"
      icon="image"
      title="Upload from device"
      :cancelable="true"
      @update:model-value="unsetFileHandler"
      @cancel="unsetFileHandler"
    >
      <div class="uploader-drawer-content">
        <div v-if="currentPreview" class="uploader-preview-image">
          <img :src="currentPreview" />
        </div>
        <v-upload
          :ref="uploaderComponentElement"
          :multiple="false"
          :folder="folder"
          from-library
          from-url
          @input="handleFile"
        />
      </div>
    </v-drawer>

    <drawer-collection
      v-if="!relationBlockReadonly && selectingFrom && relationInfo && m2aRelation"
			:active="!!selectingFrom"
			:collection="selectingFrom"
			@input="(value: any) => {
        if (value && m2aRelation && selectingFrom) {
          const result = m2aRelation.selectItem(value, selectingFrom);
          if (!result) {
            closeDrawerCollection(false);
            return;
          }
          closeDrawerCollection(true);
          // Store the UUID here — notifyRelationBlocks will broadcast setItemKey once the editor is live.
          _pendingAddExisting = { uuid: result.uuid, collection: result.collection };
          scheduleSortSync();
        }
      }"
			@update:active="() => closeDrawerCollection(false)"
		/>

    <drawer-item
			v-if="editModalActive && relationInfo"
			v-model:active="editModalActive"
			:disabled="relationBlockReadonly"
			:collection="relationInfo.junctionCollection.collection"
			:primary-key="currentlyEditing || '+'"
			:related-primary-key="relatedPrimaryKey || '+'"
			:junction-field="relationInfo.junctionField.field"
			:edits="editsAtStart"
			:circular-field="relationInfo.reverseJunctionField.field"
			@input="onDrawerItemInput"
		/>
  </div>
</template>

<script setup lang="ts">
import { useApi, useStores } from "@directus/extensions-sdk";
import { ref, toRef, onMounted, onUnmounted, watch, provide, Ref, computed, nextTick } from "vue";
import { cloneDeep, isEqual } from "lodash";
import { useFileHandler } from "./use-file-handler";
import EditorJS from "@editorjs/editorjs";
import getTools from "./tools";
import { useRelationReference } from "./composables/use-relation-reference";
import { useBlockSyncOrchestrator } from "./composables/use-block-sync-orchestrator";
import { useRelationAccess } from "./composables/use-relation-access";
import { broadcastToRelationBlocks } from "./composables/broadcast-to-relation-blocks";
import { unexpectedError } from "./core-clones/utils/unexpected-error";
import useDirectusToken from "./use-directus-token";
import type { PrimaryKey } from "@directus/types";
import { RelationReference } from "./types";

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    autofocus?: boolean;
    value?: Record<string, any> | null;
    bordered?: boolean;
    placeholder?: string;
    tools?: string[];
    folder?: string;
    font?: "sans-serif" | "monospace" | "serif";
    m2aField: string | null;
    field: string | null;
    collection: string | null;
    primaryKey: string | number | null;
  }>(),
  {
    disabled: false,
    autofocus: false,
    value: null,
    bordered: true,
    m2aField: null,
    field: null,
    collection: null,
    primaryKey: null,
    font: "sans-serif",
    tools: () => [
      "header",
      "nestedlist",
      "code",
      "image",
      "paragraph",
      "checklist",
      "quote",
      "underline",
    ],
  }
);

const emit = defineEmits(["input", "setFieldValue"]);

const api = useApi();

const { useCollectionsStore } = useStores();
const collectionStore = useCollectionsStore();

const { addTokenToURL } = useDirectusToken(api);

const {
  currentPreview,
  setCurrentPreview,
  fileHandler,
  setFileHandler,
  unsetFileHandler,
  handleFile,
} = useFileHandler();

const editorjsRef = ref<EditorJS>();
let isUnmounted = false;
const uploaderComponentElement = ref<HTMLElement>();
const editorElement = ref<HTMLElement>();
const haveFilesAccess = Boolean(collectionStore.getCollection("directus_files"));
// Tracks whether the last value emission came from us (not an external Directus push).
// Set true in emitValue/scheduleSortSync before emitting; cleared in the value watcher
// when Directus echoes the value back. The value watcher skips re-rendering the editor
// when this flag is true, preventing pending/created blocks from being destroyed mid-flow.
const haveValuesChanged = ref<boolean>(false);

// Provide
provide('m2aField', toRef(props, 'm2aField'));

// Create m2aRelation if m2aField is configured
let m2aRelation: RelationReference | null = null;

if (props.m2aField && props.tools.includes('relationBlock')) {
	// use Relation Reference and provide the values
	m2aRelation = useRelationReference({
		m2aField: toRef(props, 'm2aField') as Ref<string>,
		itemCollection: toRef(props, 'collection') as Ref<string>,
		itemPrimaryKey: toRef(props, 'primaryKey') as Ref<PrimaryKey>,
		updateM2aField: (value: any) => {
			emit("setFieldValue", { field: props.m2aField, value });
		}
	});
	provide('m2aRelation', m2aRelation);
}

// Use m2aRelation values directly, or fallback values if not configured
const selectingFrom = m2aRelation?.selectingFrom ?? ref<string | null>(null);
const editModalActive = m2aRelation?.editModalActive ?? ref(false);
const disabled = computed(() => props.disabled);
const relationAccess = useRelationAccess(
  toRef(props, "disabled"),
  toRef(props, "collection"),
  toRef(props, "m2aField"),
);
const relationInfo = m2aRelation?.relationInfo ?? computed(() => undefined);
const allowedCollections = m2aRelation?.allowedCollections ?? computed(() => []);
const isJunctionUuid = computed(() => relationInfo.value?.junctionPrimaryKeyField?.type === 'uuid');
const relationBlockReadonly = computed(() =>
  relationAccess.relationsLocked.value || !isJunctionUuid.value
);
const currentlyEditing = m2aRelation?.currentlyEditing ?? ref<string | number | null>(null);
const relatedPrimaryKey = m2aRelation?.relatedPrimaryKey ?? ref<string | number | null>(null);
const editsAtStart = m2aRelation?.editsAtStart ?? ref<Record<string, any>>({});
const stageEdits = m2aRelation?.stageEdits ?? (() => null);
let _editModalDidSave = false;
let _lastCreatedUuid: string | null = null;
function onDrawerItemInput(item: any) {
	if (relationBlockReadonly.value) return;
	_editModalDidSave = true;
	const uuid = stageEdits(item);
	if (uuid) _lastCreatedUuid = uuid;
}

// Methods for create/select buttons
async function insertRelationBlock(): Promise<number> {
	const editor = editorjsRef.value!;
	await editor.isReady;
	const countBefore = editor.blocks.getBlocksCount();
	// If the only block is an empty paragraph (EditorJS default placeholder),
	// delete it before inserting so we don't leave an orphan.
	if (countBefore === 1) {
		const first = editor.blocks.getBlockByIndex(0);
		if (first && first.name === 'paragraph') {
			const saved = await first.save();
			const text = (saved?.data as any)?.text ?? '';
			if (!text || text === '') {
				editor.blocks.delete(0);
			}
		}
	}
	const index = editor.blocks.getBlocksCount();
	await editor.blocks.insert('relationBlock', {}, undefined, index, false);
	// EditorJS may append a trailing empty paragraph after a programmatic insert.
	// Remove it if it appeared after our block.
	const countAfter = editor.blocks.getBlocksCount();
	if (countAfter > index + 1) {
		const trailing = editor.blocks.getBlockByIndex(index + 1);
		if (trailing && trailing.name === 'paragraph') {
			const saved = await trailing.save();
			const text = (saved?.data as any)?.text ?? '';
			if (!text || text === '') {
				editor.blocks.delete(index + 1);
			}
		}
	}
	return index;
}

async function createNewRelationItem(collection: string) {
	if (!m2aRelation || !editorjsRef.value) return;
	const index = await insertRelationBlock();
	const block = editorjsRef.value.blocks.getBlockByIndex(index);
	if (block) block.call('_createInCollection', { collection });
}

async function selectFromCollection(collection: string) {
	if (!m2aRelation || !editorjsRef.value) return;
	const index = await insertRelationBlock();
	const block = editorjsRef.value.blocks.getBlockByIndex(index);
	if (block) block.call('_selectFromCollection', { collection });
}

// UUID to assign to the pending "Add Existing" block once notifyRelationBlocks fires with a live editor.
// Stored here (not in tools.ts) so it survives regardless of editorjsRef timing.
const _pendingAddExisting = ref<{ uuid: string; collection: string } | null>(null);

/**
 * Called when the Add Existing drawer closes.
 * If the user confirmed a selection (selected=true), the drawer's own logic already
 * staged the item — nothing more to do here except clear selectingFrom.
 * If they cancelled (selected=false), broadcast cancelPending to all relation blocks
 * so any block that opened the drawer removes its empty shell.
 */
function closeDrawerCollection(selected = false) {
	const collection = selectingFrom?.value ?? '';
	// Guard: @input already called closeDrawerCollection(true) which set selectingFrom=null.
	// When @update:active subsequently fires with selected=false, collection is already ''
	// — that's a spurious double-close. Skip it to preserve _pendingAddExisting.
	if (!collection && !selected) {
		return;
	}
	if (selectingFrom) {
		selectingFrom.value = null;
	}
	if (!selected) {
		// Genuine cancel: clear the pending add-existing UUID, then broadcast cancelPending to
		// all relation blocks (same pattern as the editModalActive watcher for Create New cancel).
		// cancelPending() only acts on blocks in "Selecting..." state (id='' and collection!='),
		// so resolved blocks are unaffected.
		_pendingAddExisting.value = null;
		nextTick(() => {
			const editor = editorjsRef.value;
			if (!editor) return;
			broadcastToRelationBlocks(editor, 'cancelPending');
		});
	}
}

// Wire up sync/notify orchestration. No-ops are used when m2aRelation is absent.
let commitBlocks: (blocks: EditorJS.OutputData['blocks']) => Promise<void> = async () => {};
let scheduleSortSync: () => void = () => {};

if (m2aRelation) {
	const orchestrator = useBlockSyncOrchestrator({
		editorjsRef,
		m2aRelation,
		pendingAddExisting: _pendingAddExisting,
		haveValuesChanged,
		relationsLocked: relationBlockReadonly,
		emitInput: (result) => emit('input', result),
	});
	commitBlocks = (blocks) => orchestrator.commit(blocks);
	scheduleSortSync = orchestrator.scheduleSortSync;
}

// Watch editModalActive — when Create New drawer closes, sync sort or cancel pending blocks.
watch(editModalActive, (isActive) => {
	if (isActive) {
		_editModalDidSave = false;
		_lastCreatedUuid = null;
	} else {
		if (_editModalDidSave) {
			// Broadcast setItemKey to the one block still in "selecting" state
			if (_lastCreatedUuid) {
				const uuidToAssign = _lastCreatedUuid;
				_lastCreatedUuid = null;
				nextTick(() => {
					const editor = editorjsRef.value;
					if (!editor) return;
					broadcastToRelationBlocks(editor, 'setItemKey', { id: uuidToAssign });
				});
			}
			scheduleSortSync();
		}
		nextTick(() => {
			const editor = editorjsRef.value;
			if (!editor) return;
			broadcastToRelationBlocks(editor, 'cancelPending');
		});
	}
});

const effectiveTools = computed(() => {
	const toolsList = [...props.tools];
	if (toolsList.includes('relationBlock') && !props.m2aField) {
		toolsList.splice(toolsList.indexOf('relationBlock'), 1);
	}
	return toolsList;
});

// HOLD: verify Directus store hydration order against the deployed version's item-form mounting and store initialization.
const tools = getTools(
  {
    addTokenToURL,
    baseURL: api.defaults.baseURL,
    setFileHandler,
    setCurrentPreview,
    getUploadFieldElement: () => uploaderComponentElement,
  },
  effectiveTools.value,
  haveFilesAccess,
  m2aRelation,
  () => relationBlockReadonly.value,
  !relationAccess.m2aFieldReadonly.value && isJunctionUuid.value
);

watch(
  () => props.disabled,
  async () => {
    await nextTick();
    const editor = editorjsRef.value;
    if (!editor) return;
    // Editor.js exposes `blocks` only once isReady resolves, and `disabled` can flip while it is still starting.
    try {
      await editor.isReady;
    } catch {
      return;
    }
    broadcastToRelationBlocks(editor, 'onDisplayItemsChanged');
  }
);

async function initializeEditor(initialData: EditorJS.OutputData | null = sanitizeValue(props.value)) {
  await nextTick();
  if (!editorElement.value) return;

  const editor = new EditorJS({
    logLevel: "ERROR" as EditorJS.LogLevels,
    holder: editorElement.value,
    readOnly: false,
    placeholder: props.placeholder,
    minHeight: 72,
    onChange: (api: any, event: any) => emitValue(api, event),
    tools,
  });
  editorjsRef.value = editor;
  for (const type of DISABLED_BLOCKED_EVENTS) {
    editorElement.value.addEventListener(type, preventDisabledEditorInput, true);
  }
  for (const type of RELATION_BLOCK_STRUCTURE_EVENTS) {
    editorElement.value.addEventListener(type, preventLockedRelationBlockStructure, true);
  }

  try {
    await editor.isReady;
    if (initialData) await editor.render(initialData);
    if (props.autofocus && editorjsRef.value === editor) editor.focus();
  } catch (error) {
    if (editorjsRef.value === editor) unexpectedError(error);
  }
}

async function destroyEditor() {
  for (const type of DISABLED_BLOCKED_EVENTS) {
    editorElement.value?.removeEventListener(type, preventDisabledEditorInput, true);
  }
  for (const type of RELATION_BLOCK_STRUCTURE_EVENTS) {
    editorElement.value?.removeEventListener(type, preventLockedRelationBlockStructure, true);
  }

  const editor = editorjsRef.value;
  editorjsRef.value = undefined;
  if (!editor) return;

  try {
    await editor.isReady;
    editor.destroy();
  } catch (error) {
    if (!isUnmounted) unexpectedError(error);
  }
}

onMounted(async () => {
  await initializeEditor();
});

onUnmounted(() => {
  isUnmounted = true;
  void destroyEditor();
});

// Editor.js readOnly is not used (not every tool supports it), so a disabled field blocks
// content changes here instead. beforeinput covers typing, deletion, paste, cut and drop;
// keydown covers Editor.js's own shortcuts (Enter splits, Backspace merges/deletes blocks).
const DISABLED_BLOCKED_EVENTS = ['keydown', 'beforeinput', 'paste', 'cut', 'drop'] as const;
const RELATION_BLOCK_STRUCTURE_EVENTS = ['click', 'keydown', 'cut'] as const;
const NAVIGATION_KEYS = new Set([
  'Tab', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Home', 'End', 'PageUp', 'PageDown', 'Shift', 'Control', 'Alt', 'Meta',
]);

function preventDisabledEditorInput(event: Event) {
  if (!props.disabled) return;
  const target = event.target;
  if (target instanceof Element && target.closest('button')) return;

  // Navigation and copy keep their browser default (Tab must leave the field) but are hidden
  // from Editor.js, whose handlers would otherwise open the toolbox or select blocks.
  if (event instanceof KeyboardEvent) {
    const isCopy = (event.ctrlKey || event.metaKey) && ['c', 'a'].includes(event.key.toLowerCase());
    if (NAVIGATION_KEYS.has(event.key) || isCopy) {
      event.stopPropagation();
      return;
    }
  }

  event.preventDefault();
  event.stopImmediatePropagation();
}

function preventLockedRelationBlockStructure(event: Event) {
  if (!relationBlockReadonly.value || !isLockedRelationBlockSelected()) return;

  const isStructuralClick = event.type === 'click'
    && event.target instanceof Element
    && Boolean(event.target.closest(
      '.ce-toolbar__settings-btn, [data-item-name="delete"], [data-item-name="move-up"], [data-item-name="move-down"]'
    ));
  const isStructuralKey = event instanceof KeyboardEvent
    && (event.key === 'Backspace' || event.key === 'Delete');
  const isCut = event.type === 'cut';
  if (!isStructuralClick && !isStructuralKey && !isCut) return;

  event.preventDefault();
  event.stopImmediatePropagation();
}

function isLockedRelationBlockSelected(): boolean {
  if (!editorjsRef.value) return false;
  const index = editorjsRef.value.blocks.getCurrentBlockIndex();
  return editorjsRef.value.blocks.getBlockByIndex(index)?.name === 'relationBlock';
}

watch(
  () => props.value,
  async (newVal: any, oldVal: any) => {
    const wasSelfUpdate = haveValuesChanged.value;
    haveValuesChanged.value = false;

    if (wasSelfUpdate) return;

    if (!editorjsRef.value) {
      await initializeEditor(sanitizeValue(newVal));
      return;
    }

    if (fileHandler.value !== null) return;

    if (selectingFrom.value !== null) return;
    if (editModalActive.value) return;
    if (_pendingAddExisting.value !== null) return;

    if (isEqual(newVal?.blocks, oldVal?.blocks)) return;

    await renderExternalValue(sanitizeValue(newVal));
  }
);

// HOLD: verify overlapping render behavior against Editor.js 2.28.2 BlocksAPI.render, BlockManager.clear, and renderer source.
let renderInFlight = false;
let queuedRender: { value: EditorJS.OutputData | null } | null = null;

async function renderExternalValue(value: EditorJS.OutputData | null) {
  if (!editorjsRef.value) return;
  queuedRender = { value };
  if (renderInFlight) return;

  renderInFlight = true;
  try {
    while (queuedRender) {
      const next: { value: EditorJS.OutputData | null } = queuedRender;
      queuedRender = null;
      try {
        const editor = editorjsRef.value;
        if (!editor) continue;
        await editor.isReady;
        if (editorjsRef.value !== editor) continue;
        if (next.value) {
          await editor.render(next.value);
        } else {
          editor.clear();
        }
      } catch (err: any) {
        unexpectedError(err);
      }
    }
  } finally {
    renderInFlight = false;
  }
}

async function emitValue(context: EditorJS.API, _event: CustomEvent) {
  if (props.disabled || !context || !context.saver) return;
  haveValuesChanged.value = true;

  try {
    const result: EditorJS.OutputData = await context.saver.save();
    if (props.disabled) {
      haveValuesChanged.value = false;
      return;
    }

    if (!result || result.blocks.length < 1) {
      await commitBlocks([]);
      emit("input", null);
      return;
    }

    const blocksChanged = !isEqual(result.blocks, props.value?.blocks);

    if (!blocksChanged) {
      haveValuesChanged.value = false;
      return;
    }

    // HOLD: verify v-form setFieldValue ordering against the deployed Directus form update path.
    await commitBlocks(result.blocks);

    emit("input", result);
  } catch (err: any) {
    unexpectedError(err);
    haveValuesChanged.value = false;
  }
}

function sanitizeValue(value: any): EditorJS.OutputData | null {
  if (!value || typeof value !== "object" || !value.blocks || value.blocks.length < 1) return null;

  // we use cloneDeep to recursively clone the object
  return cloneDeep({
    time: value?.time || Date.now(),
    version: value?.version || "0.0.0",
    blocks: value.blocks,
  });
}
</script>

<style lang="scss">
@import "./css/editorjs-overrides.css";
</style>

<style lang="scss" scoped>
.btn--default {
	color: #fff !important;
	background-color: #0d6efd;
	border-color: #0d6efd;
}

.btn--gray {
	color: #fff !important;
	background-color: #7c7c7c;
	border-color: #7c7c7c;
}

.actions {
	margin-top: 12px;
	display: flex;
	gap: 8px;
}

.input-block-editor > div:first-child {
	border-radius: var(--theme--border-radius);
	padding: var(--theme--form--field--input--padding)
		max(1.8125rem, calc(var(--theme--form--field--input--padding) + 0.875rem));
}

.disabled {
	pointer-events: none;

	&:not(.non-editable) {
		color: var(--theme--form--field--input--foreground-subdued);
		background-color: var(--theme--form--field--input--background-subdued);
		border-color: var(--theme--form--field--input--border-color);
	}
}

.bordered {
	border: var(--theme--border-width) solid var(--theme--form--field--input--border-color);

	&:not(.disabled) {
		background-color: var(--theme--form--field--input--background);

		&:hover {
			border-color: var(--theme--form--field--input--border-color-hover);
		}

		&:focus-within {
			outline: var(--focus-ring-width) solid var(--theme--form--field--input--focus-ring-color);
			outline-offset: var(--focus-ring-offset-invert);
		}
	}
}

.monospace {
	font-family: var(--theme--fonts--monospace--font-family);
}

.serif {
	font-family: var(--theme--fonts--serif--font-family);
}

.sans-serif {
	font-family: var(--theme--fonts--sans--font-family);
}

.uploader-drawer-content {
	padding: var(--content-padding);
	padding-block-end: var(--content-padding);
}

.uploader-preview-image {
	margin-block-end: var(--theme--form--row-gap);
	background-color: var(--theme--background-normal);
	border-radius: var(--theme--border-radius);
}

.uploader-preview-image img {
	display: block;
	inline-size: auto;
	max-inline-size: 100%;
	block-size: auto;
	max-block-size: 40vh;
	margin: 0 auto;
	object-fit: contain;
}
</style>