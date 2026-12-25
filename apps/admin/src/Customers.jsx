import { useState } from 'react';
import { ChevronRight, Search, Plus, Heart, Gift, Trash2, MessageSquareText } from 'lucide-react';
import { normaliseIndianMobile, validateContactDetails } from '../../../src/contactValidation';
import { wheelSlices, eligibleRewards } from '../../../src/rewardWheel';
import { campaignActive, formatDate } from './workspace';
import { addEnquiry } from './records';
import { reference, coverUrl } from './products';

const includes = (query, ...values) =>
  values.join(' ').toLowerCase().includes(query.trim().toLowerCase());
const getPerson = (records, id) => records.customers.find((x) => x.id === id);
const getProduct = (data, id) => data.products.find((p) => p.id === id);
function Find({ value, change, label }) {
  return (
    <label className="find">
      <Search size={17} />
      <input
        type="search"
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export function ContactForm({ data, submit, cancel, productId, customer, enquiry }) {
  const [error, setError] = useState('');
  return (
    <form
      className="panel inputs"
      onSubmit={(event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        const first = Object.values(validateContactDetails(values))[0];
        if (first || (enquiry && !values.message.trim())) {
          setError(first || 'Enter the customer’s question.');
          return;
        }
        const result = submit({
          ...values,
          name: values.name.trim(),
          phone: normaliseIndianMobile(values.phone),
          productId: Number(values.productId) || null,
        });
        if (result) setError(result);
      }}
    >
      <h2>{enquiry ? 'New enquiry' : customer ? 'Edit customer' : 'New customer'}</h2>
      <p>Use sample details. These records are saved in this browser.</p>
      <div className="pair">
        <label>
          Name
          <input name="name" required maxLength={80} defaultValue={customer?.name} />
        </label>
        <label>
          Indian mobile number
          <input
            name="phone"
            required
            type="tel"
            placeholder="+91"
            defaultValue={customer?.phone}
          />
        </label>
      </div>
      {enquiry && (
        <>
          <label>
            Design
            <select name="productId" defaultValue={productId || ''}>
              <option value="">General enquiry</option>
              {data.products
                .filter((p) => !p.archived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {reference(p.id)} · {p.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Customer question
            <textarea rows="4" maxLength={1500} name="message" required />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button className="button primary">{enquiry ? 'Save enquiry' : 'Save customer'}</button>
        <button type="button" className="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
export function Enquiries({ records, updateRecords, data, route }) {
  const [query, search] = useState('');
  const [filter, setFilter] = useState('All');
  const id = route.split('/')[1];
  const active = records.enquiries.find((e) => e.id === id);
  const leave = () => (location.hash = 'enquiries');
  const stages = ['New', 'In progress', 'Resolved'];
  if (id === 'new')
    return (
      <ContactForm
        data={data}
        enquiry
        cancel={leave}
        submit={(values) => {
          if (updateRecords(addEnquiry(values))) leave();
        }}
      />
    );
  if (active) {
    const person = getPerson(records, active.customerId),
      product = getProduct(data, active.productId);
    function patch(values) {
      updateRecords((r) => ({
        ...r,
        enquiries: r.enquiries.map((e) => (e.id === id ? { ...e, ...values } : e)),
      }));
    }
    return (
      <>
        <a className="return-link" href="#enquiries">
          ← All enquiries
        </a>
        <section className="panel inputs" key={id}>
          <div className="row spread">
            <h2>{person.name}</h2>
            <span className="tag">{active.status}</span>
          </div>
          <p>
            {formatDate(active.at)} · +91 {person.phone}
          </p>
          <a href={'#customers/' + person.id}>View customer and wishlist</a>
          {product && (
            <a className="line-link" href={'#product/' + reference(product.id)}>
              {product.name} · {reference(product.id)}
              <ChevronRight size={17} />
            </a>
          )}
          <blockquote>{active.message}</blockquote>
          <label>
            Status
            <select value={active.status} onChange={(e) => patch({ status: e.target.value })}>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Follow-up notes
            <textarea
              rows="4"
              value={active.notes}
              maxLength={1500}
              placeholder="What did you discuss? What happens next?"
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </label>
          <p>Changes save automatically on this device.</p>
        </section>
      </>
    );
  }
  const rows = records.enquiries.filter((e) => {
    const person = getPerson(records, e.customerId);
    return (
      (filter === 'All' || filter === e.status) &&
      includes(query, person.name, person.phone, e.message, getProduct(data, e.productId)?.name)
    );
  });
  return (
    <section className="panel">
      <div className="row spread">
        <p>Track customer questions and follow-ups.</p>
        <a href="#enquiries/new" className="button primary">
          <Plus size={16} />
          New enquiry
        </a>
      </div>
      <div className="row spread">
        <div className="switches">
          {['All', ...stages].map((s) => (
            <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s}
            </button>
          ))}
        </div>
        <Find label="Name, phone or design" value={query} change={search} />
      </div>
      {!rows.length && (
        <p className="blank">
          {records.enquiries.length
            ? 'No matching enquiries.'
            : 'New questions from your local shop preview will appear here. You can also record a walk-in enquiry.'}
        </p>
      )}
      {rows.map((e) => (
        <a className="line-link" key={e.id} href={'#enquiries/' + e.id}>
          <MessageSquareText size={19} />
          <div>
            <strong>{getPerson(records, e.customerId).name}</strong>
            <p>
              {getProduct(data, e.productId)?.name || 'General enquiry'} · {formatDate(e.at)}
            </p>
            <p className="ellipsis">{e.message}</p>
          </div>
          <span className="tag">{e.status}</span>
          <ChevronRight size={16} />
        </a>
      ))}
    </section>
  );
}
export function Customers({ records, updateRecords, data, route }) {
  const [query, search] = useState('');
  const [, id, action] = route.split('/');
  const person = getPerson(records, id);
  const rows = records.customers.filter((c) => includes(query, c.name, c.phone));
  const patch = (values) =>
    updateRecords((r) => ({
      ...r,
      customers: r.customers.map((c) => (c.id === id ? { ...c, ...values } : c)),
    }));
  if (id === 'new' || (person && action === 'edit')) {
    const leave = () => (location.hash = person ? 'customers/' + id : 'customers');
    return (
      <ContactForm
        customer={person}
        cancel={leave}
        submit={({ name, phone }) => {
          if (records.customers.some((c) => c.id !== id && c.phone === phone))
            return 'A customer with this number already exists.';
          if (
            person
              ? patch({ name, phone })
              : updateRecords((r) => ({
                  ...r,
                  customers: [
                    { name, phone, saved: [], id: crypto.randomUUID(), at: Date.now() },
                    ...r.customers,
                  ],
                }))
          )
            leave();
        }}
      />
    );
  }
  if (person)
    return (
      <>
        <a className="return-link" href="#customers">
          ← All customers
        </a>
        <section className="panel">
          <div className="row spread">
            <h2>{person.name}</h2>
            <a className="button" href={'#customers/' + id + '/edit'}>
              Edit details
            </a>
          </div>
          <p>
            +91 {person.phone} · Added {formatDate(person.at)}
          </p>
          <h3>Enquiries</h3>
          {!records.enquiries.some((e) => e.customerId === id) && <p>No enquiries yet.</p>}
          {records.enquiries
            .filter((e) => e.customerId === id)
            .map((e) => (
              <a key={e.id} className="line-link" href={'#enquiries/' + e.id}>
                <div>{e.message}</div>
                <span className="tag">{e.status}</span>
                <ChevronRight size={16} />
              </a>
            ))}
        </section>
        <section className="panel">
          <h2>Wishlist</h2>
          <p>Choose the designs this customer likes. Selections save immediately.</p>
          <div className="favourites">
            {data.products
              .filter((p) => !p.archived)
              .map((p) => {
                const on = person.saved.includes(p.id);
                return (
                  <button
                    key={p.id}
                    aria-pressed={on}
                    onClick={() =>
                      patch({
                        saved: on
                          ? person.saved.filter((s) => s !== p.id)
                          : [...person.saved, p.id],
                      })
                    }
                  >
                    <img src={coverUrl(p.image)} alt="" />
                    {p.name}
                    <Heart size={18} fill={on ? 'currentColor' : 'none'} />
                  </button>
                );
              })}
          </div>
        </section>
      </>
    );
  return (
    <section className="panel">
      <div className="row spread">
        <Find label="Search name or phone" value={query} change={search} />
        <a className="button primary" href="#customers/new">
          <Plus size={16} />
          New customer
        </a>
      </div>
      {!rows.length && (
        <p className="blank">
          {query
            ? 'No matching customers.'
            : 'Add a customer to keep their favourite designs and enquiries together.'}
        </p>
      )}
      {rows.map((c) => (
        <a key={c.id} className="line-link" href={'#customers/' + c.id}>
          <div>
            <strong>{c.name}</strong>
            <p>+91 {c.phone}</p>
          </div>
          <Heart size={16} />
          {c.saved.length}
          <ChevronRight size={16} />
        </a>
      ))}
    </section>
  );
}

function Claims({ records, updateRecords }) {
  const [query, search] = useState('');
  const rows = records.claims.filter((c) => includes(query, c.code, c.title));
  return (
    <section className="panel">
      <h2>Reward claims</h2>
      <p>Look up a claim from the published preview. Only the receipt and reward are saved.</p>
      <Find label="Receipt or reward" value={query} change={search} />
      {!rows.length && (
        <p className="blank">
          {query
            ? 'No matching receipts.'
            : 'Complete a test spin in the published shop to create a receipt.'}
        </p>
      )}
      {rows.map((c) => (
        <div className="row spread section-row" key={c.code}>
          <div>
            <strong>{c.title}</strong>
            <p>
              {c.code} · {formatDate(c.at)}
            </p>
          </div>
          {c.redeemed ? (
            <span className="tag">Redeemed · {formatDate(c.redeemed)}</span>
          ) : (
            <button
              className="button"
              onClick={() => {
                if (confirm('Mark receipt ' + c.code + ' as redeemed in this preview?'))
                  updateRecords((r) => ({
                    ...r,
                    claims: r.claims.map((item) =>
                      item.code === c.code && !item.redeemed
                        ? { ...item, redeemed: Date.now() }
                        : item,
                    ),
                  }));
              }}
            >
              Mark redeemed
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
export function Rewards({ data, edit, route, ...props }) {
  const c = data.campaign;
  const claim = route === 'rewards/claims';
  const patch = (v) => edit({ ...data, campaign: { ...c, ...v } });
  const setReward = (id, v) =>
    patch({ rewards: c.rewards.map((r) => (r.id === id ? { ...r, ...v } : r)) });
  const total = eligibleRewards({ ...c, enabled: true }).reduce((sum, r) => sum + r.weight, 0);
  const slices = wheelSlices({ ...c, enabled: true });
  return (
    <>
      <nav className="switches">
        <a aria-current={!claim ? 'page' : undefined} href="#rewards">
          Campaign
        </a>
        <a aria-current={claim ? 'page' : undefined} href="#rewards/claims">
          Claims ({props.records.claims.length})
        </a>
      </nav>
      {claim ? (
        <Claims {...props} />
      ) : (
        <>
          <section className="panel inputs">
            <div className="row spread">
              <h2>Welcome wheel</h2>
              <span className="tag">
                {campaignActive(c) ? 'Active in draft' : c.enabled ? 'Inactive' : 'Off'}
              </span>
            </div>
            <label className="tick">
              <input
                type="checkbox"
                checked={c.enabled}
                onChange={(e) => patch({ enabled: e.target.checked })}
              />
              Offer a spin to visitors
            </label>
            <div className="trio">
              {['start', 'end'].map((k) => (
                <label key={k}>
                  {k === 'start' ? 'Start date' : 'End date'}
                  <input
                    type="date"
                    value={c[k]}
                    onChange={(e) => patch({ [k]: e.target.value })}
                  />
                </label>
              ))}
              <label>
                Delay in seconds
                <input
                  type="number"
                  min="0"
                  value={c.autoOpenAfterMs / 1000}
                  onChange={(e) => patch({ autoOpenAfterMs: Number(e.target.value) * 1000 })}
                />
              </label>
            </div>
            <p>
              Leave dates empty to run continuously. One test spin per published version in each
              tab. Verification uses a preview code.
            </p>
            <label>
              Offer terms
              <textarea
                rows="2"
                placeholder="Where and when can visitors use this reward?"
                value={c.terms}
                onChange={(e) => patch({ terms: e.target.value })}
              />
            </label>
          </section>
          <section className="panel inputs">
            <div className="row spread">
              <h2>Prizes</h2>
              <button
                className="button"
                disabled={c.rewards.length >= 12}
                onClick={() =>
                  patch({
                    rewards: [
                      ...c.rewards,
                      {
                        id: crypto.randomUUID(),
                        title: 'New reward',
                        weight: 1,
                        label: ['New', 'reward'],
                        tone: 'ivory',
                      },
                    ],
                  })
                }
              >
                <Plus size={16} />
                Add prize
              </button>
            </div>
            <p>
              Open a prize to change it. A weight of 2 gives twice the chance of a weight of 1. The
              wheel shows {slices.length} slices.
            </p>
            {c.rewards.map((r) => (
              <details key={r.id} className="prize">
                <summary>
                  <Gift size={18} />
                  {r.title || 'Untitled reward'}
                  <span className="tag">
                    {r.enabled === false
                      ? 'Off'
                      : total
                        ? Math.round((1000 * r.weight) / total) / 10 + '%'
                        : '0%'}
                  </span>
                </summary>
                <div className="pair">
                  <label>
                    Prize title
                    <input
                      value={r.title}
                      onChange={(e) => setReward(r.id, { title: e.target.value })}
                    />
                  </label>
                  <label>
                    Weight
                    <input
                      type="number"
                      min="1"
                      value={r.weight || ''}
                      onChange={(e) => setReward(r.id, { weight: Number(e.target.value) })}
                    />
                  </label>
                  {[0, 1].map((i) => (
                    <label key={i}>
                      Wheel label · line {i + 1}
                      <input
                        maxLength={15}
                        value={r.label[i] || ''}
                        onChange={(e) => {
                          const label = [...r.label];
                          label[i] = e.target.value;
                          setReward(r.id, { label });
                        }}
                      />
                    </label>
                  ))}
                  <label>
                    Slice colour
                    <select
                      value={r.tone}
                      onChange={(e) => setReward(r.id, { tone: e.target.value })}
                    >
                      <option value="emerald">Emerald</option>
                      <option value="ivory">Ivory</option>
                    </select>
                  </label>
                  <label className="tick">
                    <input
                      type="checkbox"
                      checked={r.enabled !== false}
                      onChange={(e) => setReward(r.id, { enabled: e.target.checked })}
                    />
                    Enabled
                  </label>
                </div>
                <button
                  className="text-button"
                  onClick={() => {
                    if (confirm('Remove this prize from the draft?'))
                      patch({ rewards: c.rewards.filter((x) => x.id !== r.id) });
                  }}
                >
                  <Trash2 size={16} />
                  Remove prize
                </button>
              </details>
            ))}
          </section>
        </>
      )}
    </>
  );
}
