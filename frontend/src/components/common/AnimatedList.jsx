import React, { useRef, useState, useEffect, useCallback } from 'react';
import './AnimatedList.css';

export const AnimatedList = ({
  items = [],
  onItemSelect,
  animation = 'pop',
  theme = 'light',
  width = '100%',
  maxHeight = 440,
  radius = 14,
  gap = 8,
  stagger = 0.05,
  fadeSize = 56,
  frame = true,
  showGradients = true,
  displayScrollbar = true,
  selectOnHover = true,
  enableArrowNavigation = true,
  loop = false,
  animateOnce = false,
  initialSelectedIndex = -1,
  className = '',
}) => {
  const listRef = useRef(null);
  const rootRef = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(initialSelectedIndex);
  const [topOpacity, setTopOpacity] = useState(0);
  const [bottomOpacity, setBottomOpacity] = useState(1);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setShown(true);
            if (animateOnce) observer.unobserve(el);
          } else if (!animateOnce) {
            setShown(false);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [animateOnce]);

  const updateGradients = useCallback(() => {
    const scroller = listRef.current;
    if (!scroller) return;
    const { scrollTop, scrollHeight, clientHeight } = scroller;
    setTopOpacity(Math.min(1, scrollTop / 40));
    const remaining = scrollHeight - (scrollTop + clientHeight);
    setBottomOpacity(scrollHeight <= clientHeight ? 0 : Math.min(1, Math.max(0, remaining / 40)));
  }, []);

  useEffect(() => {
    updateGradients();
  }, [items.length, maxHeight, updateGradients]);

  const handleKeyDown = (e) => {
    if (!enableArrowNavigation || items.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => {
        if (prev < 0) return 0;
        if (prev >= items.length - 1) return loop ? 0 : prev;
        return prev + 1;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => {
        if (prev <= 0) return loop ? items.length - 1 : 0;
        return prev - 1;
      });
    } else if (e.key === 'Enter' && selectedIndex >= 0 && selectedIndex < items.length) {
      e.preventDefault();
      onItemSelect?.(items[selectedIndex], selectedIndex);
    }
  };

  useEffect(() => {
    if (selectedIndex < 0 || !listRef.current) return;
    const child = listRef.current.children[selectedIndex];
    if (child && typeof child.scrollIntoView === 'function') {
      child.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  const rootStyle = {
    maxWidth: typeof width === 'number' ? `${width}px` : width,
    borderRadius: `${radius}px`,
  };

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      role="listbox"
      onKeyDown={handleKeyDown}
      className={`animated-list-root theme-${theme} ${frame ? 'has-frame' : ''} ${className}`}
      style={rootStyle}
    >
      {showGradients && (
        <div
          aria-hidden="true"
          className="animated-list-gradient animated-list-gradient-top"
          style={{
            height: `${fadeSize}px`,
            opacity: topOpacity,
            borderTopLeftRadius: `${radius}px`,
            borderTopRightRadius: `${radius}px`,
          }}
        />
      )}

      <div
        ref={listRef}
        onScroll={updateGradients}
        className={`animated-list-scroll ${displayScrollbar ? '' : 'hide-scrollbar'}`}
        style={{
          maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
          gap: `${gap}px`,
        }}
      >
        {items.map((item, index) => {
          const isObject = typeof item === 'object' && item !== null;
          const title = isObject ? item.title : String(item);
          const description = isObject ? item.description : null;
          const meta = isObject ? item.meta : null;
          const isSelected = selectedIndex === index;

          return (
            <button
              key={isObject && item.id !== undefined ? item.id : `${title}-${index}`}
              type="button"
              role="option"
              aria-selected={isSelected}
              onMouseEnter={() => {
                if (selectOnHover) setSelectedIndex(index);
              }}
              onClick={() => {
                setSelectedIndex(index);
                onItemSelect?.(item, index);
              }}
              className={`animated-list-item ${animation === 'slide' ? 'anim-slide' : ''} ${shown ? 'is-shown' : ''} ${isSelected ? 'is-selected' : ''}`}
              style={{
                borderRadius: `${Math.max(6, radius - 4)}px`,
                transitionDelay: `${(index * stagger).toFixed(3)}s`,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div className="animated-list-item-title">{title}</div>
                {description && <div className="animated-list-item-desc">{description}</div>}
              </div>
              {meta && <span className="animated-list-item-meta">{meta}</span>}
            </button>
          );
        })}
      </div>

      {showGradients && (
        <div
          aria-hidden="true"
          className="animated-list-gradient animated-list-gradient-bottom"
          style={{
            height: `${fadeSize}px`,
            opacity: bottomOpacity,
            borderBottomLeftRadius: `${radius}px`,
            borderBottomRightRadius: `${radius}px`,
          }}
        />
      )}
    </div>
  );
};

export default AnimatedList;
