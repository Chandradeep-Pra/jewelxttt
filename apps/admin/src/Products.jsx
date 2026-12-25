import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Eye,
  Image as ImageIcon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import EntryDialog from './components/EntryDialog';
import { ValuePicker } from './components/ui/ValuePicker';
import { pathTo } from './catalogue';
import { blankProduct, covers, coverUrl, metalLabel, reference } from './products';

function Photo({ product, className = '' }) {
  const url = coverUrl(product.image);
  return url ? (
    <img className={className} src={url} alt={product.name} />
  ) : (
    <span role="img" aria-label="No cover selected" className={'missing-photo ' + className}>
      <ImageIcon size={24} />
    </span>
  );
}
function ProductEditor({ product: p, categories, update, data }) {
  const field = (key) => ({ value: p[key], onChange: (e) => update({ [key]: e.target.value }) });
  return (
    <div className="product-layout">
      <section className="product-cover">
        <h2>Cover image</h2>
        <Photo product={p} className="cover-photo" />
        <fieldset className="cover-options">
          <legend>Catalogue images</legend>
          {[...covers, ...data.media.map((i) => ({ ...i, file: i.url }))].map((cover) => (
            <button
              type="button"
              key={cover.file}
              aria-label={'Use cover: ' + cover.label}
              aria-pressed={p.image === cover.file}
              onClick={() => update({ image: cover.file })}
            >
              <img src={cover.url} alt="" />
              {p.image === cover.file && <Check size={14} />}
            </button>
          ))}
        </fieldset>
        <a className="text-button" href="#media">
          Manage photos
        </a>
      </section>
      <div className="product-fields">
        <section>
          <h2>Design details</h2>
          <div className="fields-grid">
            <label className="wide">
              Product name
              <input maxLength={120} required {...field('name')} />
            </label>
            <label className="wide">
              Category
              <select {...field('categoryId')}>
                <option value="">Unassigned</option>
                {categories.map((row) => (
                  <option key={row.id} value={row.id}>
                    {pathTo(categories, row.id)
                      .map((node) => node.name)
                      .join(' / ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide">
              Description
              <textarea rows={3} {...field('description')} />
            </label>
          </div>
        </section>
        <section>
          <h2>Jewellery specifications</h2>
          <div className="fields-grid">
            <label>
              Metal
              <input list="metal-choices" {...field('metal')} />
              <datalist id="metal-choices">
                <option>Gold</option>
                <option>Silver</option>
                <option>Platinum</option>
              </datalist>
            </label>
            <label>
              Purity
              <input placeholder="e.g. 22kt or 925" {...field('purity')} />
            </label>
            <label>
              Weight (g)
              <input inputMode="decimal" placeholder="Unknown" {...field('weight')} />
            </label>
            <label>
              Weight status
              <select {...field('weightStatus')}>
                <option value="approximate">Approximate</option>
                <option value="verified">Verified</option>
              </select>
            </label>
            <label className="wide">
              Dimensions
              <input placeholder="e.g. 30 mm long" {...field('dimensions')} />
            </label>
            <label className="wide">
              Sizes or variants
              <textarea rows={2} {...field('variants')} />
            </label>
            <label className="wide">
              Gems and stones
              <textarea rows={2} {...field('stones')} />
            </label>
          </div>
        </section>
        <section>
          <h2>Listing order and filters</h2>
          <label>
            Featured position
            <input
              type="number"
              min="1"
              value={p.rank || ''}
              onChange={(e) => update({ rank: Math.max(1, Number(e.target.value)) })}
            />
          </label>
          <p className="muted">
            Lower numbers appear first. Choose the search filters that describe this piece.
          </p>
          {data.groups
            .filter((g) => g.id !== 'metal')
            .map((g) => (
              <div key={g.id} style={{ marginTop: 16 }}>
                <h3>{g.name}</h3>
                <ValuePicker
                  group={g}
                  selected={p.attributes?.[g.id] || []}
                  onChange={(values) => update({ attributes: { ...p.attributes, [g.id]: values } })}
                />
              </div>
            ))}
        </section>
      </div>
    </div>
  );
}
function ProductPreview({ product: p, category }) {
  const specs = [
    ['Design reference', reference(p.id)],
    ['Category', category],
    ['Metal & purity', metalLabel(p)],
    [
      p.weightStatus === 'verified' ? 'Verified weight' : 'Approximate weight',
      p.weight && p.weight + ' g',
    ],
    ['Dimensions', p.dimensions],
    ['Sizes or variants', p.variants],
    ['Gems and stones', p.stones],
  ];
  return (
    <div className="preview-layout">
      <section>
        <h2>Listing card</h2>
        <article className="preview-card">
          <Photo product={p} />
          <div>
            <small>{category}</small>
            <h3>{p.name || 'Untitled design'}</h3>
            <p>{metalLabel(p)}</p>
          </div>
        </article>
      </section>
      <section>
        <h2>Product detail</h2>
        <article className="preview-detail">
          <Photo product={p} />
          <div>
            <small>{reference(p.id)}</small>
            <h3>{p.name || 'Untitled design'}</h3>
            {p.description && <p>{p.description}</p>}
            <dl>
              {specs
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </article>
      </section>
    </div>
  );
}

export default function Products({ data, edit, route, navigation, footer }) {
  const { products, categories } = data;
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const heading = useRef(null);
  const previousRoute = useRef(route);
  const [, code, mode] = route.split('/');
  const isDetail = route.startsWith('product/');
  const product = isDetail ? products.find((row) => reference(row.id) === code) : null;
  const preview = !!product && mode === 'preview';
  const archived = route === 'products/archived';
  const listingRoute = archived || product?.archived ? '#products/archived' : '#products';
  const detailRoute = product && '#product/' + reference(product.id);
  useEffect(() => {
    if (previousRoute.current !== route) heading.current?.focus();
    previousRoute.current = route;
  }, [route]);
  function update(patch) {
    edit({
      ...data,
      products: products.map((row) => (row.id === product.id ? { ...row, ...patch } : row)),
    });
  }
  function add(name, source) {
    if (!name.trim()) return 'Enter a product name.';
    const id =
      products.reduce((highest, row) => Math.max(highest, row.id), data.lastProductId ?? 0) + 1;
    const base = source ? { ...source, id, name, archived: false } : blankProduct(id, name);
    const next = { ...base, rank: products.length + 1, attributes: base.attributes ?? {} };
    edit({ ...data, lastProductId: id, products: [...products, next] });
    setSearch('');
    location.hash = 'product/' + reference(id);
  }
  const categoryName = (p) => categories.find((row) => row.id === p.categoryId)?.name || '';
  const query = search.trim().toLowerCase();
  const rows = products.filter(
    (p) =>
      p.archived === archived &&
      (p.name.toLowerCase().includes(query) || reference(p.id).toLowerCase().includes(query)),
  );
  return (
    <div className="workspace product-workspace">
      <aside id="admin-sidebar" className="sidebar product-sidebar" aria-label="Admin navigation">
        {navigation}
      </aside>
      <main>
        <nav className="crumbs" aria-label="Breadcrumb">
          <a href={listingRoute}>Products</a>
          {product && (
            <>
              <ChevronRight size={13} />
              <a href={detailRoute}>{reference(product.id)}</a>
            </>
          )}
          {preview && (
            <>
              <ChevronRight size={13} />
              Preview
            </>
          )}
        </nav>
        <div className="editor products-editor" key={route}>
          {isDetail && !product ? (
            <>
              <h1 ref={heading} tabIndex={-1}>
                Design unavailable
              </h1>
              <a href="#products">Back to products</a>
            </>
          ) : product ? (
            <>
              <a className="return-link" href={preview ? detailRoute : listingRoute}>
                <ArrowLeft size={16} />
                {preview ? 'Back to editor' : 'All products'}
              </a>
              <div className="page-heading product-heading">
                <div>
                  <small>
                    {reference(product.id)}
                    {product.archived && ' · Archived'}
                  </small>
                  <h1 ref={heading} tabIndex={-1}>
                    {product.name || 'Untitled design'}
                  </h1>
                </div>
                <div className="product-actions">
                  {preview ? (
                    <a className="button" href={detailRoute}>
                      <Pencil size={16} />
                      Edit product
                    </a>
                  ) : (
                    <>
                      <a className="button outlined" href={detailRoute + '/preview'}>
                        <Eye size={16} />
                        Preview
                      </a>
                      <button
                        className="button"
                        onClick={() => add(product.name + ' (copy)', product)}
                      >
                        <Copy size={15} />
                        Duplicate
                      </button>
                      <button
                        className="button"
                        onClick={() => {
                          update({ archived: !product.archived });
                          location.hash = product.archived ? 'products' : 'products/archived';
                          setSearch('');
                        }}
                      >
                        {product.archived ? <RotateCcw size={15} /> : <Archive size={15} />}{' '}
                        {product.archived ? 'Restore' : 'Archive'}
                      </button>
                    </>
                  )}
                </div>
              </div>
              {preview ? (
                <ProductPreview product={product} category={categoryName(product)} />
              ) : (
                <ProductEditor
                  data={data}
                  product={product}
                  categories={categories}
                  update={update}
                />
              )}
            </>
          ) : (
            <>
              <div className="page-heading product-heading">
                <h1 ref={heading} tabIndex={-1}>
                  Products
                </h1>
                <button className="button primary" onClick={() => setAdding(true)}>
                  <Plus size={17} />
                  Add product
                </button>
              </div>
              <div className="list-tools">
                <nav aria-label="Product status" className="list-tabs">
                  {['Active', 'Archived'].map((label, i) => (
                    <a
                      key={label}
                      href={i ? '#products/archived' : '#products'}
                      aria-current={Boolean(i) === archived ? 'page' : undefined}
                    >
                      {label}
                      <span>{products.filter((p) => p.archived === Boolean(i)).length}</span>
                    </a>
                  ))}
                </nav>
                <label className="search-products">
                  <Search size={16} />
                  <input
                    aria-label="Search products"
                    placeholder="Search name or reference"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
              </div>
              <ul className="product-list">
                <li className="list-head" aria-hidden="true">
                  <span>Design</span>
                  <span>Category</span>
                  <span>Metal & purity</span>
                </li>
                {rows.map((p) => (
                  <li key={p.id}>
                    <a href={'#product/' + reference(p.id)} className="product-link">
                      <div className="design-cell">
                        <Photo product={p} />
                        <span>
                          <strong>{p.name || 'Untitled design'}</strong>
                          <small>{reference(p.id)}</small>
                          <span className="mobile-spec">
                            {[categoryName(p), metalLabel(p)].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                      </div>
                      <span className="desktop-spec">{categoryName(p) || 'Unassigned'}</span>
                      <span className="desktop-spec">{metalLabel(p) || '—'}</span>
                      <ChevronRight size={16} />
                    </a>
                  </li>
                ))}
              </ul>
              {!rows.length && (
                <p className="zero-products">
                  {query
                    ? 'No designs match your search.'
                    : archived
                      ? 'No archived products.'
                      : 'No active products.'}
                </p>
              )}
            </>
          )}
        </div>
        {footer}
      </main>
      {adding && (
        <EntryDialog
          title="Add product"
          label="Product name"
          action="Create design"
          onClose={() => setAdding(false)}
          onSubmit={(name) => add(name)}
        />
      )}
    </div>
  );
}
