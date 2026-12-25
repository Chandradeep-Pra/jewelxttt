import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Folder,
  FolderPlus,
  Gem,
  Layers,
  ListTree,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import CategoryTree from './components/CategoryTree';
import EntryDialog from './components/EntryDialog';
import { ValuePicker } from './components/ui/ValuePicker';
import { nameError, pathTo } from './catalogue';

export default function Categories({ data, edit, id, navigation, footer }) {
  const select = (id) => {
    location.hash = id ? 'category/' + id : 'categories';
  };
  const [expanded, setExpanded] = useState(() => new Set(['earrings']));
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const title = useRef(null);
  const previousId = useRef(id);
  const { categories, groups } = data;
  const current = categories.find((row) => row.id === id);
  const path = pathTo(categories, id);
  const children = categories.filter((row) => row.parentId === (current?.id ?? null));
  const filters = Object.entries(current?.filters || {});
  const matches = search.trim()
    ? categories.filter((row) => row.name.toLowerCase().includes(search.trim().toLowerCase()))
    : [];
  useEffect(() => {
    if (id)
      setExpanded(
        (old) =>
          new Set([
            ...old,
            ...pathTo(categories, id)
              .slice(0, -1)
              .map((row) => row.id),
          ]),
      );
    if (previousId.current !== id) title.current?.focus();
    previousId.current = id;
  }, [id]); // Expand ancestors when navigating, including browser Back.
  function updateCategory(patch, vocabulary = groups) {
    edit({
      ...data,
      groups: vocabulary,
      categories: categories.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    });
  }
  function changeFilter(groupId, selected, vocabulary) {
    updateCategory({ filters: { ...current.filters, [groupId]: selected } }, vocabulary);
  }
  function toggle(node) {
    setExpanded((old) => {
      const next = new Set(old);
      if (next.has(node)) next.delete(node);
      else next.add(node);
      return next;
    });
  }
  function openCategory(parentId) {
    setDialog({ type: 'category', parentId });
  }
  function submitEntry(value) {
    if (dialog.type === 'category') {
      const error = nameError(
        value,
        categories.filter((row) => row.parentId === dialog.parentId).map((row) => row.name),
      );
      if (error) return error;
      const node = { id: crypto.randomUUID(), parentId: dialog.parentId, name: value, filters: {} };
      edit({ ...data, categories: [...categories, node] });
      setSearch('');
      select(node.id);
    } else if (dialog.type === 'filter') {
      if (!value) return 'Choose a filter or enter a new filter name.';
      const existing = groups.find((group) => group.name.toLowerCase() === value.toLowerCase());
      if (existing && Object.hasOwn(current.filters, existing.id))
        return 'This category already uses that filter.';
      const group = existing || { id: crypto.randomUUID(), name: value, values: [] };
      changeFilter(group.id, [], existing ? groups : [...groups, group]);
    } else {
      const group = groups.find((item) => item.id === dialog.groupId);
      const existing = group.values.find((item) => item.toLowerCase() === value.toLowerCase());
      if (!value) return 'Enter a filter value.';
      if (existing && current.filters[group.id].includes(existing))
        return 'This value is already selected.';
      const nextGroups = existing
        ? groups
        : groups.map((item) =>
            item.id === group.id ? { ...item, values: [...item.values, value] } : item,
          );
      changeFilter(group.id, [...current.filters[group.id], existing || value], nextGroups);
    }
  }
  const parentPath =
    dialog?.type === 'category'
      ? pathTo(categories, dialog.parentId)
          .map((row) => row.name)
          .join(' / ')
      : '';
  return (
    <>
      <div className="workspace">
        <aside id="admin-sidebar" className="sidebar" aria-label="Category navigation">
          <div className="category-navigation">{navigation}</div>
          <div className="side-title">
            <div>
              <ListTree />
              <h2>Category tree</h2>
            </div>
            <button
              className="icon-button add-root"
              title="Add category"
              aria-label="Add root category"
              onClick={() => openCategory(null)}
            >
              <Plus size={18} />
            </button>
          </div>
          <label className="tree-search">
            <Search size={16} />
            <input
              aria-label="Search categories"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories"
            />
            {search && (
              <button aria-label="Clear search" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </label>
          <nav className="tree-scroll" aria-label="Category tree">
            {search.trim() ? (
              <ul className="matches">
                {matches.map((row) => (
                  <li key={row.id}>
                    <button
                      onClick={() => {
                        select(row.id);
                        setSearch('');
                      }}
                    >
                      <Folder size={17} />
                      <span>
                        {row.name}
                        <small>
                          {pathTo(categories, row.parentId)
                            .map((parent) => parent.name)
                            .join(' / ')}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
                {!matches.length && <li className="muted">No matching categories</li>}
              </ul>
            ) : (
              <CategoryTree
                {...{ categories, expanded }}
                current={id}
                onToggle={toggle}
                onSelect={select}
              />
            )}
          </nav>
        </aside>
        <main>
          <nav className="crumbs" aria-label="Breadcrumb">
            <button onClick={() => select(null)}>
              <Layers size={15} /> Categories
            </button>
            {path.map((row, i) => (
              <span key={row.id}>
                <ChevronRight size={13} />
                {i < path.length - 1 ? (
                  <button onClick={() => select(row.id)}>{row.name}</button>
                ) : (
                  <strong>{row.name}</strong>
                )}
              </span>
            ))}
          </nav>
          <section className="editor" key={id || 'root'}>
            {current && (
              <button className="back" onClick={() => select(current.parentId)}>
                <ArrowLeft size={16} />
                {path.at(-2)?.name || 'Categories'}
              </button>
            )}
            <div className="page-heading">
              <div>
                <div className="section-label">
                  <Layers size={14} />
                  {current ? 'Category' : 'Catalogue'}
                </div>
                <h1 ref={title} tabIndex={-1}>
                  {current ? current.name || 'Untitled category' : 'Categories'}
                </h1>
              </div>
              <button className="button outlined" onClick={() => openCategory(current?.id ?? null)}>
                <FolderPlus size={17} />
                {current ? 'Add subcategory' : 'Add category'}
              </button>
            </div>
            {current && (
              <>
                <section className="details">
                  <label htmlFor="category-name">Category name</label>
                  <input
                    id="category-name"
                    maxLength={80}
                    value={current.name}
                    onChange={(e) => updateCategory({ name: e.target.value })}
                  />
                </section>
                <section className="filters">
                  <div className="section-heading">
                    <h2>Category filters</h2>
                    <button className="button" onClick={() => setDialog({ type: 'filter' })}>
                      <Plus size={16} />
                      Add filter
                    </button>
                  </div>
                  {filters.map(([key, selected]) => {
                    const group = groups.find((item) => item.id === key);
                    return (
                      <div className="filter-row" key={key}>
                        <div className="filter-header">
                          <div className="filter-name">
                            {key === 'metal' ? <Gem size={19} /> : <SlidersHorizontal size={18} />}
                            <h3>{group.name}</h3>
                          </div>
                          <button
                            className="text-button"
                            aria-label={'Add value to ' + group.name}
                            onClick={() => setDialog({ type: 'value', groupId: key })}
                          >
                            <Plus size={15} />
                            Add value
                          </button>
                        </div>
                        <ValuePicker
                          group={group}
                          selected={selected}
                          onChange={(values) => changeFilter(key, values)}
                        />
                      </div>
                    );
                  })}
                  {!filters.length && <p className="empty">No filters assigned.</p>}
                </section>
              </>
            )}
            {(!current || children.length > 0) && (
              <section className="child-section">
                {current && <h2>Subcategories</h2>}
                <ul>
                  {children.map((child) => (
                    <li key={child.id}>
                      <button onClick={() => select(child.id)}>
                        <Folder size={17} />
                        {child.name || 'Untitled category'}
                        <ChevronRight size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </section>
          {footer}
        </main>
      </div>
      {dialog && (
        <EntryDialog
          title={
            dialog.type === 'category'
              ? dialog.parentId
                ? 'Add subcategory'
                : 'Add category'
              : dialog.type === 'filter'
                ? 'Add filter'
                : 'Add filter value'
          }
          label={
            dialog.type === 'category'
              ? 'Category name'
              : dialog.type === 'filter'
                ? 'Filter name'
                : 'Value'
          }
          context={
            dialog.type === 'category'
              ? 'Parent · ' + (parentPath || 'Catalogue')
              : dialog.type === 'value'
                ? current.name + ' / ' + groups.find((group) => group.id === dialog.groupId).name
                : current.name
          }
          choices={
            dialog.type === 'filter'
              ? groups
                  .filter((group) => !Object.hasOwn(current.filters, group.id))
                  .map((group) => group.name)
              : null
          }
          action={dialog.type === 'value' ? 'Add and select' : 'Add'}
          onSubmit={submitEntry}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
