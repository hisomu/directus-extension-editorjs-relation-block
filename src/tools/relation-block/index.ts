import { make } from './make';
import './index.css';

import { API, BlockTool, BlockToolData, OutputBlockData } from "@editorjs/editorjs";
const ToolboxIcon = "<svg width=\"18\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M10.59 13.41a1.99 1.99 0 0 0 2.82 0l3-3a2 2 0 0 0-2.82-2.82l-1.72 1.71-1.41-1.41 1.72-1.72a4 4 0 0 1 5.65 5.66l-3 3a4 4 0 0 1-5.66 0l-.71-.71 1.41-1.41.72.7Zm2.82-2.82a1.99 1.99 0 0 0-2.82 0l-3 3a2 2 0 0 0 2.82 2.82l1.72-1.71 1.41 1.41-1.72 1.72a4 4 0 0 1-5.65-5.66l3-3a4 4 0 0 1 5.66 0l.71.71-1.41 1.41-.72-.7Z\" fill=\"currentColor\"/></svg>";

export type RelationBlockConfig = {
  getAllowedCollections: () => any[];
  isRelationsLocked: () => boolean;
  getDisplayItems: () => any[];
  getFetchState: () => 'idle' | 'loading' | 'success' | 'error';
  getTemplates: () => Record<string, any>;
  getRelationInfo: () => any;
  getJunctionCollection: () => string;
  createItem: (collection: string) => void;
  editItem: (item: any) => void;
  removeItem: (item: any) => void;
  setSelectingFrom: (collection: string) => void;
};

export default class RelationBlock implements BlockTool {
  api: API;
  config: RelationBlockConfig;
  nodes: { wrapper: HTMLElement | null };
  _data: {
    id: string;
    collection: string;
  };
  _deletingBlock: boolean;
  _docClickHandlers: Array<(event: MouseEvent) => void>;
  _renderedKey: string | null;
  readOnly: boolean;

  constructor({ data, config, api, readOnly }: {
    data: OutputBlockData;
    config: any;
    api: API;
    readOnly?: boolean;
  }) {
    this.api = api;
    this.readOnly = readOnly || false;

    this.config = {
      getAllowedCollections: config.getAllowedCollections || (() => []),
      isRelationsLocked: config.isRelationsLocked || (() => false),
      getDisplayItems: config.getDisplayItems || (() => []),
      getFetchState: config.getFetchState || (() => 'idle'),
      getTemplates: config.getTemplates || (() => ({})),
      getRelationInfo: config.getRelationInfo || (() => undefined),
      getJunctionCollection: config.getJunctionCollection || (() => ''),
      createItem: config.createItem || (() => {}),
      editItem: config.editItem || (() => {}),
      removeItem: config.removeItem || (() => {}),
      setSelectingFrom: config.setSelectingFrom || (() => {}),
    };

    this.nodes = { wrapper: null };
    this._deletingBlock = false;
    this._docClickHandlers = [];
    this._renderedKey = null;

    const d = data as any;
    if (d?.id && typeof d.id === 'string' && d.id !== '' && d?.junction) {
      this._data = { id: d.id, collection: d.collection || '' };
    } else {
      this._data = { id: '', collection: '' };
    }
  }

  static get toolbox() {
    return {
      icon: ToolboxIcon,
      title: 'Relation',
    };
  }

  static get isReadOnlySupported() {
    return true;
  }

  /** Create a Material Symbols <i> element (same font Directus uses for v-icon) */
  _makeIcon(iconName: string, size = 24): HTMLElement {
    const i = document.createElement('i');
    i.dataset.icon = iconName;
    i.style.fontSize = `${size}px`;
    return i;
  }

