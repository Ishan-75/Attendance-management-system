import React, { useEffect, useRef, useState } from 'react';
import './AnimatedContent.css';

const EASE_MAP = {
  'power3.out': 'cubic-bezier(0.215, 0.61, 0.355, 1)',
  'power2.out': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
  'power4.out': 'cubic-bezier(0.165, 0.84, 0.44, 1)',
  'back.out': 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  'expo.out': 'cubic-bezier(0.19, 1, 0.22, 1)',
  linear: 'linear',
};

export const AnimatedContent = ({
  children,
  distance = 100,
  direction = 'vertical',
  reverse = false,
  duration = 0.8,
  ease = 'power3.out',
  initialOpacity = 0,
  scale = 1,
  blur = 0,
  stagger = 0.08,
  delay = 0,
  threshold = 0.1,
  animateOnce = true,
  className = '',
  style,
}) => {
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            if (animateOnce) observer.unobserve(el);
          } else if (!animateOnce) {
            setVisible(false);
          }
        });
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, animateOnce]);

  const offset = reverse ? -distance : distance;
  const hiddenTransform =
    direction === 'horizontal'
      ? `translate3d(${offset}px, 0, 0) scale(${scale})`
      : `translate3d(0, ${offset}px, 0) scale(${scale})`;

  const timing = EASE_MAP[ease] || ease;
  const childArray = React.Children.toArray(children);

  return (
    <div ref={containerRef} className={className} style={style}>
      {childArray.map((child, idx) => (
        <div
          key={child?.key ?? idx}
          className={`animated-content-child ${visible ? 'is-visible' : ''}`}
          style={{
            opacity: visible ? 1 : initialOpacity,
            transform: visible ? 'translate3d(0, 0, 0) scale(1)' : hiddenTransform,
            filter: visible ? 'blur(0px)' : blur > 0 ? `blur(${blur}px)` : 'none',
            transitionDuration: `${duration}s`,
            transitionTimingFunction: timing,
            transitionDelay: `${(delay + idx * stagger).toFixed(3)}s`,
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
};

export default AnimatedContent;
