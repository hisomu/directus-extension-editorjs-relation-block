import type { Ref, ComputedRef } from "vue";
import type { PrimaryKey } from "@directus/types";
import type { RelationM2A } from "../core-clones/composables/use-relation-m2a.js";
import type { Collection } from "../core-clones/types/collections";
import type { DisplayItem } from "../core-clones/composables/use-relation-multiple";

export type RelationReferenceAttributes = {
    m2aField: Ref<string>;
    itemCollection: Ref<string>;
    itemPrimaryKey: Ref<PrimaryKey>;
    updateM2aField: (value: JSON) => void;
};

export type RelationReference = {
    templates: ComputedRef<Record<string, any>>;
    editModalActive: Ref<boolean>;
    relationInfo: ComputedRef<RelationM2A | undefined>;
    allowedCollections: ComputedRef<Collection[]>;
    currentlyEditing: Ref<string | number | null>;
    relatedPrimaryKey: Ref<string | number | null>;
    selectingFrom: Ref<string | null>;
    editsAtStart: Ref<Record<string, any>>;
    displayItems: ComputedRef<DisplayItem[]>;
    fetchState: Ref<"idle" | "loading" | "success" | "error">;
    create: (...items: Record<string, any>[]) => void;
    selectItem: (item: any, collection: string) => { uuid: string; collection: string } | null;
    update: (...items: DisplayItem[]) => void;
    remove: (...items: DisplayItem[]) => void;
    getItemEdits: (item: DisplayItem) => Record<string, any>;
    createItem: (collection: string) => void;
    editItem: (item: DisplayItem) => void;
    stageEdits: (item: Record<string, any>) => string | null;
    getCreateLength: () => number;
    fetchedSelectItems: Ref<Record<string, any>[]>;
    errors: Ref<string[]>;
    hasPendingChanges: ComputedRef<boolean>;
};