  get CSS() {
    return {
      baseClass: this.api.styles.block,

      wrapper: 'relation-block',
      listItem: 'relation-block__list-item',
      collection: 'relation-block__collection',
      statusDot: 'relation-block__status-dot',
      itemText: 'relation-block__item-text',
      spacer: 'relation-block__spacer',
      itemActions: 'relation-block__item-actions',
      clearIcon: 'relation-block__clear-icon',
      deleted: 'deleted',
      empty: 'relation-block__empty',
      actions: 'relation-block__actions',
      btnGroup: 'relation-block__btn-group',
      btn: 'relation-block__btn',
      btnPrimary: 'relation-block__btn-primary',
      dropdown: 'relation-block__dropdown',
      dropdownMenu: 'relation-block__dropdown-menu',
      dropdownItem: 'relation-block__dropdown-item',
      dropdownIcon: 'relation-block__dropdown-icon',
      warningText: 'relation-block__warning-text',
    };
  }

  render(): HTMLElement {
    const wrapper = make('div', [this.CSS.baseClass, this.CSS.wrapper]);
    this.nodes.wrapper = wrapper;
    this._fillWrapper();
    return wrapper;
  }

  _fillWrapper() {
    if (!this.nodes.wrapper) return;

    const item = this._data.id !== '' ? this._findCurrentItem() : null;
    const fetchState = this.config.getFetchState();
    const renderableItem = item && (item.$type === 'created' || fetchState !== 'error');
    const renderedKey = renderableItem
      ? this._getRenderKey(item)
      : this._data.id === ''
        ? JSON.stringify([this._data.id, this._data.collection, this.isLocked()])
        : JSON.stringify([this._data.id, this._data.collection, fetchState, this.isLocked()]);
    if (renderedKey !== null && renderedKey === this._renderedKey && this.nodes.wrapper.firstChild) return;
    this._renderedKey = renderedKey;

    for (const handler of this._docClickHandlers) {
      document.removeEventListener('click', handler);
    }
    this._docClickHandlers = [];
    this.nodes.wrapper.innerHTML = '';

    if (this._data.id !== '') {
      if (renderableItem) {
        this.nodes.wrapper.classList.add('relation-block--has-item');
        this.nodes.wrapper.appendChild(this._renderListItem(item));
        return;
      }
      this.nodes.wrapper.classList.add('relation-block--has-item');
      if (fetchState === 'idle' || fetchState === 'loading') {
        this.nodes.wrapper.appendChild(make('div', this.CSS.empty, { textContent: 'Loading relation…' }));
        return;
      }

      const stateText = fetchState === 'error'
        ? 'Unable to load relation'
        : fetchState === 'success'
          ? 'Relation block item missing'
          : 'Loading relation…';
      const warningRow = make('div', this.CSS.listItem);
      warningRow.appendChild(make('span', this.CSS.warningText, { textContent: stateText }));
      warningRow.appendChild(make('div', this.CSS.spacer));
      if (fetchState === 'success' && !this.isLocked()) {
        const removeButton = make('button', this.CSS.clearIcon, {
          type: 'button',
          title: 'Remove missing relation',
          'aria-label': 'Remove missing relation',
        }) as HTMLButtonElement;
        removeButton.appendChild(this._makeIcon('delete'));
        removeButton.addEventListener('click', (event: Event) => {
          event.stopPropagation();
          this._deleteOwnBlock();
        });
        warningRow.appendChild(removeButton);
      }
      this.nodes.wrapper.appendChild(warningRow);
      return;
    }

    if (this._data.id === '' && this._data.collection !== '') {
      this.nodes.wrapper.classList.add('relation-block--has-item');
      this.nodes.wrapper.appendChild(make('div', this.CSS.empty, { textContent: 'Selecting…' }));
      return;
    }

    this.nodes.wrapper.classList.remove('relation-block--has-item');
    this.nodes.wrapper.appendChild(make('div', this.CSS.empty, { textContent: 'No relation selected' }));
    if (!this.isLocked()) {
      this.nodes.wrapper.appendChild(this._renderActions());
    }
  }

  _getRenderKey(item: any): string {
    const junctionField = this.config.getRelationInfo()?.junctionField?.field;
    const relatedItem = junctionField ? item[junctionField] : null;
    return JSON.stringify([
      this._data.id,
      this._data.collection,
      item.$type === 'deleted',
      this.isLocked(),
      relatedItem && typeof relatedItem === 'object' ? relatedItem.status ?? null : null,
      this._getItemDisplayText(item),
    ]);
  }

