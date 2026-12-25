import { BrandMark } from './BrandMark';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CheckCircle, Info, X } from '@phosphor-icons/react';
import { wheelSlices, slicePath } from '../rewardWheel';
import { ContactDetailsForm } from './ContactDetailsForm';
import { PhoneOtpForm } from './PhoneOtpForm';
import './RewardWheel.css';

function RewardBrand() {
  return (
    <div className="reward-brand">
      <BrandMark />
      <span>
        RANASARIA<small>JEWELLERS</small>
      </span>
    </div>
  );
}

function WheelPointer({ disc, count, spinning }) {
  const needle = useRef(null);
  useEffect(() => {
    if (!spinning || !count) return;
    const wheel = disc.current;
    const arrow = needle.current;
    const pitch = 360 / count;
    // Read the eased rotation so the clicks slow with the wheel, even on dropped frames.
    const position = () => {
      const { a, b } = new DOMMatrixReadOnly(getComputedStyle(wheel).transform);
      return Math.floor((((Math.atan2(b, a) * 180) / Math.PI + 360 + 1.5) % 360) / pitch);
    };
    let previous = position();
    let frame, swing;
    function tick() {
      const sector = position();
      if (sector !== previous) {
        swing?.cancel();
        swing = arrow.animate(
          [
            { transform: 'rotate(0deg)' },
            { transform: 'rotate(-23deg)', offset: 0.21 },
            { transform: 'rotate(6deg)', offset: 0.58 },
            { transform: 'rotate(-2deg)', offset: 0.8 },
            { transform: 'rotate(0deg)' },
          ],
          { duration: 185, easing: 'ease-out' },
        );
        previous = sector;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      swing?.cancel();
    };
  }, [disc, count, spinning]);
  return (
    <div className="reward-wheel-pointer" aria-hidden="true">
      <svg ref={needle} viewBox="0 0 40 58">
        <defs>
          <linearGradient id="wheel-wire">
            <stop stopColor="#8d5819" />
            <stop offset=".28" stopColor="#ffe597" />
            <stop offset=".55" stopColor="#ce8d2a" />
            <stop offset=".8" stopColor="#ffeb9e" />
            <stop offset="1" stopColor="#99520f" />
          </linearGradient>
          <clipPath id="wheel-arrow">
            <path d="M4 9 Q20 -2 36 9 L20 55 Z" />
          </clipPath>
        </defs>
        <path fill="#095238" d="M4 9 Q20 -2 36 9 L20 55 Z" />
        <image
          href="/assets/banners/emerald-square.webp"
          width="40"
          height="58"
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#wheel-arrow)"
        />
        <path
          fill="none"
          stroke="url(#wheel-wire)"
          strokeWidth="2.8"
          strokeLinejoin="round"
          d="M4 9 Q20 -2 36 9 L20 55 Z"
        />
        <circle cx="20" cy="11" r="4.7" stroke="#74410b" fill="url(#wheel-wire)" />
      </svg>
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

export function RewardWheelDialog({ controller, onClose, returnFocus, receipt }) {
  const { campaign, phase, reward, rotation, duration, error } = controller;
  const dialog = useRef(null);
  const scroller = useRef(null);
  const disc = useRef(null);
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
      style={spinStage ? { height: '100dvh' } : undefined}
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
              <p className="reward-subtitle">A Ranasaria reward, with every spin.</p>
              <div className="reward-wheel-space">
                <div className="reward-wheel" aria-label="Ranasaria reward wheel">
                  <div
                    className="reward-wheel-disc"
                    ref={disc}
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
                      {slices.map((slice, index) => (
                        <circle
                          key={index}
                          transform={'rotate(' + (360 * index) / slices.length + ' 200 200)'}
                          cx="200"
                          cy="12"
                          r="4.2"
                          fill="#ffdb7a"
                          stroke="#915921"
                          strokeWidth="1.5"
                        />
                      ))}{' '}
                    </svg>
                  </div>
                  <img
                    className="reward-rim"
                    src="/assets/promotions/wheel-gold-rim-engraved.webp"
                    alt=""
                    draggable="false"
                  />
                  <div className="reward-wheel-hub" aria-hidden="true">
                    <BrandMark />
                    <img src="/assets/promotions/wheel-gold-rim.webp" alt="" />
                  </div>
                  <WheelPointer
                    disc={disc}
                    count={slices.length}
                    spinning={phase === 'spinning' && !reducedMotion}
                  />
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
                      {receipt
                        ? 'Test receipt ' + receipt + ' · Saved in this browser.'
                        : 'Your reward preview is complete. Your details have not been sent to the shop.'}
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
                    <p className="reward-contact-intro">
                      {campaign.terms || 'Enter your details to claim.'}
                    </p>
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
