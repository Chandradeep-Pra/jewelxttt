import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { loadWorkspace } from './storage';
import { useRecords, addEnquiry } from './records';
import {
  productsFor,
  estimate,
  rupees,
  campaignActive,
  pathName,
  displayProduct,
} from './workspace';
import { coverUrl, reference, metalLabel } from './products';
import { HeroCarousel } from '../../../src/HeroCarousel';
import { ShowcaseFilm } from '../../../src/components/ShowcaseFilm';
import { CategorySection, StorySection, AppFooter } from '../../../src/components/HomeSections';
import { FeaturedCollections } from '../../../src/components/FeaturedCollections';
import { EnquiryRow } from '../../../src/components/Catalogue';
import { AppDialogs } from '../../../src/components/AppDialogs';
import { Showroom } from '../../../src/showroom/Showroom';
import { RewardWheelDialog } from '../../../src/components/RewardWheelDialog';
import { createPreviewRewardService } from '../../../src/services/rewardService';
import { useRewardCampaign } from '../../../src/useRewardCampaign';
import { useMetalRates } from '../../../src/useMetalRates';
import { getLiveCalculatorPrice, calculatorSelectionFor } from '../../../src/livePricing';
import { priceBands, matchesPriceBand } from '../../../src/samplePricing';
import { matchesSearch } from '../../../src/catalogueSearch';
import { normaliseIndianMobile, validateContactDetails } from '../../../src/contactValidation';
import { PriceBreakup } from '../../../src/components/PriceBreakup';
import './shop.css';

export function Shop() {
  const [version, setVersion] = useState();
  useEffect(() => {
    loadWorkspace()
      .then((s) => setVersion(s.history[0] || null))
      .catch(() => setVersion(null));
  }, []);
  if (!version)
    return (
      <p className="local-empty">
        {version === null
          ? 'No version published in this browser. Open Publishing in Admin to publish a draft.'
          : 'Opening preview…'}
      </p>
    );
  return <Published version={version} data={version.data} />;
}

function Enquire({ data, selected, back, update, extra, favourites }) {
  const [message, setMessage] = useState(
    'Hello, I would like to enquire about ' +
      (selected
        ? selected.name + ' (' + reference(selected.id) + ', ' + metalLabel(selected) + ')'
        : 'your jewellery') +
      '. ' +
      extra,
  );
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState(false);
  const phone = normaliseIndianMobile(data.preferences.phone);
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const error = Object.values(validateContactDetails(values))[0];
    if (error || !message.trim()) {
      setNotice(error || 'Please enter your question.');
      return;
    }
    if (
      update(
        addEnquiry({
          name: values.name.trim(),
          phone: normaliseIndianMobile(values.phone),
          message,
          productId: selected?.id,
          saved: values.share ? favourites : [],
        }),
      )
    )
      setDone(true);
  }
  return (
    <section className="shop-content narrow">
      <button onClick={back}>← Back</button>
      <h1>Start a conversation</h1>
      {done ? (
        <p role="status">Enquiry saved in this browser. Open Enquiries in Admin to follow up.</p>
      ) : (
        <>
          <label>
            Your enquiry
            <textarea rows="4" value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>
          <div className="shop-buttons">
            {phone && (
              <a
                className="primary"
                href={'https://wa.me/91' + phone + '?text=' + encodeURIComponent(message)}
                target="_blank"
                rel="noreferrer"
              >
                Open WhatsApp
              </a>
            )}
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(message);
                  setNotice('Copied');
                } catch {
                  setNotice('Select the text above to copy it.');
                }
              }}
            >
              Copy enquiry
            </button>
          </div>
          <form onSubmit={submit}>
            <h2>Test a follow-up</h2>
            <p>Use sample details. This saves an enquiry in your local admin.</p>
            <label>
              Name
              <input name="name" required maxLength={80} />
            </label>
            <label>
              Indian mobile number
              <input name="phone" required type="tel" />
            </label>
            {favourites.length > 0 && (
              <label className="share-saved">
                <input name="share" type="checkbox" />
                Include my saved designs in this enquiry
              </label>
            )}
            <button className="primary">Save test enquiry</button>
          </form>
          <p role="status">{notice}</p>
        </>
      )}
    </section>
  );
}