  _findCurrentItem(): any | null {
    if (!this._data.id) return null;
    const info = this.config.getRelationInfo();
    const junctionPkField = info?.junctionPrimaryKeyField?.field;
    if (!junctionPkField) return null;
    const items = this.config.getDisplayItems();
    const found = items.find((item: any) => item[junctionPkField] === this._data.id) ?? null;
    return found;
  }

  _renderListItem(item: any): HTMLElement {
    const listItem = make('div', this.CSS.listItem);
    const isDeleted = item.$type === 'deleted';
    if (isDeleted) listItem.classList.add(this.CSS.deleted);

    listItem.addEventListener('click', () => this._editRelation());

    listItem.appendChild(make('span', this.CSS.collection, {
      textContent: `${this._getCollectionName(this._data.collection)}:`,
    }));

    const info = this.config.getRelationInfo();
    const junctionField = info?.junctionField?.field;
    const relatedItem = junctionField ? item[junctionField] : null;
    if (relatedItem && typeof relatedItem === 'object' && relatedItem.status) {
      const dot = make('span', this.CSS.statusDot) as HTMLElement;
      dot.dataset.status = relatedItem.status;
      listItem.appendChild(dot);
    }

    const editButton = make('button', this.CSS.itemText, {
      type: 'button',
      textContent: this._getItemDisplayText(item),
      'aria-label': `Edit ${this._getItemDisplayText(item)}`,
      title: this.isLocked() ? 'View item' : 'Edit item',
    }) as HTMLButtonElement;
    editButton.addEventListener('click', (event: Event) => {
      event.stopPropagation();
      this._editRelation();
    });
    listItem.appendChild(editButton);
    listItem.appendChild(make('div', this.CSS.spacer));

    if (!this.isLocked()) {
      const itemActions = make('div', this.CSS.itemActions);
      const removeIcon = make('button', this.CSS.clearIcon, {
        type: 'button',
        title: isDeleted ? 'Restore' : 'Remove',
      }) as HTMLButtonElement;
      removeIcon.appendChild(this._makeIcon('delete'));
      removeIcon.addEventListener('click', (e: Event) => { e.stopPropagation(); this._removeRelation(); });
      itemActions.appendChild(removeIcon);
      listItem.appendChild(itemActions);
    }

    return listItem;
  }

  _renderActions(): HTMLElement {
    const actions = make('div', this.CSS.actions);
    const btnGroup = make('div', this.CSS.btnGroup);

    const allowedCollections = this.config.getAllowedCollections();

    if (allowedCollections.length === 1) {
      const col = allowedCollections[0].collection;
      const createBtn = make('button', [this.CSS.btn, this.CSS.btnPrimary], {
        type: 'button',
      }) as HTMLButtonElement;
      createBtn.appendChild(make('span', null, { textContent: 'Create New' }));
      createBtn.appendChild(this._makeIcon('arrow_drop_down'));
      createBtn.addEventListener('click', () => this._createInCollection(col));
      const selectBtn = make('button', [this.CSS.btn, this.CSS.btnPrimary], {
        type: 'button',
      }) as HTMLButtonElement;
      selectBtn.appendChild(make('span', null, { textContent: 'Add Existing' }));
      selectBtn.appendChild(this._makeIcon('arrow_drop_down'));
      selectBtn.addEventListener('click', () => this._selectFromCollection(col));
      btnGroup.appendChild(createBtn);
      btnGroup.appendChild(selectBtn);
    } else {
      btnGroup.appendChild(this._renderDropdown('Create New', true, allowedCollections, col => this._createInCollection(col)));
      btnGroup.appendChild(this._renderDropdown('Add Existing', true, allowedCollections, col => this._selectFromCollection(col)));
    }

    actions.appendChild(btnGroup);
    return actions;
  }

