import { computed, type ComputedRef, type Ref } from "vue";
import { useStores } from "@directus/extensions-sdk";

export type RelationAccess = {
  relationsLocked: ComputedRef<boolean>;
  m2aFieldReadonly: ComputedRef<boolean>;
};

/**
 * Owns the read-only rules for M2A relation actions.
 * A read-only M2A field leaves editor text editable but locks relation changes.
 */
export function useRelationAccess(
  fieldDisabled: Ref<boolean>,
  collection: Ref<string | null>,
  field: Ref<string | null>,
): RelationAccess {
  const { useFieldsStore } = useStores();
  const fieldsStore = useFieldsStore();

  const m2aFieldReadonly = computed(() => {
      if (!collection.value || !field.value) return false;
      return fieldsStore.getField(collection.value, field.value)?.meta?.readonly === true;
  });

  return {
    m2aFieldReadonly,
    relationsLocked: computed(() => {
      return fieldDisabled.value || m2aFieldReadonly.value;
    }),
  };
}
