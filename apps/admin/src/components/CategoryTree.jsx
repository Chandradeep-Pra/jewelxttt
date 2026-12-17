import { ChevronDown, ChevronRight, Folder, FolderOpen } from 'lucide-react';

export default function CategoryTree({
  categories,
  current,
  expanded,
  onToggle,
  onSelect,
  parentId = null,
}) {
  const rows = categories.filter((row) => row.parentId === parentId);
  return (
    <ul className="tree-list">
      {rows.map((row) => {
        const children = categories.some((child) => child.parentId === row.id);
        const open = expanded.has(row.id);
        const Icon = current === row.id ? FolderOpen : Folder;
        return (
          <li key={row.id}>
            <div className={'tree-row' + (current === row.id ? ' active' : '')}>
              {children ? (
                <button
                  type="button"
                  className="disclose"
                  aria-label={(open ? 'Collapse ' : 'Expand ') + row.name}
                  aria-expanded={open}
                  onClick={() => onToggle(row.id)}
                >
                  {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
              ) : (
                <span className="disclose-space" />
              )}
              <button
                type="button"
                className="node"
                aria-current={row.id === current ? 'page' : undefined}
                onClick={() => onSelect(row.id)}
              >
                <Icon size={18} />
                <span>{row.name || 'Untitled category'}</span>
              </button>
            </div>
            {children && open && (
              <CategoryTree
                {...{ categories, current, expanded, onToggle, onSelect }}
                parentId={row.id}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
