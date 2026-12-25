import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HeroCarousel } from '../../../src/HeroCarousel.jsx';
import { ShowcaseFilm } from '../../../src/components/ShowcaseFilm.jsx';
import { CategorySection, StorySection, AppFooter } from '../../../src/components/HomeSections.jsx';
import {
  FeaturedCollections,
  FeaturedUtilities,
} from '../../../src/components/FeaturedCollections.jsx';
import { EnquiryRow } from '../../../src/components/Catalogue.jsx';
import { sectionNames } from './websiteDraft';
import '../../../src/styles.css';
import './previewFrame.css';

function tellAdmin(payload) {
  if (window.parent !== window) window.parent.postMessage(payload, location.origin);
}

function EditableSection({ id, children }) {
  function edit() {
    tellAdmin({ type: 'edit-home-section', section: id, scrollY: window.scrollY });
  }
  return (
    <div
      className="editable-section"
      id={'section-' + id}
      onClick={(event) => {
        if (!event.target.closest('button, a')) edit();
      }}
    >
      <button className="edit-section-button" onClick={edit}>
        Edit {sectionNames[id].toLowerCase()}
      </button>
      {children(edit)}
    </div>
  );
}

function PreviewFrame() {
  const [model, setModel] = useState(null);
  const restored = useRef(false);
  useEffect(() => {
    function receive(event) {
      if (
        event.source !== window.parent ||
        event.origin !== location.origin ||
        event.data?.type !== 'homepage-draft'
      )
        return;
      setModel(event.data);
    }
    window.addEventListener('message', receive);
    tellAdmin({ type: 'homepage-ready' });
    return () => window.removeEventListener('message', receive);
  }, []);
  useLayoutEffect(() => {
    if (!model || restored.current) return;
    if (typeof model.scrollY === 'number') window.scrollTo(0, model.scrollY);
    else if (model.section) document.getElementById('section-' + model.section)?.scrollIntoView();
    if (model.section)
      document
        .querySelector('#section-' + model.section + ' .edit-section-button')
        ?.focus({ preventScroll: true });
    restored.current = true;
  }, [model]);

  if (!model) return null;
  const { website, categories } = model;
  const tiles = website.tiles
    .filter((tile) => tile.visible)
    .flatMap((tile) => {
      const category = categories.find((row) => row.id === tile.id);
      return category ? [[category.name, tile.image, tile.id]] : [];
    });
  function destination(value) {
    tellAdmin({ type: 'preview-destination', destination: value });
  }
  function browse(name) {
    const category = categories.find((row) => row.id === name);
    destination(
      category
        ? { type: 'category', id: category.id }
        : { type: 'catalogue', id: name === '@gold' ? 'Gold' : name },
    );
  }
  return (
    <>
      <main>
        <EditableSection id="banners">
          {() => (
            <HeroCarousel
              banners={website.banners}
              suspended
              onAction={(banner) => destination(banner.destination)}
            />
          )}
        </EditableSection>
        <EditableSection id="film">
          {() =>
            website.film.enabled ? (
              <ShowcaseFilm film={website.film} />
            ) : (
              <p style={{ padding: 40 }}>Film hidden</p>
            )
          }
        </EditableSection>
        <EditableSection id="tiles">
          {() => (
            <CategorySection
              items={tiles}
              title={website.categoryHeading}
              onBrowse={(_, id) =>
                destination(
                  id ? { type: 'category', id } : { type: 'catalogue', id: 'All Jewellery' },
                )
              }
            />
          )}
        </EditableSection>
        <section
          className="catalogue catalogue--featured"
          aria-label="Featured jewellery collections"
        >
          <EditableSection id="collections">
            {() => (
              <FeaturedCollections
                collections={website.collections.map((c) => ({ ...c, category: c.target }))}
                title={website.collectionsHeading}
                showUtilities={false}
                onOpenCollection={browse}
              />
            )}
          </EditableSection>
          <EditableSection id="utilities">
            {(edit) => (
              <FeaturedUtilities labels={website.utilities} onRates={edit} onTryOn={edit} />
            )}
          </EditableSection>
          <EditableSection id="enquiry">
            {(edit) => <EnquiryRow label={website.enquiry} onEnquire={edit} />}
          </EditableSection>
        </section>
        <EditableSection id="story">
          {() => (
            <StorySection
              content={{ ...website.story, category: website.story.target }}
              onBrowse={browse}
            />
          )}
        </EditableSection>
      </main>
      <EditableSection id="footer">
        {(edit) => <AppFooter film={website.film} content={website.footer} onEnquire={edit} />}
      </EditableSection>
    </>
  );
}

const root = createRoot(document.getElementById('root'));
if (new URLSearchParams(location.search).has('published'))
  import('./Shop').then(({ Shop }) => root.render(<Shop />));
else
  root.render(
    <React.StrictMode>
      <PreviewFrame />
    </React.StrictMode>,
  );
