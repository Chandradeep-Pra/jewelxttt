import { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, Circle, Globe, Layers, Package, PanelLeft, PanelLeftClose } from 'lucide-react';
import Categories from './Categories';
import Products from './Products.jsx';
import Website from './Website';
import { websiteProblem } from './websiteDraft';
import { initialCatalogue, nameError, readCatalogue, storageKey } from './catalogue';
import { productError, reference } from './products';
import './products.css';
import './website.css';

function subscribeRoute(changed) {
  window.addEventListener('hashchange', changed);
  return () => window.removeEventListener('hashchange', changed);
}
const getRoute = () => location.hash.slice(1);
function loadDraft() {
  try {
    return { data: readCatalogue(), error: '' };
  } catch {
    return {
      data: initialCatalogue(),
      error:
        'Your saved draft could not be read. Saving is unavailable until browser storage is restored.',
    };
  }
}

export default function App() {
  const [loaded] = useState(loadDraft);
  const [saved, setSaved] = useState(loaded.data);
  const [data, setData] = useState(loaded.data);
  const [message, setMessage] = useState(loaded.error);
  const [saving, setSaving] = useState(false);

  const route = useSyncExternalStore(subscribeRoute, getRoute);
  const [sidebarOpen, setSidebarOpen] = useState(() => !matchMedia('(max-width: 740px)').matches);
  const productView = route.startsWith('products') || route.startsWith('product/');
  const categoryView = route === 'categories' || route.startsWith('category/');
  const websiteView = !categoryView && !productView;
  const id = categoryView ? route.split('/')[1] : null;
  const { categories } = data;
  const dirty = data !== saved;
  useEffect(() => {
    document.title =
      (websiteView ? 'Web Preview' : categoryView ? 'Categories' : 'Products') + ' · Ranasaria Admin';
  }, [categoryView, websiteView]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  function edit(next) {
    setMessage('');
    setData(next);
  }
  async function save() {
    for (const row of categories) {
      const error = nameError(
        row.name,
        categories
          .filter((other) => other.id !== row.id && other.parentId === row.parentId)
          .map((other) => other.name),
      );
      if (error) {
        location.hash = 'category/' + row.id;
        setMessage(error);
        return;
      }
    }
    for (const product of data.products) {
      const error = productError(product);
      if (error) {
        location.hash = 'product/' + reference(product.id);
        setMessage(error);
        return;
      }
    }
    const invalid = websiteProblem(data.website, data);
    if (invalid) {
      location.hash = 'web/edit/banners/' + invalid.id;
      setMessage(invalid.message);
      return;
    }
    setSaving(true);
    try {
      const persist = () => {
        if (readCatalogue().revision !== saved.revision)
          throw new Error(
            'A newer draft was saved in another tab. Reload to open it before editing further.',
          );
        const next = {
          ...data,
          revision: saved.revision + 1,
          products: data.products.map((row) => ({ ...row, name: row.name.trim() })),
          categories: categories.map((row) => ({ ...row, name: row.name.trim() })),
        };
        localStorage.setItem(storageKey, JSON.stringify(next));
        setSaved(next);
        setData(next);
        setMessage('Draft saved on this device.');
      };
      if (navigator.locks) await navigator.locks.request(storageKey, persist);
      else persist();
    } catch (error) {
      setMessage(
        error.message.startsWith('A newer')
          ? error.message
          : 'Could not save on this device. Your changes are still open.',
      );
    } finally {
      setSaving(false);
    }
  }

  const navigation = (
    <nav
      className="module-nav"
      aria-label="Admin modules"
      onClick={(event) => {
        if (event.target.closest('a') && matchMedia('(max-width: 740px)').matches)
          setSidebarOpen(false);
      }}
    >
      <a href="#web/preview" aria-current={websiteView ? 'page' : undefined}>
        <Globe size={18} />
        Web Preview
      </a>
      <a href="#products" aria-current={productView ? 'page' : undefined}>
        <Package size={18} />
        Products
      </a>
      <a href="#categories" aria-current={categoryView ? 'page' : undefined}>
        <Layers size={18} />
        Categories
      </a>
    </nav>
  );
  const footer = (
    <footer className="save-bar">
      <span role="status" aria-live="polite">
        {message || (dirty ? 'Unsaved changes' : 'Draft on this device')}
      </span>
      <button
        className="button primary"
        disabled={saving || !dirty || !!loaded.error}
        onClick={save}
      >
        <Check size={16} />
        Save draft
      </button>
    </footer>
  );
  return (
    <div
      className={
        'app ' +
        (id ? 'has-detail' : 'at-root') +
        (sidebarOpen ? ' sidebar-open' : ' sidebar-closed')
      }
    >
      <header className="mast">
        <button
          className="icon-button sidebar-toggle"
          aria-expanded={sidebarOpen}
          aria-controls="admin-sidebar"
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          onClick={() => setSidebarOpen((open) => !open)}
        >
          {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeft size={20} />}
        </button>
        <div className="brand">Ranasaria</div>
        <span className="brand-rule" />
        <span className="mast-label">Catalogue admin</span>
        <span className="local">
          <Circle size={8} fill="currentColor" /> Local workspace
        </span>
      </header>
      {websiteView ? (
        <Website {...{ data, edit, route, navigation, footer }} />
      ) : categoryView ? (
        <Categories {...{ data, edit, id, navigation, footer }} />
      ) : (
        <Products {...{ data, edit, route, navigation, footer }} />
      )}
    </div>
  );
}
