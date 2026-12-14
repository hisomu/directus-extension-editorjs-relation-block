// Wrapper around useRelationMultiple for EditorJS relation blocks
// Adds modal management and utility functions needed by relation block widget

import { ref, computed, inject, watchEffect } from "vue";
import { get, isEmpty } from "lodash";
import { v4 as uuidv4 } from 'uuid';
import { useRelationM2A } from "../core-clones/composables/use-relation-m2a";
import { useRelationMultiple, type DisplayItem } from "../core-clones/composables/use-relation-multiple";
import type { Ref, ComputedRef } from "vue";
import type { RelationReference, RelationReferenceAttributes } from "../types";

	export function useRelationReference({
	m2aField,
	itemCollection,
	itemPrimaryKey,
	updateM2aField,
}: RelationReferenceAttributes): RelationReference {
	// Other values from this collection item
	const values: Ref = inject("values", ref({}));
	
	// Get/set the M2A reference
	const value = computed({
		get: () => values.value[m2aField.value],
		set: (val) => updateM2aField(val),
	});
	
	// Get relation info
	const { relationInfo } = useRelationM2A(itemCollection, m2aField);
	
	const junctionPrimaryKeyField = computed(() => 
		relationInfo.value?.junctionPrimaryKeyField.field || ''
	);

	const allowedCollections = computed(() => {
		if (!relationInfo.value) return [];
		return relationInfo.value.allowedCollections.filter(
			(collection) => collection.meta?.singleton !== true
		);
	});

	const errors = ref<string[]>([]);

	// Validate that the junction PK is uuid — required for client-side UUID generation.
	// Uses watchEffect so it runs once the relation store has populated relationInfo
	// (which may be undefined on first setup if stores aren't ready yet).
	watchEffect(() => {
		if (!relationInfo.value) return;
		if (relationInfo.value.junctionPrimaryKeyField?.type !== 'uuid') {
			const msg = 'The junction collection\'s primary key field must be of type "uuid". Please update the field type in the data model settings.';
			if (!errors.value.includes(msg)) {
				errors.value.push(msg);
			}
		}
	});
	
	const templates: ComputedRef<Record<string, any>> = computed(() => {
		if (!relationInfo.value) return {};
		const templates: Record<string, string> = {};
		
		for (const collection of allowedCollections.value) {
			const primaryKeyField =
				relationInfo.value.relationPrimaryKeyFields[collection.collection];
			templates[collection.collection] =
				collection.meta?.display_template || `{{${primaryKeyField?.field}}}`;
		}
		
		return templates;
	});
	
	// Create preview query for useRelationMultiple.
	// For M2A, loadSelectedDisplayM2A strips the "item:collection." prefix from
	// each field to build the fetch query for the related collection. Using '*'
	// alone means no fields pass the prefix filter and only the PK is fetched.
	// We must include "item:collection.*" for each allowed collection so the
	// full record is fetched when an existing item is selected.
	const previewQuery = computed(() => {
		const info = relationInfo.value;
		const baseFields = ['*'];
		if (info?.type === 'm2a' && info.junctionField?.field && info.allowedCollections?.length) {
			for (const col of info.allowedCollections) {
				baseFields.push(`${info.junctionField.field}:${col.collection}.*`);
				const template = col.meta?.display_template;
				const templateFields = template
					? Array.from(template.matchAll(/\{\{\s*([^}]+)\s*\}\}/g), (match) => match[1].trim())
					: [];
				for (const field of templateFields) {
					if (!field.startsWith('$')) {
						baseFields.push(`${info.junctionField.field}:${col.collection}.${field}`);
					}
				}
			}
		}
		return {
			fields: baseFields,
			limit: -1,
		};
	});
	
	// Use Directus useRelationMultiple for all the core logic
	const {
		displayItems,
		fetchState,
		update,
		create,
		remove,
		select,
		isItemSelected,
		getItemEdits,
		createLength,
		fetchedSelectItems,
		rawCreate,
	} = useRelationMultiple(value, previewQuery as Ref<any>, relationInfo, itemPrimaryKey);

	const getCreateLength = () => createLength.value;
	
	// Modal state management
	const editModalActive = ref(false);
	const currentlyEditing = ref<string | number | null>(null);
	const relatedPrimaryKey = ref<string | number | null>(null);
	const selectingFrom = ref<string | null>(null);
	const editsAtStart = ref<Record<string, any>>({});
	let editingItem: DisplayItem | null = null;
	let newItem = false;
	
	function createItem(collection: string) {
		if (!relationInfo.value) return;
		
		currentlyEditing.value = null;
		relatedPrimaryKey.value = null;
		
		editsAtStart.value = {
			[relationInfo.value.collectionField.field]: collection,
			[relationInfo.value.junctionField.field]: {},
		};
		
		newItem = true;
		editModalActive.value = true;
	}
	
	function editItem(item: DisplayItem) {
		if (!relationInfo.value) return;
		
		const relationPkField =
			relationInfo.value.relationPrimaryKeyFields[item[relationInfo.value.collectionField.field]]?.field;
		
		const junctionField = relationInfo.value.junctionField.field;
		const junctionPkField = relationInfo.value.junctionPrimaryKeyField.field;
		
		newItem = false;
		editingItem = item;
		
		// Build editsAtStart like list-m2a: spread existing edits but strip internal $-keys
		const rawEdits = getItemEdits(item);
		const cleanEdits: Record<string, any> = {};
		for (const [k, v] of Object.entries(rawEdits)) {
			if (!k.startsWith('$')) cleanEdits[k] = v;
		}

		editsAtStart.value = {
			...cleanEdits,
			[relationInfo.value.collectionField.field]: item[relationInfo.value.collectionField.field],
		};
		
		editModalActive.value = true;
		
		if (item?.$type === 'created') {
			// Never fetch the junction row for pending-create items — the client-generated UUID
			// doesn't exist in the DB yet, so setting currentlyEditing would cause drawer-item
			// to fire a GET that returns 403.
			// - "Add Existing" items: junctionField contains { [relatedPkField]: pk }, so
			//   relatedPrimaryKey is populated and drawer-item fetches the related item.
			// - "Create New" items: junctionField is {}, so relatedPrimaryKey stays null
			//   and drawer-item opens in new-item mode — unchanged behaviour.
			currentlyEditing.value = null;
			relatedPrimaryKey.value = relationPkField
				? get(item, [junctionField, relationPkField], null)
				: null;
		} else {
			if (!relationPkField) return;
			currentlyEditing.value = get(item, [junctionPkField], null);
			relatedPrimaryKey.value = get(item, [junctionField, relationPkField], null);
		}
	}
	
	function stageEdits(item: Record<string, any>): string | null {
		if (isEmpty(item)) return null;
		
		if (newItem) {
			// Assign a client-generated UUID so the block can find this row
			// before and after the parent item is saved to DB.
			const junctionPkField = relationInfo.value?.junctionPrimaryKeyField?.field;
			if (junctionPkField) {
				item[junctionPkField] = uuidv4();
				create(item);
				return item[junctionPkField];
			}
			create(item);
			return null;
		} else {
			// Merge $type/$index from the original item so update() knows which
			// array slot to patch (create[] for selected items, update[] for saved ones)
			const tracking: Record<string, any> = {};
			if (editingItem?.$type !== undefined) tracking.$type = editingItem.$type;
			if (editingItem?.$index !== undefined) tracking.$index = editingItem.$index;
			if (editingItem?.$edits !== undefined) tracking.$edits = editingItem.$edits;
			update({ ...item, ...tracking });
			editingItem = null;
			return null;
		}
		editingItem = null;
		return null;
	}
	
	function hasAllowedCollection(item: DisplayItem) {
		const info = relationInfo.value;
		if (!info) return false;
		return (
			allowedCollections.value.findIndex(
				(coll) => coll.collection === item[info.collectionField.field],
			) !== -1
		);
	}

	/**
	 * Single-select an existing related item from the drawer.
	 * Builds a junction row with a client-generated UUID, calls create(), and
	 * returns the UUID + collection so the caller can setItemKey() on the block.
	 */
	function selectItem(item: any, collection: string): { uuid: string; collection: string } | null {
		const relatedPk = Array.isArray(item) ? item[0] : item;
		if (relatedPk === undefined || relatedPk === null) return null;

		const info = relationInfo.value!;
		const junctionPkField = info.junctionPrimaryKeyField.field;
		const collectionField = info.collectionField.field;
		const junctionField = info.junctionField.field;
		const reverseJunctionField = info.reverseJunctionField.field;
		// drawer-collection emits either a scalar PK or an array of PKs; normalise to scalar
		// Get the PK field name of the related collection so we can wrap the value
		const relatedPkField = info.relationPrimaryKeyFields[collection]?.field;
		const uuid = uuidv4();
		const row: Record<string, any> = {
			[junctionPkField]: uuid,
			[collectionField]: collection,
			// Must be wrapped as an object, same structure useRelationMultiple.select() builds:
			// { [relatedPkField]: pk } — not a raw scalar, otherwise displayItems lookup
			// fails and Directus receives NaN when resolving the FK on save.
			[junctionField]: relatedPkField ? { [relatedPkField]: relatedPk } : relatedPk,
			// Including reverseJunctionField marks this item as "selected" (not just "created")
			// in useRelationMultiple, which triggers loadSelectedDisplayM2A to fetch the full
			// related item data (title, status, etc.) so blocks render with complete data
			// before the parent is saved to DB.
			[reverseJunctionField]: itemPrimaryKey.value,
		};
		create(row);
		return { uuid, collection };
	}
	
	function getCollectionName(item: DisplayItem): string | false | undefined {
		const info = relationInfo.value;
		if (!info) return false;
		const collectionKey = item[info.collectionField.field];
		const collection = allowedCollections.value.find(
			(coll) => coll.collection === collectionKey,
		);
		return collection?.name;
	}
	
	const hasPendingChanges = computed(() => {
		const v = value.value;
		if (!v || Array.isArray(v)) return false;
		const c = v as { create?: any[]; update?: any[]; delete?: any[] };
		return (c.delete?.length ?? 0) > 0 || (c.create?.length ?? 0) > 0 || (c.update?.length ?? 0) > 0;
	});

	return {
		templates,
		editModalActive,
		relationInfo,
		allowedCollections,
		currentlyEditing,
		relatedPrimaryKey,
		selectingFrom,
		editsAtStart,
		displayItems,
		fetchState,
		create,
		createItem,
		update,
		editItem,
		stageEdits,
		remove,
		getItemEdits,
		selectItem,
		getCreateLength,
		fetchedSelectItems,
		errors,
		hasPendingChanges,
	};
}
