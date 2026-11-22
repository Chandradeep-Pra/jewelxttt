import { useState, useRef, useCallback } from 'react';
import { Check } from '@phosphor-icons/react';
import './styles.css';
import { MobileNavigation } from './MobileNavigation';
import { HeroCarousel } from './HeroCarousel';
import { useCatalogueFilters } from './useCatalogueFilters';
import { useProductPage } from './useProductPage';
import { products } from './data/catalogue';
import { AppHeader } from './components/AppHeader';
import { CategorySection, StorySection, AppFooter } from './components/HomeSections';
import { Catalogue } from './components/Catalogue';
import { AppDialogs } from './components/AppDialogs';
import { ProductPage } from './components/ProductPage';
import { SearchDialog } from './components/SearchDialog';

export function App() {
  const [category, setCategory] = useState('All Jewellery'),
    [search, setSearch] = useState(''),
    [wishlist, setWishlist] = useState([]),
    [wishOnly, setWishOnly] = useState(false),
    [modal, setModal] = useState(null),
    [selected, setSelected] = useState(products[0]),
    [menu, setMenu] = useState(false),
    [sort, setSort] = useState('featured'),
    [toast, setToast] = useState(''),
    [weight, setWeight] = useState(10),
    [metal, setMetal] = useState('Gold'),
    [photo, setPhoto] = useState(null),
    [demoUser, setDemoUser] = useState('');
  const catalogue = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const [navigationIds, setNavigationIds] = useState(null),
    [navigationTitle, setNavigationTitle] = useState('');
  const [collectionReturn, setCollectionReturn] = useState(null);
  const catalogueFilters = useCatalogueFilters({
    products,
    category,
    search,
    wishlist,
    wishOnly,
    navigationIds,
  });
  const closeForProductNavigation = useCallback(() => {
    setSearchOpen(false);
    setModal(null);
    setMenu(false);
    catalogueFilters.close();
  }, [catalogueFilters.close]);
  const productPage = useProductPage(products, catalogue, closeForProductNavigation);
  const closeMobileMenu = useCallback(() => setMenu(false), []);
  const signInFromMenu = useCallback(() => {
    setMenu(false);
    setModal('login');
  }, []);
  const clearNavigationFilter = () => {
    setNavigationIds(null);
    setNavigationTitle('');
    catalogueFilters.replace();
  };
  const notify = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 3500);
  };
  const browse = (c = 'All Jewellery', ids = null, title = '', filterSelection = null) => {
    productPage.dismiss();
    setCategory(c);
    // Facets belong to the shared filter state, rather than a hidden fixed ID restriction.
    const categoryIds = c === 'All Jewellery' ? products.map((product) => product.id) : null;
    setNavigationIds(filterSelection ? categoryIds : (ids ?? categoryIds));
    setNavigationTitle(filterSelection ? c : title);
    catalogueFilters.replace(filterSelection);
    setWishOnly(false);
    setSearch('');
    setMenu(false);
    setTimeout(() => {
      catalogue.current?.focus({ preventScroll: true });
      catalogue.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 30);
  };
  const openCollection = (collectionCategory, title, position) => {
    setCollectionReturn({ ...position, category: collectionCategory, restore: false });
    browse(collectionCategory, null, title);
  };
  const backToCollections = () => {
    clearNavigationFilter();
    setCategory('All Jewellery');
    setSearch('');
    setWishOnly(false);
    setMenu(false);
    setCollectionReturn((previous) => ({
      category: null,
      scrollLeft: 0,
      sectionTop: 20,
      ...previous,
      restore: true,
    }));
  };
  const finishCollectionReturn = useCallback(() => {
    setCollectionReturn((previous) =>
      previous?.restore ? { ...previous, restore: false } : previous,
    );
  }, []);
  const heart = (p) =>
    setWishlist((w) => (w.includes(p.id) ? w.filter((x) => x !== p.id) : [...w, p.id]));
  const detail = (p) => {
    setSelected(p);
    setWeight(p.weight);
    setMetal(p.category === 'Silver' ? 'Silver' : 'Gold');
    productPage.open(p);
  };
  let filtered = [...catalogueFilters.designs];
  if (sort === 'az') filtered.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'weight') filtered.sort((a, b) => a.weight - b.weight);
  const isHome =
    category === 'All Jewellery' &&
    !search &&
    !wishOnly &&
    navigationIds === null &&
    catalogueFilters.chips.length === 0;
  const shown = isHome ? filtered.slice(0, 4) : filtered;

  const closeDialog = useCallback(() => setModal(null), []);
  const goHome = () => {
    productPage.dismiss();
    setCollectionReturn(null);
    clearNavigationFilter();
    setSearch('');
    setCategory('All Jewellery');
    setWishOnly(false);
    setMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const searchJewellery = (value) => {
    productPage.dismiss();
    clearNavigationFilter();
    setSearch(value);
    setCategory('All Jewellery');
    setWishOnly(false);
  };
  const openSearch = () => {
    setMenu(false);
    setModal(null);
    catalogueFilters.close();
    setSearchOpen(true);
  };
  const applySearch = (query) => {
    setSearchOpen(false);
    searchJewellery(query.trim());
    setNavigationIds(products.map((product) => product.id));
  };
  const submitSearch = (query) => {
    applySearch(query);
    requestAnimationFrame(() => {
      catalogue.current?.focus({ preventScroll: true });
      catalogue.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
        block: 'start',
      });
    });
  };
  const chooseSearchResult = (product, query) => {
    applySearch(query);
    requestAnimationFrame(() => {
      const source = [
        ...(catalogue.current?.querySelectorAll('.product-detail-action') ?? []),
      ].find(
        (element) => element.getAttribute('aria-label') === `View details for ${product.name}`,
      );
      source?.focus({ preventScroll: true });
      source?.scrollIntoView({ behavior: 'instant', block: 'center' });
      detail(product);
    });
  };
  const toggleWishlist = () => {
    productPage.dismiss();
    clearNavigationFilter();
    setWishOnly(!wishOnly);
    setCategory('All Jewellery');
    setSearch('');
    setMenu(false);
    catalogue.current?.scrollIntoView({ behavior: 'smooth' });
  };
  const openTryOn = () => {
    setPhoto(null);
    setModal('tryon');
  };
  const enquireFromCatalogue = () => {
    setSelected(shown[0] ?? products[0]);
    setModal('enquiry');
  };
  const signIn = (name) => {
    setDemoUser(name);
    setModal(null);
    notify('Welcome. Your preview profile is ready.');
  };
  const openProductDialog = (type) => {
    const product = productPage.product;
    if (!product) return;
    setSelected(product);
    setWeight(product.weight);
    setMetal(product.metal.includes('Gold') ? 'Gold' : 'Silver');
    if (type === 'tryon') setPhoto(null);
    setModal(type);
  };

  return (
    <>
      <a
        className="skip"
        href={productPage.product ? window.location.hash : '#catalogue'}
        onClick={(event) => {
          if (!productPage.product) return;
          event.preventDefault();
          document.getElementById('product-title')?.focus();
        }}
      >
        {productPage.product ? 'Skip to product' : 'Skip to jewellery'}
      </a>
      <AppHeader
        products={products}
        category={category}
        menu={menu}
        search={search}
        wishOnly={wishOnly}
        wishlistCount={wishlist.length}
        onMenuToggle={() => setMenu(!menu)}
        onHome={goHome}
        onOpenSearch={openSearch}
        searchOpen={searchOpen}
        locked={searchOpen || menu || Boolean(modal) || catalogueFilters.open}
        onWishlist={toggleWishlist}
        onSignIn={signInFromMenu}
        onBrowse={browse}
        onMobileClose={closeMobileMenu}
      />
      {menu && (
        <MobileNavigation
          products={products}
          category={category}
          onBrowse={browse}
          onClose={closeMobileMenu}
          onSignIn={signInFromMenu}
          userName={demoUser}
        />
      )}
      <main hidden={Boolean(productPage.product)}>
        <HeroCarousel
          onBrowse={browse}
          suspended={
            menu ||
            Boolean(modal) ||
            catalogueFilters.open ||
            searchOpen ||
            Boolean(productPage.product)
          }
        />
        <CategorySection category={category} onBrowse={browse} />
        <Catalogue
          catalogueRef={catalogue}
          wishOnly={wishOnly}
          search={search}
          navigationTitle={navigationTitle}
          category={category}
          isHome={isHome}
          designs={shown}
          resultCount={filtered.length}
          sort={sort}
          onSort={setSort}
          onBrowse={browse}
          onOpenCollection={openCollection}
          onBackToCollections={backToCollections}
          collectionReturn={collectionReturn}
          onCollectionRestored={finishCollectionReturn}
          samplePriceFilter={catalogueFilters.samplePrice}
          filters={catalogueFilters}
          wishlist={wishlist}
          onDetail={detail}
          onToggleWishlist={heart}
          onRates={() => setModal('rates')}
          onTryOn={openTryOn}
          onEnquire={enquireFromCatalogue}
        />
        <StorySection onBrowse={browse} />
      </main>
      {productPage.product && (
        <ProductPage
          key={productPage.product.id}
          product={productPage.product}
          saved={wishlist.includes(productPage.product.id)}
          onBack={() => {
            if (!productPage.back()) browse();
          }}
          onSave={() => heart(productPage.product)}
          onEnquire={() => openProductDialog('enquiry')}
          onCalculator={() => openProductDialog('calculator')}
          onTryOn={() => openProductDialog('tryon')}
        />
      )}
      <div className={productPage.product ? 'product-footer' : undefined}>
        <AppFooter
          onEnquire={() =>
            productPage.product ? openProductDialog('enquiry') : setModal('enquiry')
          }
        />
      </div>
      {toast && (
        <div className="toast" role="status">
          <Check />
          {toast}
        </div>
      )}
      <AppDialogs
        modal={modal}
        onClose={closeDialog}
        onModalChange={setModal}
        selected={selected}
        weight={weight}
        onWeightChange={setWeight}
        metal={metal}
        onMetalChange={setMetal}
        photo={photo}
        onPhotoChange={setPhoto}
        onNotify={notify}
        onSignIn={signIn}
      />
      {searchOpen && (
        <SearchDialog
          products={products}
          initialQuery={search}
          onClose={closeSearch}
          onSearch={submitSearch}
          onChoose={chooseSearchResult}
        />
      )}
    </>
  );
}
