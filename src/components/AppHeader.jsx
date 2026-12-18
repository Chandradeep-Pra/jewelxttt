import { BrandMark } from './BrandMark';
import { Heart, List, MagnifyingGlass, User, X } from '@phosphor-icons/react';
import { JewelleryNavigation } from '../JewelleryNavigation';
import { useCompactHeader } from '../useCompactHeader';
import { MetalRateStrip } from './MetalRates';
import './AppHeader.css';

export function AppHeader({
  metalRates,
  onRates,
  products,
  category,
  menu,
  search,
  wishOnly,
  wishlistCount,
  onMenuToggle,
  onHome,
  onOpenSearch,
  searchOpen,
  locked,
  onWishlist,
  onSignIn,
  onBrowse,
  onMobileClose,
}) {
  const compact = useCompactHeader(locked);
  return (
    <>
      <header className={`site-header${compact ? ' is-compact' : ''}`}>
        <MetalRateStrip rates={metalRates} onOpen={onRates} />
        <div className="header-inner">
          <button
            className="icon mobile-menu"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            aria-expanded={menu}
            aria-controls="mobile-jewellery-navigation"
            onClick={onMenuToggle}
          >
            {menu ? <X /> : <List />}
          </button>
          <button className="brand" aria-label="Ranasaria Jewellers home" onClick={onHome}>
            <BrandMark className="brand-mark" />
            <span>
              RANASARIA<small>JEWELLERS</small>
            </span>
          </button>
          <button
            type="button"
            className="search header-search"
            aria-label="Search jewellery"
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            onClick={onOpenSearch}
          >
            <MagnifyingGlass aria-hidden="true" />
            <span className="header-search-text">{search || 'Search jewellery, designs...'}</span>
          </button>
          <button
            type="button"
            className="header-action compact-search-action"
            aria-label="Search jewellery"
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            onClick={onOpenSearch}
          >
            <MagnifyingGlass aria-hidden="true" />
          </button>
          <button
            className={'header-action wishlist-action ' + (wishOnly ? 'active' : '')}
            onClick={onWishlist}
            aria-label={`Wishlist, ${wishlistCount} saved designs`}
          >
            <Heart weight={wishOnly ? 'fill' : 'regular'} />
            <span>{wishlistCount > 0 ? ` (${wishlistCount})` : ''}</span>
          </button>
          <button
            className="header-action account"
            aria-label="Sign in to Ranasaria"
            onClick={onSignIn}
          >
            <User />
          </button>
        </div>
        <div className="desktop-category-region" inert={compact} aria-hidden={compact || undefined}>
          <JewelleryNavigation
            products={products}
            category={category}
            onBrowse={onBrowse}
            mobileOpen={menu}
            onMobileClose={onMobileClose}
            collapsed={compact}
          />
        </div>
      </header>
      <div className="site-header-space" aria-hidden="true" />
    </>
  );
}