  _renderDropdown(label: string, isPrimary: boolean, collections: any[], onSelect: (col: string) => void): HTMLElement {
    const container = make('div', this.CSS.dropdown);
    const btnClass = isPrimary ? [this.CSS.btn, this.CSS.btnPrimary] : [this.CSS.btn];
    const button = make('button', btnClass, {
      type: 'button',
    }) as HTMLButtonElement;
    button.setAttribute('aria-haspopup', 'true');
    button.setAttribute('aria-expanded', 'false');
    button.appendChild(make('span', null, { textContent: label }));
    button.appendChild(this._makeIcon('arrow_drop_down'));
    const menu = make('div', this.CSS.dropdownMenu) as HTMLElement;
    menu.style.display = 'none';

    collections.forEach((coll: any) => {
      const menuItem = make('button', this.CSS.dropdownItem, {
        type: 'button',
      }) as HTMLButtonElement;
      const iconName = coll.icon || 'box';

      // Use the same Material Symbols font Directus uses for v-icon
      const iconEl = this._makeIcon(iconName);
      iconEl.classList.add(this.CSS.dropdownIcon);
      menuItem.appendChild(iconEl);

      const labelEl = make('span', null, { textContent: coll.name || coll.collection }) as HTMLElement;
      menuItem.appendChild(labelEl);
      menuItem.addEventListener('click', () => {
        onSelect(coll.collection);
        menu.style.display = 'none';
        button.setAttribute('aria-expanded', 'false');
        button.focus();
      });
      menu.appendChild(menuItem);
    });

    button.addEventListener('click', (e) => {
      e.stopPropagation();
      const visible = menu.style.display === 'block';
      document.querySelectorAll(`.${this.CSS.dropdownMenu}`).forEach(m => ((m as HTMLElement).style.display = 'none'));
      menu.style.display = visible ? 'none' : 'block';
      button.setAttribute('aria-expanded', visible ? 'false' : 'true');
      if (!visible) menu.querySelector<HTMLButtonElement>('button')?.focus();
    });
    const docHandler = (event: MouseEvent) => {
      if (!container.contains(event.target as Node)) {
        menu.style.display = 'none';
        button.setAttribute('aria-expanded', 'false');
      }
    };
    menu.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        menu.style.display = 'none';
        button.setAttribute('aria-expanded', 'false');
        button.focus();
        event.stopPropagation();
      }
    });
    document.addEventListener('click', docHandler);
    this._docClickHandlers.push(docHandler);

    container.appendChild(button);
    container.appendChild(menu);
    return container;
  }

  private isLocked(): boolean {
    return this.readOnly || this.config.isRelationsLocked();
  }

  _getCollectionName(collectionKey: string): string {
    return this.config.getAllowedCollections().find(c => c.collection === collectionKey)?.name || collectionKey;
  }

  _getItemDisplayText(item: any): string {
    const info = this.config.getRelationInfo();
    if (!info) return 'Item';

    const collectionField = info.collectionField?.field;
    const junctionField = info.junctionField?.field;
    const relatedCollection = collectionField ? item[collectionField] : null;
    const relatedItem = junctionField ? item[junctionField] : null;

    const templates = this.config.getTemplates();
    if (relatedCollection && templates[relatedCollection] && relatedItem) {
      const rendered = templates[relatedCollection].replace(/\{\{\s*([^}]+)\s*\}\}/g, (_m: string, f: string) => {
        const field = f.trim();
        if (field === 'status') return '';
        const v = field.split('.').reduce(
          (value: any, key: string) => value == null ? undefined : value[key],
          relatedItem,
        );
        return v != null ? String(v) : '';
      });
      if (rendered.trim()) return rendered;
    }

    if (relatedItem && typeof relatedItem === 'object') {
      if (relatedItem.title) return relatedItem.title;
      if (relatedItem.name) return relatedItem.name;
      if (relatedItem.label) return relatedItem.label;
      const pkField = info.relationPrimaryKeyFields?.[relatedCollection];
      if (pkField && relatedItem[pkField.field]) return `${this._getCollectionName(relatedCollection)} #${relatedItem[pkField.field]}`;
    }

    if (relatedItem != null && (typeof relatedItem === 'string' || typeof relatedItem === 'number')) {
      return `${this._getCollectionName(relatedCollection)} #${relatedItem}`;
    }

    return 'Item';
  }

  _createInCollection(collection: string | { collection: string }) {
    if (this.isLocked()) return;
    const col = typeof collection === 'object' ? collection.collection : collection;
    this._data.id = '';
    this._data.collection = col;
    this._fillWrapper();
    this.config.createItem(col);
  }

  _selectFromCollection(collection: string | { collection: string }) {
    if (this.isLocked()) return;
    const col = typeof collection === 'object' ? collection.collection : collection;
    this._data.id = '';
    this._data.collection = col;
    this._fillWrapper();
    this.config.setSelectingFrom(col);
  }

  _editRelation() {
    const item = this._findCurrentItem();
    if (item) this.config.editItem(item);
  }

  _removeRelation() {
    if (this.isLocked()) return;
    const item = this._findCurrentItem();
    if (item) this.config.removeItem(item);

    if (this._deleteOwnBlock() !== 'not-found') return;

    this._data.id = '';
    this._data.collection = '';
    this._fillWrapper();
  }

  _deleteOwnBlock(): 'requested' | 'already-requested' | 'not-found' {
    if (this._deletingBlock) return 'already-requested';
    // DOM structure: .ce-block > .ce-block__content > [this.nodes.wrapper]
    // block.holder is the outer .ce-block element.
    const ceBlock = this.nodes.wrapper?.parentElement?.parentElement ?? null;
    if (!ceBlock) return 'not-found';
    const count = this.api.blocks.getBlocksCount();
    for (let i = 0; i < count; i++) {
      const block = this.api.blocks.getBlockByIndex(i);
      if (block && block.holder === ceBlock) {
        this._deletingBlock = true;
        this.api.blocks.delete(i);
        return 'requested';
      }
    }
    return 'not-found';
  }

  /**
   * Called by interface.vue when the drawer is closed without a selection.
   * If this block is still pending, delete the block entirely so no empty
   * shell remains.
   */
  cancelPending() {
    if (this._data.id === '' && this._data.collection !== '') {
      if (this._deleteOwnBlock() !== 'not-found') return;
      this._data.id = '';
      this._data.collection = '';
      this._fillWrapper();
    }
  }

  /**
   * Called by EditorJS when the block is deleted and on full editor teardown.
   * Listener cleanup only: staging a junction delete here would also fire on teardown while the
   * saved content still references the row. interface.vue reconciles rows against the saved blocks.
   */
  destroy() {
    for (const handler of this._docClickHandlers) {
      document.removeEventListener('click', handler);
    }
    this._docClickHandlers = [];
  }

  /**
   * interface.vue watches displayItems and calls this on every relation block
   * when the list changes. Re-render so the item's latest data is displayed.
   */
  onDisplayItemsChanged() {
    this._fillWrapper();
  }

  save(): BlockToolData {
    if (!this._data.id) {
      // HOLD: verify empty-block handling in the deployed Directus field serialization and M2A reconciliation path.
      return {};
    }
    return {
      id: this._data.id,
      junction: this.config.getJunctionCollection(),
      collection: this._data.collection,
    };
  }

  validate(_savedData: BlockToolData): boolean {
    return true;
  }

  get data() { return this._data; }

  set data(data: any) {
    if (data?.id && typeof data.id === 'string' && data.id !== '' && data?.junction) {
      this._data = { id: data.id, collection: data.collection || '' };
    } else {
      this._data = { id: '', collection: '' };
    }
    if (this.nodes.wrapper) this._fillWrapper();
  }

  /**
   * Called by interface.vue after a drawer confirms (create or select).
   * Sets the junction UUID on this block so it transitions from
   * "selecting" state to "resolved" state.
   *
   * Only applies when this block is in "selecting" state (collection set, no id yet).
   * Broadcasts go to all relation blocks; this guard prevents hijacking already-resolved
   * blocks with the new UUID which would cause them to display the wrong item.
   */
  setItemKey({ id, collection }: { id: string; collection?: string }) {
    if (this._data.id !== '') return;
    if (this._data.collection === '') return;
    this._data.id = id;
    if (collection) this._data.collection = collection;
    this._fillWrapper();
  }
}
