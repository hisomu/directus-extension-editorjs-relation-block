const STOCK_IMAGE_FIELDS = new Set([
  "file",
  "caption",
  "withBorder",
  "withBackground",
  "stretched",
]);

export function preserveUnknownImageData<T extends object>(
  savedData: T,
  originalData: Record<string, unknown>,
): T & Record<string, unknown> {
  const legacyFields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(originalData)) {
    if (!STOCK_IMAGE_FIELDS.has(key)) legacyFields[key] = value;
  }

  return Object.assign({}, savedData, legacyFields);
}
