import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  PanelLeft,
  Check,
  Globe,
  Layers,
  Package,
  Images,
  Store,
  MessagesSquare,
  Users,
  Gift,
  History,
  Settings2,
  ChevronRight,
  ChevronDown,
  LogOut,
  ArrowUpRight,
  ShieldCheck,
  CloudUpload,
  Coins,
  Menu,
  X,
} from 'lucide-react';
import { BrandMark } from '../../../src/components/BrandMark';
import Website from './Website';
import Products from './Products.jsx';
import Categories from './Categories';
import { loadWorkspace, commit } from './storage';
import { changes, problems, formatDate } from './workspace';
import { useRecords } from './records';
import { Media, ShowroomEditor, Rates, Settings } from './Manage';
import { Customers, Enquiries, Rewards } from './Customers';
import './products.css';
import './website.css';

const groups = [
  [
    'Storefront',
    ['web', 'Web Preview', Globe],
    ['products', 'Products', Package],
    ['categories', 'Categories', Layers],
    ['media', 'Media library', Images],
    ['showroom', '3D showroom', Store],
  ],
  [
    'Customers',
    ['enquiries', 'Enquiries', MessagesSquare],
    ['customers', 'Customers', Users],
    ['rewards', 'Spin & rewards', Gift],
  ],
  [
    'Manage',
    ['rates', 'Metal rates', Coins],
    ['history', 'Publishing', History],
    ['settings', 'Settings', Settings2],
  ],
];
const titles = Object.fromEntries(
  groups.flatMap(([, ...links]) => links.map(([id, title]) => [id, title])),
);
const modules = {
  media: Media,
  showroom: ShowroomEditor,
  rates: Rates,
  settings: Settings,
  enquiries: Enquiries,
  customers: Customers,
  rewards: Rewards,
  history: Publishing,
};
const subscribe = (fn) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};
const routeOf = () => location.hash.slice(1) || 'web/preview';
const compact = () => window.matchMedia('(max-width:740px)').matches;

