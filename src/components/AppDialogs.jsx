import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Camera, X } from '@phosphor-icons/react';
import { SampleCalculator } from './SampleCalculator';
import { MetalRateDetails } from './MetalRates';

export function AppDialogs({
  metalRates,
  modal,
  onClose,
  onModalChange,
  selected,
  weight,
  onWeightChange,
  metal,
  onMetalChange,
  purity,
  onPurityChange,
  photo,
  onPhotoChange,
  onNotify,
  onSignIn,
}) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const isOpen = Boolean(modal);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const old = document.activeElement;
    const app = document.getElementById('root');
    const previousInert = app?.inert;
    const overflow = document.documentElement.style.overflow;
    if (app) app.inert = true;
    const fn = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Tab') {
        const el = dialogRef.current;
        const f = [
          ...el.querySelectorAll('button,input,select,textarea,a[href],[tabindex]'),
        ].filter((x) => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length);
        const outside = !f.includes(document.activeElement);
        if (e.shiftKey && (document.activeElement === f[0] || outside)) {
          e.preventDefault();
          f.at(-1)?.focus();
        } else if (!e.shiftKey && (document.activeElement === f.at(-1) || outside)) {
          e.preventDefault();
          f[0]?.focus();
        }
      }
    };
    document.addEventListener('keydown', fn);
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = overflow;
      if (app) app.inert = previousInert;
      document.removeEventListener('keydown', fn);
      if (old?.isConnected) old.focus({ preventScroll: true });
    };
  }, [isOpen, onClose]);
  useLayoutEffect(() => {
    if (modal) closeRef.current?.focus();
  }, [modal]);

  if (!modal) return null;
  const inquiry = `Hello, I would like to enquire about ${selected.name} (${selected.metal}, design RJ-${String(selected.id).padStart(3, '0')}). Please share availability, current price and details.`;

  return createPortal(
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <button
          type="button"
          className="close icon"
          ref={closeRef}
          aria-label="Close dialog"
          onClick={() => onClose()}
        >
          <X />
        </button>
        {modal === 'rates' && (
          <>
            <MetalRateDetails rates={metalRates} />
            <button className="primary full" onClick={() => onModalChange('calculator')}>
              Explore the price calculator <ArrowRight />
            </button>
          </>
        )}
        {modal === 'calculator' && (
          <SampleCalculator
            rates={metalRates}
            weight={weight}
            metal={metal}
            purity={purity}
            onWeightChange={onWeightChange}
            onMetalChange={onMetalChange}
            onPurityChange={onPurityChange}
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
            <p className="eyebrow">YOUR OWN LITTLE WORLD OF RANASARIA</p>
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
    </div>,
    document.body,
  );
}
