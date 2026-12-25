import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Monitor, Plus, Smartphone } from 'lucide-react';
import { bannerImages, move, sections, sectionNames, tileImages } from './websiteDraft';
import { prepareImage } from './Manage';
import { pathTo } from './catalogue';
import { reference } from './products';

const mediaChoices = (data) => data.media.map((x) => ({ label: x.label, value: x.url }));
function TextField({ label, value, onChange, multiline, required = false }) {
  const props = { value, onChange: (event) => onChange(event.target.value), required };
  return (
    <label>
      {label}
      {multiline ? <textarea rows={3} {...props} /> : <input {...props} />}
    </label>
  );
}

function OrderButtons({ index, count, change, label }) {
  return (
    <div className="order-buttons">
      <button
        className="button"
        aria-label={'Move ' + label + ' up'}
        disabled={index === 0}
        onClick={() => change(-1)}
      >
        <ArrowUp size={16} />
      </button>
      <button
        className="button"
        aria-label={'Move ' + label + ' down'}
        disabled={index === count - 1}
        onClick={() => change(1)}
      >
        <ArrowDown size={16} />
      </button>
    </div>
  );
}

function ImageSelect({ label, images, value, change, allowUpload }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      const image = await prepareImage(file);
      change(image.url);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  const custom = value && !images.some((item) => item.value === value);
  return (
    <div className="image-select">
      <label>
        {label}
        <select aria-label={label} value={value} onChange={(event) => change(event.target.value)}>
          <option value="">Choose image</option>
          {images.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
          {custom && <option value={value}>Uploaded image</option>}
        </select>
      </label>
      {allowUpload && (
        <label>
          Upload image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={loading}
            onChange={upload}
          />
        </label>
      )}
      {value && <img src={value} alt="" className="website-image-preview" />}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function DestinationPicker({ value, change, data }) {
  const [query, setQuery] = useState('');
  const categoryChoices = data.categories.map((row) => [
    row.id,
    pathTo(data.categories, row.id)
      .map((category) => category.name)
      .join(' / '),
  ]);
  const productChoices = data.products
    .filter((row) => !row.archived)
    .map((row) => [String(row.id), reference(row.id) + ' · ' + row.name]);
  const choices = {
    category: categoryChoices,
    product: productChoices,
    catalogue: [
      ['All Jewellery', 'All Jewellery'],
      ['Gold', 'Gold'],
    ],
  }[value.type];
  const visible = choices.filter(
    ([id, label]) => id === value.id || label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="destination-picker">
      <label>
        Destination type
        <select
          aria-label="Destination type"
          value={value.type}
          onChange={(event) => {
            setQuery('');
            change({ type: event.target.value, id: '' });
          }}
        >
          <option value="category">Category</option>
          <option value="product">Product</option>
          {value.type === 'catalogue' && <option value="catalogue">Catalogue view</option>}
        </select>
      </label>
      <label>
        Search destinations
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <label>
        Destination
        <select
          aria-label="Destination"
          value={value.id}
          onChange={(event) => change({ ...value, id: event.target.value })}
        >
          <option value="">Choose a destination</option>
          {visible.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function BannerEditor({ data, website, update, selectedId }) {
  const banners = website.banners;
  const activeIndex = Math.max(
    0,
    banners.findIndex((banner) => banner.id === selectedId),
  );
  const banner = banners[activeIndex];
  function select(id) {
    location.hash = 'web/edit/banners/' + id;
  }
  function addBanner() {
    const next = {
      id: crypto.randomUUID(),
      name: 'New banner',
      heading: ['', ''],
      description: '',
      imageSrc: '',
      alt: '',
      action: '',
      destination: { type: 'category', id: '' },
    };
    update({ banners: [...banners, next] });
    select(next.id);
  }
  function edit(patch) {
    update((current) => ({
      banners: current.banners.map((row) => (row.id === banner.id ? { ...row, ...patch } : row)),
    }));
  }
  const field = (key) => ({ value: banner[key], onChange: (value) => edit({ [key]: value }) });
  return (
    <div className="website-banner-layout">
      <div className="banner-list">
        <button className="button primary" onClick={addBanner}>
          <Plus size={16} />
          Add banner
        </button>
        <ul aria-label="Banners in carousel order">
          {banners.map((row) => (
            <li key={row.id}>
              <button
                className="banner-select"
                aria-current={row.id === banner?.id ? 'true' : undefined}
                onClick={() => select(row.id)}
              >
                {row.imageSrc && <img src={row.imageSrc} alt="" />}
                <span>{row.name || 'Untitled banner'}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {banner && (
        <div className="website-form" key={banner.id}>
          <div className="section-heading">
            <h2>{banner.name || 'Untitled banner'}</h2>
            <OrderButtons
              index={activeIndex}
              count={banners.length}
              label="banner"
              change={(offset) => update({ banners: move(banners, activeIndex, offset) })}
            />
          </div>
          <TextField label="Banner name" required {...field('name')} />
          {['Headline', 'Headline second line'].map((label, index) => (
            <TextField
              key={label}
              label={label}
              value={banner.heading[index] || ''}
              onChange={(value) =>
                edit({
                  heading: [
                    index === 0 ? value : banner.heading[0],
                    index === 1 ? value : banner.heading[1],
                  ],
                })
              }
            />
          ))}
          <TextField label="Supporting text" multiline {...field('description')} />
          <ImageSelect
            label="Banner image"
            images={[...bannerImages, ...mediaChoices(data)]}
            value={banner.imageSrc}
            change={(value) => edit({ imageSrc: value })}
            allowUpload
          />
          <TextField label="Image alt text" {...field('alt')} />
          <TextField label="Button label" required {...field('action')} />
          <DestinationPicker
            value={banner.destination}
            data={data}
            change={(destination) => edit({ destination })}
          />
          {banners.length > 1 && (
            <button
              className="text-button"
              onClick={() => {
                if (confirm('Remove this banner from your draft?')) {
                  const remaining = banners.filter((x) => x.id !== banner.id);
                  update({ banners: remaining });
                  select(remaining[0].id);
                }
              }}
            >
              Remove banner
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function TileEditor({ data, website, update }) {
  const existing = website.tiles;
  const remaining = data.categories.filter(
    (category) => !existing.some((tile) => tile.id === category.id),
  );
  const [categoryId, setCategoryId] = useState('');
  function updateTile(id, patch) {
    update({ tiles: existing.map((tile) => (tile.id === id ? { ...tile, ...patch } : tile)) });
  }
  return (
    <div className="website-form">
      <TextField
        label="Section heading"
        value={website.categoryHeading}
        onChange={(categoryHeading) => update({ categoryHeading })}
      />
      {existing.map((tile, index) => {
        const category = data.categories.find((row) => row.id === tile.id);
        if (!category) return null;
        return (
          <fieldset key={tile.id} className="website-row">
            <legend>{category.name}</legend>
            <div className="section-heading">
              <label className="tile-visible">
                <input
                  type="checkbox"
                  checked={tile.visible}
                  onChange={(event) => updateTile(tile.id, { visible: event.target.checked })}
                />{' '}
                Show on homepage
              </label>
              <OrderButtons
                index={index}
                count={existing.length}
                label={category.name}
                change={(offset) => update({ tiles: move(existing, index, offset) })}
              />
            </div>
            <ImageSelect
              label="Tile image"
              images={[...tileImages, ...mediaChoices(data)]}
              value={tile.image}
              change={(image) => updateTile(tile.id, { image })}
            />
            <a href={'#category/' + tile.id}>Edit category details</a>
          </fieldset>
        );
      })}
      {remaining.length > 0 && (
        <div className="add-category-tile">
          <label>
            Category to add
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="">Choose a category</option>
              {remaining.map((row) => (
                <option key={row.id} value={row.id}>
                  {pathTo(data.categories, row.id)
                    .map((node) => node.name)
                    .join(' / ')}
                </option>
              ))}
            </select>
          </label>
          <button
            className="button"
            disabled={!categoryId}
            onClick={() => {
              update({
                tiles: [...existing, { id: categoryId, image: tileImages[0].value, visible: true }],
              });
              setCategoryId('');
            }}
          >
            Add category tile
          </button>
        </div>
      )}
    </div>
  );
}

function CollectionsEditor({ data, website, update }) {
  const entries = website.collections;
  const choices = [{ id: '@gold', name: 'Gold' }, ...data.categories];
  function change(id, patch) {
    update({ collections: entries.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }
  return (
    <div className="website-form">
      <TextField
        label="Section heading"
        value={website.collectionsHeading}
        onChange={(collectionsHeading) => update({ collectionsHeading })}
      />
      {entries.map((item, index) => (
        <fieldset key={item.id} className="website-row">
          <legend>{item.name || 'Collection'}</legend>
          <OrderButtons
            index={index}
            count={entries.length}
            label={item.name}
            change={(offset) => update({ collections: move(entries, index, offset) })}
          />
          <TextField
            label="Collection title"
            value={item.name}
            onChange={(name) => change(item.id, { name })}
          />
          <label>
            Destination category
            <select
              value={item.target}
              onChange={(event) => change(item.id, { target: event.target.value })}
            >
              {choices.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <ImageSelect
            label="Cover image"
            images={[...tileImages, ...mediaChoices(data)]}
            value={item.image}
            change={(image) => change(item.id, { image })}
          />
          {entries.length > 1 && (
            <button
              className="text-button"
              onClick={() => {
                if (confirm('Remove this collection tile from your draft?'))
                  update({ collections: entries.filter((x) => x.id !== item.id) });
              }}
            >
              Remove tile
            </button>
          )}
        </fieldset>
      ))}
      <button
        className="button"
        onClick={() =>
          update({
            collections: [
              ...entries,
              {
                id: crypto.randomUUID(),
                name: 'New collection',
                category: 'Gold',
                target: '@gold',
                image: tileImages[0].value,
              },
            ],
          })
        }
      >
        <Plus size={16} />
        Add collection tile
      </button>
    </div>
  );
}

function CopyEditor({ section, website, update, data }) {
  if (section === 'film') {
    const film = website.film;
    const set = (patch) => update({ film: { ...film, ...patch } });
    return (
      <section className="website-form film-options">
        <label className="tick">
          <input
            type="checkbox"
            checked={film.enabled}
            onChange={(e) => set({ enabled: e.target.checked })}
          />
          Show the film below the banners
        </label>
        <p>
          Leave the video address empty to use the current jewellery film. For a custom film, paste
          a direct HTTPS link to a WebM or MP4 file.
        </p>
        <TextField label="Video address" value={film.url} onChange={(url) => set({ url })} />
        <TextField
          label="Backup video address"
          value={film.fallback}
          onChange={(fallback) => set({ fallback })}
        />
        <ImageSelect
          label="Poster"
          value={film.poster}
          images={[...bannerImages, ...tileImages, ...mediaChoices(data)]}
          change={(poster) => set({ poster })}
        />
        <TextField label="Film credit" value={film.credit} onChange={(credit) => set({ credit })} />
      </section>
    );
  }
  if (section === 'enquiry')
    return (
      <div className="website-form">
        <TextField
          label="Enquiry button label"
          value={website.enquiry}
          onChange={(enquiry) => update({ enquiry })}
        />
      </div>
    );
  const labels = {
    utilities: { rates: 'Metal rates button label', tryOn: 'Virtual try-on button label' },
    footer: {
      brand: 'Shop name',
      subtitle: 'Brand subtitle',
      tagline: 'Tagline',
      action: 'Enquiry button label',
      note: 'Footer note',
    },
  };
  if (section === 'story') {
    const story = website.story;
    return (
      <div className="website-form">
        <TextField
          label="Headline"
          value={story.heading.join('\n')}
          multiline
          onChange={(value) => update({ story: { ...story, heading: value.split(/\r?\n/, 2) } })}
        />
        <TextField
          label="Story text"
          value={story.description.join('\n')}
          multiline
          onChange={(value) =>
            update({ story: { ...story, description: value.split(/\r?\n/, 2) } })
          }
        />
        <TextField
          label="Action button label"
          value={story.action}
          onChange={(action) => update({ story: { ...story, action } })}
        />
        <label>
          Destination category
          <select
            value={story.target}
            onChange={(event) => update({ story: { ...story, target: event.target.value } })}
          >
            {[{ id: '@gold', name: 'Gold' }, ...data.categories].map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }
  return (
    <div className="website-form">
      {Object.entries(labels[section]).map(([key, label]) => (
        <TextField
          key={key}
          label={label}
          value={website[section][key]}
          onChange={(value) => update({ [section]: { ...website[section], [key]: value } })}
        />
      ))}
    </div>
  );
}

export default function Website({ data, edit, route, navigation, footer }) {
  const [, mode, section, recordId] = route.split('/');
  const editing = mode === 'edit' && Object.hasOwn(sectionNames, section);
  const returnSection = mode === 'preview' && Object.hasOwn(sectionNames, section) ? section : null;
  const name = editing ? sectionNames[section] : 'Web Preview';
  const [phone, setPhone] = useState(false);
  const [notice, setNotice] = useState('');
  const iframe = useRef(null);
  const lastScroll = useRef(null);
  const headline = useRef(null);
  const { website, categories } = data;

  function update(patch) {
    edit((current) => ({
      ...current,
      website: {
        ...current.website,
        ...(typeof patch === 'function' ? patch(current.website) : patch),
      },
    }));
  }

  useEffect(() => {
    if (editing || returnSection) headline.current?.focus();
  }, [editing, section, returnSection]);

  useEffect(() => {
    if (editing) return;
    function send() {
      iframe.current?.contentWindow?.postMessage(
        {
          type: 'homepage-draft',
          website,
          categories,
          section: returnSection,
          scrollY: lastScroll.current?.section === returnSection ? lastScroll.current.y : undefined,
        },
        location.origin,
      );
    }
    function receive(event) {
      if (event.origin !== location.origin || event.source !== iframe.current?.contentWindow)
        return;
      const { type, section: id, scrollY, destination } = event.data || {};
      if (type === 'homepage-ready') send();
      if (type === 'edit-home-section' && Object.hasOwn(sectionNames, id)) {
        lastScroll.current = { section: id, y: scrollY };
        setNotice('');
        location.hash = 'web/edit/' + id;
      }
      if (type === 'preview-destination') {
        const product =
          destination.type === 'product' &&
          data.products.find((row) => String(row.id) === destination.id && !row.archived);
        const category =
          destination.type === 'category' && categories.find((row) => row.id === destination.id);
        if (product) location.hash = 'product/' + reference(product.id) + '/preview';
        else if (category) location.hash = 'category/' + category.id;
        else
          setNotice(
            destination.type === 'catalogue'
              ? 'Button opens ' + destination.id + '.'
              : 'Choose a destination in the editor.',
          );
      }
    }
    window.addEventListener('message', receive);
    send();
    return () => window.removeEventListener('message', receive);
  }, [editing, returnSection, website, categories, data.products]);

  return (
    <div className="workspace website-workspace">
      <aside id="admin-sidebar" className="sidebar" aria-label="Admin navigation">
        {navigation}
      </aside>
      <main>
        <div className="website-toolbar">
          <div>
            {editing && (
              <a className="return-link" href={'#web/preview/' + section}>
                <ArrowLeft size={16} />
                Web Preview
              </a>
            )}
            <h1 tabIndex={-1} ref={headline}>
              {name}
            </h1>
          </div>
          {!editing && (
            <div className="preview-modes" aria-label="Preview width" role="group">
              <button className="button" aria-pressed={!phone} onClick={() => setPhone(false)}>
                <Monitor size={16} />
                Desktop
              </button>
              <button className="button" aria-pressed={phone} onClick={() => setPhone(true)}>
                <Smartphone size={16} />
                Phone
              </button>
            </div>
          )}
        </div>
        {!editing && (
          <nav className="quick-edit" aria-label="Edit homepage sections">
            {sections.map(([id, title]) => (
              <a key={id} href={'#web/edit/' + id}>
                {title}
              </a>
            ))}
          </nav>
        )}
        {editing ? (
          <div className="editor website-editor" key={section}>
            {section === 'banners' ? (
              <BannerEditor {...{ data, website, update }} selectedId={recordId} />
            ) : section === 'tiles' ? (
              <TileEditor {...{ data, website, update }} />
            ) : section === 'collections' ? (
              <CollectionsEditor {...{ data, website, update }} />
            ) : (
              <CopyEditor {...{ section, website, update, data }} />
            )}
          </div>
        ) : (
          <>
            {notice && (
              <p className="preview-notice" role="status">
                {notice}
              </p>
            )}
            <div className={'website-frame' + (phone ? ' phone-frame' : '')}>
              <iframe src="./website-preview.html" ref={iframe} title="Shop homepage preview" />
            </div>
          </>
        )}
        {footer}
      </main>
    </div>
  );
}
