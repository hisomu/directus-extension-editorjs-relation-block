export function make(
  tagName: string,
  classNames: string | string[] | null = null,
  attributes: any = {}
) {
  const el: any = document.createElement(tagName);

  if (Array.isArray(classNames)) {
    el.classList.add(...classNames);
  } else if (classNames) {
    el.classList.add(classNames);
  }

  for (const attrName in attributes) {
    el[attrName] = attributes[attrName];
  }

  return el;
}
