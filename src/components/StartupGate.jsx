import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { StartupSplash } from './StartupSplash';

const INTRO_MS = 1600;
const EXIT_MS = 600;

class StartupPageBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ReadyContent({ onReady, children }) {
  // This effect only commits once the lazy page inside this Suspense boundary is ready.
  useEffect(onReady, [onReady]);
  return children;
}

export function StartupGate({ children }) {
  const [ready, setReady] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [phase, setPhase] = useState('intro');
  const [failed, setFailed] = useState(false);
  const active = phase !== 'complete' || failed;
  const markReady = useCallback(() => setReady(true), []);
  const markFailed = useCallback(() => setFailed(true), []);
  const finish = useCallback(() => {
    if (failed) return;
    setPhase((previous) => (previous === 'exiting' ? 'complete' : previous));
  }, [failed]);

  useLayoutEffect(() => {
    const timer = setTimeout(() => setIntroComplete(true), INTRO_MS);
    return () => clearTimeout(timer);
  }, []);

  useLayoutEffect(() => {
    if (ready && introComplete && !failed) {
      setPhase((previous) => (previous === 'intro' ? 'exiting' : previous));
    }
  }, [ready, introComplete, failed]);

  useEffect(() => {
    if (phase !== 'exiting' || failed) return;
    // Animation-end is primary; this also releases the page if a hidden tab throttles painting.
    const timer = setTimeout(finish, EXIT_MS + 100);
    return () => clearTimeout(timer);
  }, [phase, finish, failed]);

  useLayoutEffect(() => {
    if (!active) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [active]);

  return (
    <>
      <div className="startup-page" inert={active} aria-hidden={active ? true : undefined}>
        <StartupPageBoundary onError={markFailed}>
          <Suspense fallback={null}>
            <ReadyContent onReady={markReady}>{children(active)}</ReadyContent>
          </Suspense>
        </StartupPageBoundary>
      </div>
      {active && (
        <StartupSplash
          exiting={phase === 'exiting' && !failed}
          exitDuration={EXIT_MS}
          onExitComplete={finish}
          failed={failed}
        />
      )}
    </>
  );
}
