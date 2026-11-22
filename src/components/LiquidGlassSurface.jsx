import { useId, useLayoutEffect, useRef, useState } from 'react';

// Encode a rounded lens's inward-facing edge normals for a live backdrop displacement filter.
export function createLensMap(width, height, radius = 32) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const rim = 30;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfWidth;
      const py = y + 0.5 - halfHeight;
      const qx = Math.abs(px) - (halfWidth - radius);
      const qy = Math.abs(py) - (halfHeight - radius);
      const outerX = Math.max(qx, 0);
      const outerY = Math.max(qy, 0);
      const length = Math.hypot(outerX, outerY);
      const depth = -(length + Math.min(Math.max(qx, qy), 0) - radius);
      let nx = 0;
      let ny = 0;
      if (length > 0) {
        nx = (outerX / length) * Math.sign(px);
        ny = (outerY / length) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const bend = depth > 0 && depth < rim ? Math.sin((depth / rim) * Math.PI) * -0.48 : 0;
      const index = (y * width + x) * 4;
      image.data[index] = Math.round(128 + nx * bend * 127);
      image.data[index + 1] = Math.round(128 + ny * bend * 127);
      image.data[index + 2] = 128;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function canRefract() {
  const chromium =
    /Chrome|Chromium|Edg\//.test(navigator.userAgent) && !/CriOS|EdgiOS/.test(navigator.userAgent);
  return (
    chromium &&
    CSS.supports('backdrop-filter', 'url("#lens")') &&
    !window.matchMedia(
      '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)',
    ).matches
  );
}

export function LiquidGlassSurface() {
  const id = 'search-lens-' + useId().replace(/[^a-z0-9]/gi, '');
  const surface = useRef(null);
  const [enabled, setEnabled] = useState(canRefract);
  const [map, setMap] = useState(null);
  useLayoutEffect(() => {
    const preference = window.matchMedia(
      '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)',
    );
    const update = () => setEnabled(canRefract());
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useLayoutEffect(() => {
    if (!enabled) return;
    let frame;
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = Math.round(entry.contentRect.width);
        const height = Math.round(entry.contentRect.height);
        if (width < 1 || height < 1) return;
        const radius = parseFloat(getComputedStyle(surface.current).borderTopLeftRadius) || 32;
        setMap({ width, height, url: createLensMap(width, height, radius) });
      });
    });
    observer.observe(surface.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [enabled]);
  const refracting = enabled && map;
  return (
    <>
      <svg className="search-glass-defs" aria-hidden="true" width="0" height="0">
        <defs>
          <filter
            id={id}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={map?.width || 1}
            height={map?.height || 1}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={map?.url}
              x="0"
              y="0"
              width={map?.width || 1}
              height={map?.height || 1}
              preserveAspectRatio="none"
              result="lens-map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lens-map"
              scale="44"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
      <div
        className="search-glass-surface"
        ref={surface}
        data-glass={refracting ? 'refraction' : 'opaque'}
        style={refracting ? { backdropFilter: `url("#${id}")` } : undefined}
        aria-hidden="true"
      />
    </>
  );
}