function Published({ version, data }) {
  const { website: w, preferences: settings } = data;
  const [hash, route] = useState(location.hash);
  const [query, search] = useState('');
  const [sort, order] = useState('featured');
  const [filter, filterBy] = useState({});
  const [favourites, favourite] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('preview-hearts') || '[]');
    } catch {
      return [];
    }
  });
  const [modal, open] = useState(null);
  const [photo, picture] = useState(null);
  const [notice, notify] = useState('');
  const [weight, weigh] = useState(10),
    [metal, setMetal] = useState('Gold'),
    [purity, setPurity] = useState('22');
  const [question, ask] = useState(null);
  const [records, update] = useRecords();
  const rates = useMetalRates();
  const video = useRef(null);
  const service = useMemo(() => {
    const adapter = createPreviewRewardService({
      ...data.campaign,
      id: version.id,
      enabled: campaignActive(data.campaign),
    });
    return {
      ...adapter,
      async claim(input) {
        const receipt = await adapter.claim(input);
        const code = receipt.awardId.slice(0, 8).toUpperCase();
        const reward = data.campaign.rewards.find((r) => r.id === input.award.rewardId);
        if (
          !update((r) =>
            r.claims.some((c) => c.id === receipt.awardId)
              ? r
              : {
                  ...r,
                  claims: [
                    { id: receipt.awardId, code, title: reward.title, at: Date.now() },
                    ...r.claims,
                  ],
                },
          )
        )
          throw Error('Could not save this test receipt.');
        return receipt;
      },
    };
  }, [version, data, update]);
  const wheel = useRewardCampaign(service);
  const close = useCallback(() => {
    open(null);
    picture(null);
  }, []);
  const ready = useCallback(() => {}, []);
  const assignments = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(data.showroom).map(([station, id]) => {
          const p = data.products.find((x) => x.id === id && !x.archived);
          return [station, p ? displayProduct(p) : null];
        }),
      ),
    [data],
  );
  const [page, key] = hash.slice(1).split('/');
  const home = !page || page === 'home';
  const selected =
    page === 'design' ? data.products.find((p) => !p.archived && reference(p.id) === key) : null;
  const choose = (dest) => {
    location.hash =
      dest.type === 'product'
        ? 'design/' + reference(dest.id)
        : 'browse/' + (dest.id === 'All Jewellery' ? '' : dest.id);
  };
  useEffect(() => {
    const sync = () => {
      route(location.hash);
      ask(null);
      filterBy({});
      search('');
      close();
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [close]);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  useEffect(() => {
    if (!home || question || modal || wheel.seen || !wheel.available) return;
    const timer = setTimeout(() => {
      if (!document.hidden && video.current?.paused !== false) {
        wheel.markSeen();
        open('rewards');
      }
    }, data.campaign.autoOpenAfterMs);
    return () => clearTimeout(timer);
  }, [home, question, modal, wheel.available, wheel.seen, wheel.markSeen, data]);
  if (page === 'showroom')
    return (
      <Showroom
        active
        onReady={ready}
        assignments={assignments}
        onEnter={() => (location.hash = 'home')}
      />
    );
  const scope = productsFor(data, key).filter(
    (p) => page !== 'wishlist' || favourites.includes(p.id),
  );
  const groups = [
    {
      id: 'budget',
      name: 'Price',
      read: (p) => {
        const amount = estimate(p);
        return amount === null
          ? []
          : priceBands.filter((b) => matchesPriceBand(amount, b)).map((b) => b.label);
      },
    },
    ...data.groups.map((g) => ({
      ...g,
      read: (p) => (g.id === 'metal' ? [metalLabel(p)] : p.attributes?.[g.id] || []),
    })),
  ];
  const results = scope.filter(
    (p) =>
      matchesSearch({ ...displayProduct(p), category: pathName(data, p.categoryId) }, query) &&
      groups.every((g) => !filter[g.id] || g.read(p).includes(filter[g.id])),
  );
  if (sort === 'az') results.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'weight')
    results.sort((a, b) => (Number(a.weight) || Infinity) - (Number(b.weight) || Infinity));
  function heart(p) {
    const next = favourites.includes(p.id)
      ? favourites.filter((id) => id !== p.id)
      : [...favourites, p.id];
    try {
      localStorage.setItem('preview-hearts', JSON.stringify(next));
      favourite(next);
    } catch {
      notify('Could not save favourites in this browser.');
    }
  }
  function enquiry(extra = '') {
    close();
    ask({ extra });
    window.scrollTo(0, 0);
  }
  function calculator() {
    const pre = calculatorSelectionFor(metalLabel(selected));
    setMetal(pre.metal);
    setPurity(pre.purity);
    weigh(selected.weight);
    open('calculator');
  }
  const live =
    selected &&
    estimate(selected) &&
    (selected.metal.trim().toLowerCase() === 'gold' ? /^(24|22|18)kt?$/i : /^(925|999)$/).test(
      selected.purity.trim(),
    )
      ? getLiveCalculatorPrice(
          selected.weight,
          calculatorSelectionFor(metalLabel(selected)).metal,
          calculatorSelectionFor(metalLabel(selected)).purity,
          rates,
        )
      : null;
  const tiles = w.tiles
    .filter((t) => t.visible)
    .map((t) => [data.categories.find((c) => c.id === t.id)?.name, t.image, t.id]);
  const pause = !!modal;
  return (
    <>
      <header className="shop-top">
        <a href="#home" onClick={() => ask(null)}>
          {w.footer.brand}
        </a>
        <a href="#browse" onClick={() => ask(null)}>
          All jewellery
        </a>
        <a href="#showroom">3D showroom</a>
        <a href="#wishlist" onClick={() => ask(null)}>
          Wishlist (
          {favourites.filter((id) => data.products.some((p) => p.id === id && !p.archived)).length})
        </a>
        {wheel.available && (
          <button
            onClick={() => {
              wheel.markSeen();
              open('rewards');
            }}
          >
            Spin & win
          </button>
        )}
        <small>Local preview · v{version.number}</small>
      </header>
      {question ? (
        <Enquire
          data={data}
          selected={selected}
          back={() => ask(null)}
          update={update}
          favourites={favourites.filter((id) =>
            data.products.some((p) => p.id === id && !p.archived),
          )}
          extra={question.extra}
        />
      ) : home ? (
        <main>
          <HeroCarousel
            banners={w.banners}
            suspended={pause}
            onAction={(b) => choose(b.destination)}
          />
          {w.film.enabled && <ShowcaseFilm videoRef={video} film={w.film} suspended={pause} />}
          <CategorySection
            title={w.categoryHeading}
            items={tiles}
            onBrowse={(_, id) => (location.hash = id ? 'browse/' + id : 'browse')}
          />
          <section className="catalogue catalogue--featured">
            <FeaturedCollections
              title={w.collectionsHeading}
              collections={w.collections.map((c) => ({ ...c, category: c.target }))}
              showUtilities={false}
              onOpenCollection={(id) => (location.hash = 'browse/' + id)}
            />
            <div className="tools">
              <button onClick={() => open('rates')}>{w.utilities.rates} →</button>
              {settings.tryOn && (
                <button onClick={() => open('tryon')}>{w.utilities.tryOn} →</button>
              )}
            </div>
            <EnquiryRow label={w.enquiry} onEnquire={() => enquiry()} />
          </section>
          <StorySection
            content={{ ...w.story, category: w.story.target }}
            onBrowse={(id) => (location.hash = 'browse/' + id)}
          />
        </main>
      ) : selected ? (
        <main className="shop-content">
          <a href="#browse">← All jewellery</a>
          <div className="shop-piece">
            <img src={coverUrl(selected.image)} alt={selected.name} />
            <div>
              <p>
                {reference(selected.id)} · {pathName(data, selected.categoryId)}
              </p>
              <h1>{selected.name}</h1>
              <p>{selected.description}</p>
              <p>
                {metalLabel(selected)}{' '}
                {selected.weight && ' · ' + selected.weight + ' g (' + selected.weightStatus + ')'}
              </p>
              {[selected.dimensions, selected.variants, selected.stones]
                .filter(Boolean)
                .map((v, i) => (
                  <p key={i}>{v}</p>
                ))}
              <div className="shop-buttons">
                <button className="primary" onClick={() => enquiry()}>
                  {w.enquiry}
                </button>
                <button onClick={() => heart(selected)}>
                  {favourites.includes(selected.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                </button>
                {settings.tryOn && (
                  <button onClick={() => open('tryon')}>{w.utilities.tryOn}</button>
                )}
              </div>
            </div>
          </div>
          <PriceBreakup
            product={displayProduct(selected)}
            estimate={live}
            loading={rates.loading}
            onCalculator={calculator}
            onEnquire={() => enquiry()}
          />
        </main>
      ) : page === 'design' ? (
        <p className="local-empty">This design is unavailable.</p>
      ) : (
        <main className="shop-content">
          <h1>
            {page === 'wishlist'
              ? 'Wishlist'
              : key === '@gold' || key === 'Gold'
                ? 'Gold'
                : pathName(data, key) || 'All jewellery'}
          </h1>
          <div className="shop-buttons">
            <input
              aria-label="Search designs"
              value={query}
              placeholder="Search designs"
              onChange={(e) => search(e.target.value)}
            />
            {groups.map((g) => {
              const allowed = data.categories.find((c) => c.id === key)?.filters[g.id];
              const choices = [...new Set(scope.flatMap(g.read))].filter(
                (v) => v && (!allowed?.length || allowed.includes(v)),
              );
              return (
                choices.length > 0 && (
                  <select
                    key={g.id}
                    aria-label={g.name}
                    value={filter[g.id] || ''}
                    onChange={(e) => filterBy({ ...filter, [g.id]: e.target.value })}
                  >
                    <option value="">{g.name}</option>
                    {choices.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                )
              );
            })}
            <select aria-label="Sort" value={sort} onChange={(e) => order(e.target.value)}>
              <option value="featured">Featured</option>
              <option value="az">Name A–Z</option>
              <option value="weight">Lightest first</option>
            </select>
          </div>
          {!results.length && <p>No matching designs.</p>}
          <div className="shop-grid">
            {results.map((p) => (
              <a key={p.id} href={'#design/' + reference(p.id)}>
                <img src={coverUrl(p.image)} alt="" />
                <h2>{p.name}</h2>
                <p>
                  {metalLabel(p)} ·{' '}
                  {estimate(p) ? rupees(estimate(p)) + ' sample estimate' : 'Enquire for price'}
                </p>
              </a>
            ))}
          </div>
        </main>
      )}
      <AppFooter content={w.footer} film={w.film} onEnquire={() => enquiry()} />
      {modal === 'rewards' ? (
        <RewardWheelDialog
          controller={wheel}
          onClose={close}
          receipt={records.claims.find((c) => c.id === wheel.award?.id)?.code}
        />
      ) : (
        <AppDialogs
          modal={modal}
          onClose={close}
          metalRates={rates}
          selected={selected || { name: 'Jewellery', id: 0 }}
          photo={photo}
          onPhotoChange={picture}
          onNotify={notify}
          weight={weight}
          metal={metal}
          purity={purity}
          onMetalChange={(value) => {
            setMetal(value);
            setPurity(value === 'Gold' ? '22' : '925');
          }}
          onPurityChange={setPurity}
          onWeightChange={weigh}
          onModalChange={(next) =>
            next === 'enquiry' ? enquiry(weight + ' g · ' + metal + ' ' + purity) : open(next)
          }
        />
      )}
      {notice && (
        <p className="toast" role="status" onClick={() => notify('')}>
          {notice}
        </p>
      )}
    </>
  );
}
