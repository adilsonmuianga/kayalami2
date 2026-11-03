'use client';

import { useRef, useState, useEffect, useCallback, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface CardSliderProps {
  children: ReactNode;
  className?: string;
  /** Label for the "view more" link area between arrows */
  viewMoreHref?: string;
  viewMoreLabel?: string;
}

export function CardSlider({ children, className = '', viewMoreHref, viewMoreLabel }: CardSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 2);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateButtons();
    el.addEventListener('scroll', updateButtons, { passive: true });
    const ro = new ResizeObserver(updateButtons);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', updateButtons); ro.disconnect(); };
  }, [updateButtons]);

  const scroll = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    // Scroll by the width of one card + gap
    const firstCard = el.querySelector<HTMLElement>(':scope > *');
    if (!firstCard) return;
    const gap = parseInt(getComputedStyle(el).columnGap || '0', 10);
    const step = firstCard.offsetWidth + gap;
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <div className={`card-slider ${className}`}>
      <div className="card-slider-track" ref={trackRef}>
        {children}
      </div>
      <div className="slider-nav">
        <button
          type="button"
          className="slider-arrow slider-prev"
          aria-label="Anterior"
          onClick={() => scroll(-1)}
          disabled={!canPrev}
        >
          <ArrowLeft size={20} />
        </button>
        {viewMoreHref ? (
          <a href={viewMoreHref} className="slider-view-more">
            {viewMoreLabel || 'Ver todos'}
          </a>
        ) : (
          <span className="slider-dots" aria-hidden="true" />
        )}
        <button
          type="button"
          className="slider-arrow slider-next"
          aria-label="Próximo"
          onClick={() => scroll(1)}
          disabled={!canNext}
        >
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
