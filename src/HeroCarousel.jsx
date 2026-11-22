import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { EmeraldIndicator } from './EmeraldIndicator';

const slides = [
  {
    id: 'heritage',
    name: 'Heritage',
    image: 'heritage.webp',
    alt: 'Traditional gold bangles and a polki ring worn with a peach silk sari',
    heading: ['Precious,', 'in every moment.'],
    description: 'Timeless Marwari craftsmanship, for today’s moments and tomorrow’s heirlooms.',
    action: 'Explore designs',
    category: 'All Jewellery',
  },
  {
    id: 'bridal',
    name: 'Bridal polki',
    image: 'bridal-polki.webp',
    alt: 'A gold polki necklace with emerald drops and pearls on a peach silk display',
    heading: ['Heirlooms,', 'for your forever.'],
    description: 'Polki, pearls and emerald accents for your wedding story.',
    action: 'Explore bridal',
    category: 'Bridal',
  },
  {
    id: 'gold',
    name: 'Gold heirlooms',
    image: 'gold-heirlooms.webp',
    alt: 'Intricate gold bangles with ruby and emerald accents on warm sandstone and silk',
    heading: ['Gold,', 'with a story.'],
    description: 'Intricate Marwari craftsmanship, made to be passed down.',
    action: 'Explore gold',
    category: 'Gold',
  },
  {
    id: 'silver',
    name: 'Everyday silver',
    image: 'everyday-silver.webp',
    alt: 'A pair of engraved silver jhumkas on pale stone with soft peach silk',
    heading: ['A little silver.', 'Everyday joy.'],
    description: 'Engraved jhumkas with an Indian soul, for the everyday.',
    action: 'Explore silver',
    category: 'Silver',
  },
];

export function HeroCarousel({ onBrowse, suspended = false }) {
  const [{ active, previous }, setSlide] = useState({ active: 0, previous: null });
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [hovered, setHovered] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState === 'visible');
  const [inView, setInView] = useState(true);
  const root = useRef(null);
  const rotationIntent = useRef(null);
  const rotating = playing && !hovered && pageVisible && inView && !suspended;

  const advance = useCallback((offset) => {
    setSlide((current) => ({
      previous: current.active,
      active: (current.active + offset + slides.length) % slides.length,
    }));
  }, []);

  function selectSlide(index) {
    setSlide((current) =>
      current.active === index ? current : { previous: current.active, active: index },
    );
  }

  useEffect(() => {
    if (!rotating) return;
    const timer = setTimeout(() => advance(1), 5000);
    return () => clearTimeout(timer);
  }, [active, advance, rotating]);

  useEffect(() => {
    const visibility = () => setPageVisible(document.visibilityState === 'visible');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motionChange = (event) => {
      if (event.matches) setPlaying(false);
    };
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.15,
    });
    observer.observe(root.current);
    document.addEventListener('visibilitychange', visibility);
    motion.addEventListener('change', motionChange);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      motion.removeEventListener('change', motionChange);
    };
  }, []);

  return (
    <section
      className="hero-carousel"
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured jewellery collections"
      onFocusCapture={(event) => {
        if (event.target.matches(':focus-visible')) setPlaying(false);
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setHovered(false);
      }}
      data-active-slide={slides[active].id}
      data-rotating={rotating}
    >
      <div className="hero-carousel-controls">
        <button
          className="hero-rotation-control"
          aria-label={playing ? 'Pause automatic banners' : 'Play automatic banners'}
          onPointerDown={() => {
            rotationIntent.current = !playing;
          }}
          onPointerCancel={() => {
            rotationIntent.current = null;
          }}
          onClick={() => {
            setPlaying(rotationIntent.current ?? !playing);
            rotationIntent.current = null;
          }}
        >
          {playing ? 'Pause automatic banners' : 'Play automatic banners'}
        </button>
        <div className="hero-gem-selectors" role="group" aria-label="Choose a banner">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              className="hero-gem-selector"
              aria-label={`Show ${slide.name} banner`}
              aria-current={index === active ? 'true' : undefined}
              aria-disabled={index === active}
              aria-controls={`hero-${slide.id}`}
              onClick={() => selectSlide(index)}
            >
              <EmeraldIndicator />
            </button>
          ))}
        </div>
      </div>
      <div
        className="hero hero-carousel-viewport"
        aria-live={rotating ? 'off' : 'polite'}
        aria-atomic="false"
      >
        {slides.map((slide, index) => (
          <div
            className={`hero-slide${active === index ? ' is-active' : ''}${previous === index ? ' is-previous' : ''}`}
            key={slide.id}
            id={`hero-${slide.id}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${slide.name}, ${index + 1} of ${slides.length}`}
            aria-hidden={index !== active}
            inert={index !== active}
          >
            <img
              className="hero-image"
              src={`/assets/banners/${slide.image}`}
              alt={slide.alt}
              fetchPriority={index === 0 ? 'high' : 'low'}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
            />
            <div className="hero-copy">
              <h1>
                {slide.heading.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h1>
              <p className="hero-description">{slide.description}</p>
              <button className="primary" onClick={() => onBrowse(slide.category)}>
                {slide.action} <ArrowRight />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
