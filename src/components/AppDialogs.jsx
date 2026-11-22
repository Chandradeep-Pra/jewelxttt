import { useLayoutEffect, useRef } from 'react';
import { ArrowRight, Camera, X } from '@phosphor-icons/react';
import { sampleRates } from '../samplePricing';
import { formatCurrency } from '../utils/formatCurrency';
import { SampleCalculator } from './SampleCalculator';

export function AppDialogs({
  modal,
  onClose,
  onModalChange,
  selected,
  weight,
  onWeightChange,
  metal,
  onMetalChange,
  photo,
  onPhotoChange,
  onNotify,
  onSignIn,
}) {
  const closeRef = useRef(null);
  const overlayRef = useRef(null);
  const isOpen = Boolean(modal);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const old = document.activeElement;
    const overflow = document.body.style.overflow;
    const siblings = [...document.getElementById('root').children]
      .filter((element) => element !== overlayRef.current)
      .map((element) => [element, element.inert]);
    siblings.forEach(([element]) => {
      element.inert = true;
    });
    const fn = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const el = document.querySelector('.dialog');
        const f = [...el.querySelectorAll('button,input,select,textarea,a[href]')].filter(
          (x) => !x.disabled && x.getClientRects().length,
        );
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
          e.preventDefault();
          f[0]?.focus();
        }
      }
    };
    document.addEventListener('keydown', fn);
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      siblings.forEach(([element, inert]) => {
        element.inert = inert;
      });
      document.removeEventListener('keydown', fn);
      if (old?.isConnected) old.focus({ preventScroll: true });
    };
  }, [isOpen, onClose]);
  useLayoutEffect(() => {
    if (modal) closeRef.current?.focus();
  }, [modal]);

  if (!modal) return null;
  const inquiry = `Hello, I would like to enquire about ${selected.name} (${selected.metal}, design RJ-${String(selected.id).padStart(3, '0')}). Please share availability, current price and details.`;

  return (
    <div
      className="overlay"
      ref={overlayRef}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <button
          className="close icon"
          ref={closeRef}
          aria-label="Close dialog"
          onClick={() => onClose()}
        >
          <X />
        </button>
        {modal === 'rates' && (
          <>
            <p className="eyebrow">A LITTLE CLARITY, BEFORE YOU CHOOSE</p>
            <h2 id="dialog-title">Gold & silver rates</h2>
            <p>
              Illustrative rates for exploring the design preview. These are not live market prices.
            </p>
            <div className="rate">
              <span>
                Gold · 22kt<small>Per gram</small>
              </span>
              <strong>{formatCurrency(sampleRates.gold)}</strong>
            </div>
            <div className="rate">
              <span>
                Silver<small>Per gram</small>
              </span>
              <strong>{formatCurrency(sampleRates.silver)}</strong>
            </div>
            <p className="fine">
              A live rate provider will supply current rates once connected. Your final quote also
              includes applicable making charges, stones and taxes.
            </p>
            <button className="primary full" onClick={() => onModalChange('calculator')}>
              Explore the price calculator <ArrowRight />
            </button>
          </>
        )}
        {modal === 'calculator' && (
          <SampleCalculator
            weight={weight}
            metal={metal}
            onWeightChange={onWeightChange}
            onMetalChange={onMetalChange}
            onEnquire={() => onModalChange('enquiry')}
          />
        )}
        {modal === 'enquiry' && (
          <>
            <p className="eyebrow">LET’S FIND YOUR FOREVER PIECE</p>
            <h2 id="dialog-title">Start a conversation</h2>
            <p>We’ll help with availability, sizing and a personalised quote.</p>
            <div className="enquiry-item">
              <img src={'/assets/' + selected.image} alt="" />
              <div>
                <strong>{selected.name}</strong>
                <p>
                  {selected.metal} · RJ-{String(selected.id).padStart(3, '0')}
                </p>
              </div>
            </div>
            <label>
              Your enquiry
              <textarea defaultValue={inquiry} id="enquiry-text" rows="4" />
            </label>
            <button
              className="primary full"
              onClick={async () => {
                const v = document.getElementById('enquiry-text').value;
                try {
                  await navigator.clipboard.writeText(v);
                  onNotify('Enquiry copied. Ready to share with the jeweller.');
                } catch {
                  onNotify('Select the enquiry text above to copy it.');
                }
              }}
            >
              Copy enquiry <ArrowRight />
            </button>
            <p className="fine">
              Preview: the shop’s WhatsApp number has not been added. Once connected, this enquiry
              opens directly in WhatsApp.
            </p>
          </>
        )}
        {modal === 'tryon' && (
          <>
            <p className="eyebrow">IMAGINE IT ON YOU</p>
            <h2 id="dialog-title">Your next favourite, on you</h2>
            <p>Choose a photograph to explore the virtual try-on experience.</p>
            {photo ? (
              <div className="photo-preview">
                <img src={photo} alt="Your locally selected try-on photo" />
              </div>
            ) : (
              <div className="upload-area">
                <Camera size={38} weight="thin" />
                <span>A clear, front-facing photo works best</span>
              </div>
            )}
            <label className="upload-button">
              {photo ? 'Choose another photo' : 'Choose a photo'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 10 * 1024 * 1024) {
                      onNotify('Please choose an image smaller than 10 MB.');
                      return;
                    }
                    onPhotoChange(URL.createObjectURL(file));
                  }
                }}
              />
            </label>
            <p className="fine">
              Your photo stays in this browser preview. AI rendering will be available when the
              try-on service is connected; this preview does not generate a jewellery overlay.
            </p>
          </>
        )}
        {modal === 'login' && (
          <>
            <p className="eyebrow">YOUR OWN LITTLE WORLD OF RAJWADA</p>
            <h2 id="dialog-title">A more personal experience</h2>
            <p>Save your favourites and discover pieces chosen around you.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSignIn(new FormData(e.target).get('name'));
              }}
            >
              <label>
                Your name
                <input name="name" placeholder="Enter your name" required maxLength="30" />
              </label>
              <button className="primary full">
                Continue in preview <ArrowRight />
              </button>
            </form>
            <p className="fine">
              Demo profile for this session only. Secure sign-in and personalised offers will be
              connected for the live website.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
