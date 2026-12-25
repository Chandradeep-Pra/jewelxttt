import { useCallback, useEffect, useRef, useState } from 'react';
import './ShowcaseFilm.css';

const file = '3D_CGI_Jewellery_Animation.webm';
const original = 'https://upload.wikimedia.org/wikipedia/commons/3/3e/' + file;
const poster =
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/' + file + '/960px-' + file + '.jpg';

export function FilmAttribution() {
  return (
    <span>
      <a href={'https://commons.wikimedia.org/wiki/File:' + file} target="_blank" rel="noreferrer">
        3D CGI Jewellery Animation
      </a>
      {' by John Harwood · '}
      <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
        CC BY 3.0
      </a>
    </span>
  );
}

export function ShowcaseFilm({ suspended = false, videoRef, film }) {
  const [url, setUrl] = useState(film?.url || original);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const localRef = useRef(null);
  const video = videoRef ?? localRef;
  const visible = useRef(false);
  const manuallyPaused = useRef(false);

  // Resolve a smaller streaming rendition when available. Never switch during playback.
  useEffect(() => {
    if (started || film?.url) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      origin: '*',
      action: 'query',
      format: 'json',
      formatversion: '2',
      prop: 'videoinfo',
      viprop: 'url|derivatives',
      titles: 'File:' + file,
    });
    fetch('https://commons.wikimedia.org/w/api.php?' + params, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        const info = data.query?.pages?.[0]?.videoinfo?.[0];
        const source =
          info?.derivatives?.find((item) => item.height === 720 && item.type?.includes('webm'))
            ?.src || info?.url;
        if (!controller.signal.aborted && source?.startsWith('https://upload.wikimedia.org/'))
          setUrl(source);
      })
      .catch(() => {}); // The original Commons URL remains usable if the API is offline.
    return () => controller.abort();
  }, [started, film?.url]);

  const play = useCallback(() => {
    setStarted(true);
    const player = video.current;
    if (player.error) player.load();
    function failed(reason) {
      if (reason.name === 'AbortError' || video.current !== player) return;
      if (
        reason.name !== 'NotAllowedError' &&
        (!film?.url || film.fallback) &&
        player.src !== (film?.fallback || original)
      ) {
        setUrl(film?.fallback || original);
        player.src = film?.fallback || original;
        player.play().catch(failed);
      } else setPlaying(false);
    }
    player.play().catch(failed);
  }, [video, film]);

  useEffect(() => {
    const player = video.current;
    if (suspended) {
      player.pause();
      return;
    }
    if (!window.IntersectionObserver) return;
    let inView = false;
    function sync() {
      const shouldPlay = inView && !document.hidden;
      if (visible.current === shouldPlay) return;
      visible.current = shouldPlay;
      if (!shouldPlay) player.pause();
      else if (!manuallyPaused.current) play();
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Separate start and stop thresholds avoid toggling on tiny scrolls.
        inView = entry.isIntersecting && entry.intersectionRatio >= (inView ? 0.02 : 0.15);
        sync();
      },
      { threshold: [0, 0.02, 0.15] },
    );
    observer.observe(player);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      visible.current = false;
      player.pause();
    };
  }, [suspended, video, play]);

  function togglePlayback() {
    const player = video.current;
    if (suspended) return;
    manuallyPaused.current = !player.paused;
    if (manuallyPaused.current) player.pause();
    else play();
  }

  return (
    <div className="showcase-screen">
      <video
        ref={video}
        muted
        loop
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        preload="none"
        poster={film?.poster || (film?.url ? undefined : poster)}
        src={url}
        aria-label="Jewellery close-ups"
      />
      <button
        type="button"
        aria-label={playing ? 'Pause jewellery video' : 'Play jewellery video'}
        onClick={togglePlayback}
      />
    </div>
  );
}
