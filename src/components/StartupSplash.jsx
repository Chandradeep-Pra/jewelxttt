import { FlowerLotus } from '@phosphor-icons/react/dist/csr/FlowerLotus';
import './StartupSplash.css';

// Eagerly loaded with the entry point so the branded fallback never waits for App's chunk.
export function StartupSplash({
  exiting = false,
  exitDuration = 600,
  onExitComplete,
  failed = false,
}) {
  return (
    <div
      className={`startup-splash${exiting ? ' is-exiting' : ''}${failed ? ' has-error' : ''}`}
      style={{ '--startup-exit-ms': `${exitDuration}ms` }}
      role={failed ? undefined : 'status'}
      aria-live={failed ? undefined : 'polite'}
      aria-atomic={failed ? undefined : true}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'startup-splash-exit')
          onExitComplete?.();
      }}
    >
      <div className="startup-splash-content">
        <div className="startup-splash-identity" aria-hidden="true">
          <div className="startup-splash-lockup">
            <span className="startup-splash-logo-motion">
              <FlowerLotus className="startup-splash-logo" weight="thin" />
            </span>
            <p className="startup-splash-name">
              RAJWADA<span>JEWELLERS</span>
            </p>
          </div>
          <div className="startup-splash-accent">
            <span className="startup-splash-gem">
              <img
                src="/assets/banners/emerald-square.webp"
                width="24"
                height="24"
                alt=""
                draggable="false"
              />
            </span>
          </div>
        </div>
        {failed ? (
          <div className="startup-splash-error" role="alert">
            <p>We couldn’t open the showroom. Please try again.</p>
            <button type="button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        ) : (
          <span className="startup-splash-status">Preparing Rajwada Jewellers.</span>
        )}
      </div>
    </div>
  );
}
