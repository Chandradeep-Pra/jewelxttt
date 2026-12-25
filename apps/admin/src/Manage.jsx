import { useState } from 'react';
import { Upload, Search, ArrowUpRight, ArrowRight, Trash2, Image as Picture } from 'lucide-react';
import { covers, coverUrl, reference, metalLabel } from './products';
import { bannerImages } from './websiteDraft';
import { estimate, rupees, pathName, stations } from './workspace';
import { useMetalRates } from '../../../src/useMetalRates';
import { formatRateTime, formatRateDate, rateIsStale } from '../../../src/metalRates';
import { getLiveCalculatorPrice, calculatorPurities } from '../../../src/livePricing';
import { validateSampleWeight } from '../../../src/samplePricing';

export async function prepareImage(file) {
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error('Choose a JPEG, PNG or WebP image up to 12 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/webp', 0.82);
    return {
      id: crypto.randomUUID(),
      url,
      label: file.name.replace(/\.[^.]+$/, ''),
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    bitmap.close();
  }
}
export function Media({ data, edit }) {
  const [query, search] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, select] = useState(null);
  const photos = [
    ...data.media,
    ...covers.map((c) => ({ ...c, id: c.file })),
    ...bannerImages.map((b) => ({ ...b, id: b.value, url: b.value })),
  ];
  const items = photos.filter((p) => p.label.toLowerCase().includes(query.toLowerCase().trim()));
  const current = photos.find((p) => p.id === selected);
  const custom = data.media.some((x) => x.id === selected);
  async function upload(event) {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setMessage('');
    try {
      const images = [];
      for (const file of files) images.push(await prepareImage(file));
      edit((d) => ({ ...d, media: [...images, ...d.media] }));
      search('');
      select(images[0].id);
    } catch (e) {
      setMessage(
        e.message.startsWith('Choose') ? e.message : 'Could not read an image. Try another file.',
      );
    } finally {
      setBusy(false);
    }
  }
  function remove() {
    if (JSON.stringify([data.website, data.products]).includes(current.url)) {
      setMessage('This photo is in use. Replace it in your products or homepage first.');
      return;
    }
    if (confirm('Remove this photo from the draft?')) {
      edit({ ...data, media: data.media.filter((x) => x.id !== selected) });
      select(null);
    }
  }
  return (
    <>
      <section className="panel inputs">
        <div className="row spread">
          <label className="find">
            <Search size={16} />
            <input
              type="search"
              value={query}
              placeholder="Search photos"
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label className="button primary upload">
            <Upload size={17} />
            {busy ? 'Preparing…' : 'Upload photos'}
            <input
              type="file"
              multiple
              disabled={busy}
              accept="image/png,image/jpeg,image/webp"
              onChange={upload}
            />
          </label>
        </div>
        <p>
          Select a photo to view its details. Upload JPEG, PNG or WebP files up to 12 MB each. Saved
          photos are available in product and homepage editors.
        </p>
        {message && <p role="alert">{message}</p>}
        {current && (
          <div className="photo-info">
            <img src={current.url} alt={current.label} />
            <div>
              <h3>{custom ? 'Uploaded photo' : 'Built-in photo'}</h3>
              {custom ? (
                <>
                  <label>
                    Photo name
                    <input
                      value={current.label}
                      onChange={(e) =>
                        edit({
                          ...data,
                          media: data.media.map((x) =>
                            x.id === selected ? { ...x, label: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  </label>
                  <p>
                    {current.width} × {current.height} px
                  </p>
                  <button className="text-button" onClick={remove}>
                    <Trash2 size={15} />
                    Remove photo
                  </button>
                </>
              ) : (
                <p>{current.label}</p>
              )}
            </div>
          </div>
        )}
        <div className="gallery">
          {items.map((x) => (
            <button
              key={x.id}
              aria-pressed={x.id === selected}
              onClick={() => {
                setMessage('');
                select(x.id);
              }}
            >
              <img src={x.url} alt="" />
              <span>{x.label || 'Untitled'}</span>
            </button>
          ))}
        </div>
        {!items.length && <p>No photos found.</p>}
      </section>
    </>
  );
}
export function ShowroomEditor({ data, edit, history }) {
  return (
    <>
      <div className="display-banner">
        <img src="/assets/showroom.webp" alt="Ranasaria showroom with four counters" />
        {history.length > 0 && (
          <a
            className="button"
            href="./website-preview.html?published#showroom"
            target="_blank"
            rel="noreferrer"
          >
            View published showroom
            <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      <section className="panel inputs">
        <h2>Counter and rack displays</h2>
        <p>
          Choose a design for each station. The name, photo and estimate change together. Each
          station keeps its sample 3D model and three placeholder shapes.
        </p>
        {Object.keys(stations).map((name) => {
          const id = data.showroom[name];
          const p = data.products.find((p) => p.id === id);
          const items = data.products.filter((p) => !p.archived);
          const price = estimate(p);
          return (
            <div key={name} className="display-line">
              {p?.image ? <img src={coverUrl(p.image)} alt="" /> : <Picture />}
              <label>
                {name}
                <select
                  value={id || ''}
                  onChange={(e) =>
                    edit({
                      ...data,
                      showroom: { ...data.showroom, [name]: Number(e.target.value) || null },
                    })
                  }
                >
                  <option value="">Sample model only</option>
                  {p?.archived && (
                    <option value={p.id} disabled>
                      {p.name} · Archived
                    </option>
                  )}
                  {items.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} · {reference(x.id)} · {pathName(data, x.categoryId) || 'Unassigned'}
                    </option>
                  ))}
                </select>
                <small>
                  {p
                    ? metalLabel(p) +
                      (price
                        ? ' · ' + rupees(price) + ' sample estimate'
                        : ' · Estimate unavailable')
                    : 'No product card'}
                </small>
              </label>
              {p && (
                <a className="button" href={'#product/' + reference(p.id)}>
                  Edit
                  <ArrowRight size={15} />
                </a>
              )}
            </div>
          );
        })}
      </section>
    </>
  );
}
export function Rates() {
  const rates = useMetalRates();
  const [metal, setMetal] = useState('Gold'),
    [purity, setPurity] = useState('22'),
    [weight, setWeight] = useState('10');
  const result = getLiveCalculatorPrice(weight, metal, purity, rates);
  const money = (n) => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
  return (
    <>
      <div className="pair">
        {['gold', 'silver'].map((k) => {
          const { quote, failed } = rates[k],
            stale = rateIsStale(quote, failed, Date.now());
          return (
            <section key={k} className="panel">
              <h2>{k === 'gold' ? 'Gold · 22kt' : 'Silver'}</h2>
              <strong className="rate-number">
                {quote
                  ? money(quote.perGram * (k === 'gold' ? 22 / 24 : 1)) + ' / g'
                  : rates.loading
                    ? 'Loading…'
                    : 'Unavailable'}
              </strong>
              <p>
                {quote
                  ? (stale ? 'Last known · ' : '') +
                    formatRateDate(quote.updatedAt) +
                    ' · ' +
                    formatRateTime(quote.updatedAt)
                  : 'Gold-API.com · Refreshes every minute'}
              </p>
            </section>
          );
        })}
      </div>
      <section className="panel inputs">
        <h2>Check a price estimate</h2>
        <p>
          Reference rates from Gold-API.com. Estimates pause after a failed update or five minutes
          without fresh data.
        </p>
        <div className="trio">
          <label>
            Metal
            <select
              value={metal}
              onChange={(e) => {
                setMetal(e.target.value);
                setPurity(e.target.value === 'Gold' ? '22' : '925');
              }}
            >
              <option>Gold</option>
              <option>Silver</option>
            </select>
          </label>
          <label>
            Purity
            <select value={purity} onChange={(e) => setPurity(e.target.value)}>
              {calculatorPurities[metal].map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Weight (g)
            <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </label>
        </div>
        {result ? (
          <>
            {[
              ['Metal', result.basePaise],
              ['Making · 12%', result.makingPaise],
              ['Sample tax · 3%', result.taxPaise],
              ['Rounding', result.roundingPaise],
            ].map(([k, v]) => (
              <div className="row spread" key={k}>
                {k}
                <strong>{money(v / 100)}</strong>
              </div>
            ))}
            <h3 className="row spread">
              Estimated total <span>{rupees(result.totalRupees)}</span>
            </h3>
          </>
        ) : (
          <p>
            {validateSampleWeight(weight) ||
              'Waiting for a fresh ' + metal.toLowerCase() + ' reference.'}
          </p>
        )}
        <p>
          Excludes stones and additional wastage. Listing cards and budget filters use fixed sample
          rates of ₹9,000/g for gold and ₹110/g for silver.
        </p>
      </section>
    </>
  );
}
export function Settings({ data, edit, role }) {
  const s = data.preferences;
  const patch = (next) => edit({ ...data, preferences: { ...s, ...next } });
  return (
    <>
      <section className="panel inputs">
        <h2>Shop enquiries</h2>
        <label>
          WhatsApp number
          <input
            type="tel"
            value={s.phone}
            placeholder="10-digit Indian mobile number"
            onChange={(e) => patch({ phone: e.target.value })}
          />
        </label>
        <p>
          Leave blank to use Copy enquiry. A WhatsApp link lets visitors review the message before
          sending.
        </p>
        <a className="line-link" href="#web/edit/enquiry">
          Edit enquiry button
          <ArrowRight size={16} />
        </a>
      </section>
      <section className="panel inputs">
        <h2>Shopping preferences</h2>
        {[
          ['includeChildren', 'Include subcategories in category results'],
          ['tryOn', 'Offer local photo preview for virtual try-on'],
        ].map(([k, title]) => (
          <label key={k} className="tick">
            <input
              type="checkbox"
              checked={s[k]}
              onChange={(e) => patch({ [k]: e.target.checked })}
            />
            {title}
          </label>
        ))}
        <p>Photos stay on this device. Remote jewellery rendering is disconnected.</p>
        <a className="line-link" href="#web/edit/film">
          Manage homepage film
          <ArrowRight size={16} />
        </a>
      </section>
      <section className="panel">
        <h2>Staff access</h2>
        <p>
          {role} · Demo session on this device. Use the profile menu to sign out and switch roles.
        </p>
        <p>
          Editors can save drafts. Managers can also publish. Access is simulated. Use sample
          details only.
        </p>
      </section>
    </>
  );
}
