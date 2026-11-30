import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CheckCircle, FlowerLotus, Info, X } from '@phosphor-icons/react';
import { wheelSlices, slicePath } from '../rewardWheel';
import { ContactDetailsForm } from './ContactDetailsForm';
import { PhoneOtpForm } from './PhoneOtpForm';
import './RewardWheel.css';

function RewardBrand() {
  return (
    <div className="reward-brand">
      <FlowerLotus weight="thin" aria-hidden="true" />
      <span>
        RAJWADA<small>JEWELLERS</small>
      </span>
    </div>
  );
}

function RewardMedallion({ reward }) {
  const rupees = reward.title.match(/^(₹[\d,]+)\s+(.+)$/);
  return (
    <div className="reward-medallion">
      <img className="reward-rim" src="/assets/promotions/wheel-gold-rim.webp" alt="" />
      <img className="reward-medallion-gem" src="/assets/banners/emerald-indicator.webp" alt="" />
      <div className="reward-medallion-copy">
        {rupees ? (
          <>
            <strong>{rupees[1]}</strong>
            <span>{rupees[2]}</span>
          </>
        ) : (
          <span>{reward.title}</span>
        )}
      </div>
    </div>
  );
}

export function RewardWheelDialog({ controller, onClose, returnFocus }) {
  const { campaign, phase, reward, rotation, duration, error } = controller;
  const dialog = useRef(null);
  const scroller = useRef(null);
  const layer = useRef(null);
  const close = useRef(null);
  const title = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const slices = wheelSlices(campaign);
  const spinStage = ['ready', 'requesting', 'spinning'].includes(phase);
  const otpStage = ['otp', 'otp-resending', 'verifying', 'claiming'].includes(phase);
  const complete = phase === 'complete';
  const pending = [
    'requesting',
    'contact-submitting',
    'otp-resending',
    'verifying',
    'claiming',
  ].includes(phase);

  useLayoutEffect(() => {
    // A new step starts at its own header, even after scrolling a large desktop wheel.
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [spinStage, otpStage, complete]);

  useLayoutEffect(() => {
    const opener = returnFocus ?? document.activeElement;
    const root = document.getElementById('root');
    const previousInert = root.inert;
    const overflow = document.documentElement.style.overflow;
    root.inert = true;
    document.documentElement.style.overflow = 'hidden';
    close.current?.focus({ preventScroll: true });
    const keys = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = [...dialog.current.querySelectorAll('button,input,a[href]')].filter(
        (element) => !element.disabled && element.getClientRects().length,
      );
      const first = controls[0],
        last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const viewport = () => {
      layer.current?.style.setProperty(
        '--reward-height',
        `${window.visualViewport?.height ?? innerHeight}px`,
      );
    };
    viewport();
    document.addEventListener('keydown', keys);
    window.visualViewport?.addEventListener('resize', viewport);
    return () => {
      document.removeEventListener('keydown', keys);
      window.visualViewport?.removeEventListener('resize', viewport);
      root.inert = previousInert;
      document.documentElement.style.overflow = overflow;
      // React unhides the launcher in the same commit that removes this portal. Restore
      // after that commit; never steal focus from a different dialog opened meanwhile.
      queueMicrotask(() => {
        if (opener?.isConnected && !root.inert && opener.getClientRects().length)
          opener.focus({ preventScroll: true });
      });
    };
  }, [onClose, returnFocus]);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReducedMotion(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (reducedMotion && phase === 'spinning') controller.finishSpin();
    if (phase === 'contact' || phase === 'complete') title.current?.focus({ preventScroll: true });
  }, [phase, reducedMotion, controller.finishSpin]);

  return createPortal(
    <div
      className="reward-layer"
      ref={layer}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        id="reward-dialog"
        ref={dialog}
        className={`reward-dialog ${spinStage ? 'is-spin' : 'is-claim'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-title"
      >
        <button ref={close} className="reward-close" onClick={onClose} aria-label="Close rewards">
          <X aria-hidden="true" size={22} />
        </button>
        <div className="reward-dialog-scroll" ref={scroller}>
          {spinStage ? (
            <div className="reward-spin-content">
              <RewardBrand />
              <h2 id="reward-title" ref={title} tabIndex={-1}>
                Your moment to shine
              </h2>
              <p className="reward-subtitle">A Rajwada reward, with every spin.</p>
              <div className="reward-wheel-space">
                <div className="reward-wheel" aria-label="Rajwada reward wheel">
                  <div
                    className="reward-wheel-disc"
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      transitionDuration: `${duration}ms`,
                    }}
                    onTransitionEnd={(event) => {
                      if (
                        event.target === event.currentTarget &&
                        event.propertyName === 'transform' &&
                        phase === 'spinning'
                      )
                        controller.finishSpin();
                    }}
                  >
                    <svg viewBox="0 0 400 400" aria-hidden="true" focusable="false">
                      {slices.map((slice, index) => {
                        const angle = ((index + 0.5) * 2 * Math.PI) / slices.length - Math.PI / 2;
                        const x = 200 + Math.cos(angle) * 119,
                          y = 200 + Math.sin(angle) * 119;
                        return (
                          <g
                            key={`${slice.id}-${index}`}
                            className={`reward-sector tone-${slice.tone || 'ivory'}`}
                          >
                            <path d={slicePath(index, slices.length)} />
                            <text
                              x={x}
                              y={y - (slice.label.length - 1) * 11}
                              textAnchor="middle"
                              dominantBaseline="central"
                            >
                              {slice.label.map((line, i) => (
                                <tspan key={i} x={x} dy={i ? 23 : 0}>
                                  {line}
                                </tspan>
                              ))}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                  <img
                    className="reward-rim"
                    src="/assets/promotions/wheel-gold-rim-engraved.webp"
                    alt=""
                    draggable="false"
                  />
                  <div className="reward-wheel-hub" aria-hidden="true">
                    <span>R</span>
                    <img src="/assets/promotions/wheel-gold-rim.webp" alt="" />
                  </div>
                  <div className="reward-wheel-pointer" aria-hidden="true">
                    <img src="/assets/banners/emerald-square.webp" alt="" />
                  </div>
                </div>
              </div>
              <ul className="sr-only" aria-label="Available sample rewards">
                {campaign.rewards
                  .filter((item) => slices.some((slice) => slice.id === item.id))
                  .map((item) => (
                    <li key={item.id}>{item.title}</li>
                  ))}
              </ul>
              {error && (
                <p className="contact-error" role="alert">
                  {error}
                </p>
              )}
              <button
                className="reward-primary"
                disabled={pending || phase === 'spinning'}
                onClick={() => controller.spin(reducedMotion)}
              >
                {phase === 'spinning'
                  ? 'A little anticipation…'
                  : phase === 'requesting'
                    ? 'Preparing your spin…'
                    : 'Spin the wheel'}
                <ArrowRight aria-hidden="true" />
              </button>
              <p className="sr-only" role="status">
                {phase === 'spinning'
                  ? 'The wheel is spinning. Your reward will appear shortly.'
                  : ''}
              </p>
              <button className="reward-later" onClick={onClose}>
                Maybe later
              </button>
              <p className="reward-sample">
                Illustrative rewards <Info aria-hidden="true" />
              </p>
            </div>
          ) : (
            <div className="reward-claim-content">
              <img
                className="reward-claim-silk"
                src="/assets/promotions/emerald-silk-header.webp"
                alt=""
              />
              <RewardBrand />
              <RewardMedallion reward={reward} />
              <div className="reward-claim-body">
                <h2 id="reward-title" ref={title} tabIndex={-1}>
                  {complete
                    ? 'Preview complete'
                    : otpStage
                      ? 'Verify your number'
                      : 'A little gift for you'}
                </h2>
                <p className="reward-sample reward-sample-rule">Sample reward</p>
                {complete ? (
                  <div className="reward-complete">
                    <CheckCircle size={36} weight="light" aria-hidden="true" />
                    <p>
                      Your reward preview is complete. Your details have not been sent to the shop.
                    </p>
                    <button className="reward-primary" onClick={onClose}>
                      Back to browsing
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </div>
                ) : otpStage ? (
                  <PhoneOtpForm
                    key={controller.challenge.id}
                    phone={controller.contact.phone}
                    codeLength={6}
                    previewCode={controller.challenge.previewCode}
                    resendAt={controller.challenge.resendAt}
                    pending={pending}
                    error={error}
                    onVerify={controller.verifyAndClaim}
                    onResend={controller.resend}
                    onChangeNumber={controller.changeNumber}
                  />
                ) : (
                  <>
                    <p className="reward-contact-intro">Enter your details to claim.</p>
                    <ContactDetailsForm
                      initialValues={controller.contact}
                      onSubmit={controller.submitContact}
                      pending={pending}
                      error={error}
                      submitLabel="Continue to verify"
                    />
                    <p className="reward-contact-note">
                      {campaign.preview
                        ? 'Preview only. Your details are not sent to the shop.'
                        : 'We’ll use these details to contact you about this reward.'}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}