function Publishing({ data, history, dirty, save, saving, publish, restore, role }) {
  const issues = problems(data, true);
  const latest = history[0];
  const updated = changes(data, latest?.data);
  return (
    <>
      <section className="panel">
        <div className="row spread">
          <h2>Review changes</h2>
          <span className="tag">Browser preview</span>
        </div>
        <p>
          Publishing updates the shop preview on this device. Your public website stays unchanged.
        </p>
        <div className="tokens">
          {updated.map((title) => (
            <span className="tag" key={title}>
              {title}
            </span>
          ))}
        </div>
        {issues.length > 0 ? (
          <div className="issues">
            <h3>Before you publish</h3>
            {issues.map(({ route, message }, i) => (
              <a className="line-link" key={i} href={'#' + route}>
                {message}
                <ChevronRight size={16} />
              </a>
            ))}
          </div>
        ) : (
          <p className="row ok">
            <Check size={18} />
            {updated.length ? 'Ready for review' : 'Up to date'}
          </p>
        )}
        <div className="row">
          {role !== 'Manager' ? (
            <p>Only a manager can publish.</p>
          ) : dirty ? (
            <button className="button primary" onClick={save} disabled={saving}>
              Save draft first
            </button>
          ) : (
            <button
              className="button primary"
              disabled={saving || issues.length > 0 || !updated.length}
              onClick={publish}
            >
              <CloudUpload size={17} />
              Publish locally
            </button>
          )}
          {latest && (
            <a
              className="button"
              href="./website-preview.html?published"
              target="_blank"
              rel="noreferrer"
            >
              View published shop
              <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </section>
      <section className="panel">
        <h2>Version history</h2>
        <p>
          Restore a version as a draft to review it before publishing again. The last ten versions
          are kept here.
        </p>
        {!history.length && <p>No published versions yet.</p>}
        {history.map((v, i) => (
          <div className="row spread section-row" key={v.id}>
            <div>
              <strong>
                Version {v.number} {i === 0 ? ' · Current' : ''}
              </strong>
              <p>
                {formatDate(v.at)} · {v.by}
              </p>
              <p>{v.changes.join(', ')}</p>
            </div>
            <button className="button" disabled={saving || dirty} onClick={() => restore(v)}>
              Restore to draft
            </button>
          </div>
        ))}
        {dirty && history.length > 0 && <p>Save your changes before restoring a version.</p>}
      </section>
    </>
  );
}

function Workspace({ initial, role, signOut }) {
  const [state, setState] = useState(initial);
  const [data, setData] = useState(initial.draft);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [sidebar, setSidebar] = useState(!compact());

  const [account, setAccount] = useState(false);
  const [records, updateRecords] = useRecords();
  const route = useSyncExternalStore(subscribe, routeOf);
  const [area, id] = route.split('/');
  const key =
    area === 'product'
      ? 'products'
      : area === 'category'
        ? 'categories'
        : Object.hasOwn(titles, area)
          ? area
          : 'web';
  const dirty = data !== state.draft;
  const Module = modules[key];
  const immediate = key === 'customers' || key === 'enquiries' || route === 'rewards/claims';
  const pending = records.enquiries.filter((x) => x.status === 'New').length;
  useEffect(() => {
    document.title = titles[key] + ' · Ranasaria Admin';
    setAccount(false);
    setNotice((prev) => (/^(Draft saved|Published locally|Version )/.test(prev) ? '' : prev));
    if (compact()) setSidebar(false);
  }, [route, key]);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') {
        setAccount(false);
        if (compact()) setSidebar(false);
      }
    };
    const warn = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const query = window.matchMedia('(max-width:740px)');
    const resize = () => setSidebar(!query.matches);
    query.addEventListener('change', resize);
    window.addEventListener('keydown', escape);
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('keydown', escape);
      window.removeEventListener('beforeunload', warn);
      query.removeEventListener('change', resize);
    };
  }, [dirty]);
  function edit(next) {
    setData(next);
    setNotice('');
  }
  async function persist(next, success) {
    setSaving(true);
    try {
      const committed = await commit(state, { ...next, stamp: crypto.randomUUID() });
      setState(committed);
      setData((d) => (d === data ? committed.draft : d));
      setNotice(success);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setSaving(false);
    }
  }
  function save() {
    const [error] = problems(data);
    if (error) {
      location.hash = error.route;
      setNotice(error.message);
      return;
    }
    const draft = {
      ...data,
      revision: data.revision + 1,
      savedAt: Date.now(),
      by: role,
      products: data.products.map((p) => ({ ...p, name: p.name.trim() })),
      categories: data.categories.map((c) => ({ ...c, name: c.name.trim() })),
    };
    persist({ ...state, draft }, 'Draft saved on this device');
  }
  function publish() {
    if (dirty || role !== 'Manager' || problems(data, true).length) return;
    const prev = state.history[0];
    const item = {
      id: crypto.randomUUID(),
      at: Date.now(),
      by: role,
      number: (prev?.number || 0) + 1,
      changes: changes(data, prev?.data),
      data,
    };
    persist(
      { ...state, history: [item, ...state.history].slice(0, 10) },
      'Published locally · Version ' + item.number,
    );
  }
  function restore(v) {
    if (
      dirty ||
      !window.confirm(
        'Replace the saved draft with version ' +
          v.number +
          '? The published shop stays unchanged.',
      )
    )
      return;
    persist(
      {
        ...state,
        draft: {
          ...v.data,
          lastProductId: Math.max(data.lastProductId ?? 0, ...data.products.map((p) => p.id)),
          savedAt: Date.now(),
          by: role,
          revision: data.revision + 1,
        },
      },
      'Version ' + v.number + ' restored to draft',
    );
  }
  const navigation = (
    <nav
      className="module-nav"
      aria-label="Admin modules"
      onClick={(e) => {
        if (e.target.closest('a') && compact()) setSidebar(false);
      }}
    >
      {groups.map(([group, ...links]) => (
        <div key={group}>
          <h3>{group === 'Customers' ? 'Customer care' : group}</h3>
          {links.map(([path, name, Icon]) => (
            <a
              key={path}
              href={'#' + (path === 'web' ? 'web/preview' : path)}
              aria-current={key === path ? 'page' : undefined}
            >
              <Icon size={18} />
              {name}
              {path === 'enquiries' && pending > 0 && <small>{pending}</small>}
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
  const footer = (
    <footer className="save-bar">
      <span role="status">
        {(dirty && /^(Draft saved|Published locally|Version )/.test(notice)
          ? 'Unsaved changes'
          : notice) ||
          (dirty
            ? 'Unsaved changes'
            : immediate
              ? 'Updates saved on this device'
              : data.savedAt
                ? 'Draft saved · ' + formatDate(data.savedAt)
                : 'Local draft · This browser only')}
      </span>
      {notice.includes('another tab') && (
        <button
          className="button"
          onClick={() =>
            window.confirm('Discard your unsaved changes and reload?') && location.reload()
          }
        >
          Reload
        </button>
      )}
      {(!immediate || dirty) && (
        <button className="button primary" disabled={saving || !dirty} onClick={save}>
          <Check size={17} />
          {saving ? 'Saving…' : 'Save draft'}
        </button>
      )}
    </footer>
  );
  const props = {
    data,
    edit,
    route,
    navigation,
    footer,
    records,
    updateRecords,
    history: state.history,
    dirty,
    save,
    saving,
    publish,
    restore,
    role,
  };
  return (
    <div
      className={
        'app ' +
        (key === 'categories' && id ? 'has-detail ' : '') +
        (sidebar ? 'sidebar-open' : 'sidebar-closed')
      }
    >
      <header className="mast">
        <button
          className="icon-button sidebar-toggle"
          aria-expanded={sidebar}
          aria-controls="admin-sidebar"
          aria-label={sidebar ? 'Close menu' : 'Open menu'}
          onClick={() => setSidebar(!sidebar)}
        >
          {compact() ? sidebar ? <X size={20} /> : <Menu size={20} /> : <PanelLeft size={19} />}
        </button>
        <a className="brand" href="#web/preview">
          <BrandMark />
          Ranasaria
        </a>
        <span className="mast-label">Admin</span>
        <div className="mast-tools">
          <a className="button primary" href="#history">
            <CloudUpload size={16} />
            Publish
          </a>
          <button
            className="role-switch"
            aria-label="Staff profile"
            aria-expanded={account}
            onClick={() => setAccount(!account)}
          >
            <b>{role[0]}</b>
            <span>{role}</span>
            <ChevronDown size={14} />
          </button>
        </div>
        {account && (
          <>
            <button
              className="account-backdrop"
              aria-label="Close profile"
              onClick={() => setAccount(false)}
            />
            <section className="profile-box">
              <h3>{role} · Demo</h3>
              <p>Local access only. No live staff account is connected.</p>
              <button
                className="button"
                onClick={() => {
                  if (!dirty || confirm('Sign out and discard unsaved edits?')) signOut();
                }}
              >
                <LogOut size={16} />
                Sign out
              </button>
            </section>
          </>
        )}
      </header>
      {sidebar && (
        <button
          className="menu-shade"
          aria-label="Close sidebar"
          onClick={() => setSidebar(false)}
        />
      )}
      {key === 'web' ? (
        <Website {...props} />
      ) : key === 'products' ? (
        <Products {...props} />
      ) : key === 'categories' ? (
        <Categories {...props} id={id} />
      ) : (
        <div className="workspace">
          <aside id="admin-sidebar" className="sidebar">
            {navigation}
          </aside>
          <main className="desk">
            <div className="editor" key={route}>
              <div className="desk-inner">
                <h1>{titles[key]}</h1>
                <Module {...props} />
              </div>
            </div>
            {footer}
          </main>
        </div>
      )}
    </div>
  );
}
export default function Shell() {
  const [role, setRole] = useState(() => {
    try {
      return sessionStorage.getItem('ranasaria.role') ?? 'Manager';
    } catch {
      return null;
    }
  });
  const [state, setState] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (role)
      loadWorkspace()
        .then(setState)
        .catch(() => setError(true));
  }, [role]);
  function access(name) {
    sessionStorage.setItem('ranasaria.role', name);
    setState(null);
    setRole(name);
  }
  if (role === '')
    return (
      <main className="access">
        <section className="panel">
          <BrandMark />
          <h1>Ranasaria Admin</h1>
          <p>
            Choose a demo role on this device. A manager can publish and an editor can save drafts.
            These roles simulate staff access.
          </p>
          {['Manager', 'Editor'].map((name) => (
            <button key={name} className="button primary" onClick={() => access(name)}>
              <ShieldCheck size={17} />
              Continue as {name}
            </button>
          ))}
        </section>
      </main>
    );
  if (error || role === null)
    return (
      <main className="access">
        <section className="panel">
          <h2>Workspace unavailable</h2>
          <p>Check that this browser allows storage. Your existing draft has been left in place.</p>
          <button className="button" onClick={() => location.reload()}>
            Try again
          </button>
        </section>
      </main>
    );
  return state ? (
    <Workspace initial={state} role={role} signOut={() => access('')} />
  ) : (
    <main className="access">Opening workspace…</main>
  );
}
