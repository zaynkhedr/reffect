'use client';

import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { focusRing } from '@diamotion/design/styles';

/** Where a section has to reach, from the top of the window, to count as the one being read. */
const READING_LINE = 128;
/** Input that means the reader has taken the scroll back. */
const TAKEOVER = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/** A document's contents: marks the section being read and glides to the one chosen. */
export function Contents({ titles }: { titles: string[] }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [dot, setDot] = useState<number>();
  const list = useRef<HTMLOListElement>(null);
  const glide = useRef<{ stop: () => void }>(null);
  // Set by a click, so that the marker goes straight to the choice and stays there, even when the
  // page is too short for that section to reach the top.
  const chosen = useRef(false);

  useEffect(() => {
    const sections = titles.map((_, i) => document.getElementById(`section-${i + 1}`)!);
    const follow = () => {
      if (chosen.current) return;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const passed = sections.filter((s) => s.getBoundingClientRect().top <= READING_LINE).length;
      setActive(atEnd && window.scrollY > 0 ? sections.length - 1 : Math.max(0, passed - 1));
    };
    const release = () => {
      glide.current?.stop();
      chosen.current = false;
    };
    // An address that already names a section starts on it.
    const named = sections.findIndex((s) => `#${s.id}` === window.location.hash);
    if (named >= 0) {
      chosen.current = true;
      setActive(named);
    } else follow();
    window.addEventListener('scroll', follow, { passive: true });
    for (const type of TAKEOVER) window.addEventListener(type, release, { passive: true });
    return () => {
      window.removeEventListener('scroll', follow);
      for (const type of TAKEOVER) window.removeEventListener(type, release);
      glide.current?.stop();
    };
  }, [titles]);

  // The dot sits beside the first line of the active item, also after lines rewrap.
  useLayoutEffect(() => {
    const el = list.current!;
    const place = () => setDot((el.children[active] as HTMLElement).offsetTop);
    place();
    const resize = new ResizeObserver(place);
    resize.observe(el);
    return () => resize.disconnect();
  }, [active]);

  const go = (event: MouseEvent, index: number) => {
    // New tab, new window and the like stay the browser's business.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = `section-${index + 1}`;
    const section = document.getElementById(id)!;
    glide.current?.stop();
    chosen.current = true;
    setActive(index);
    if (window.location.hash !== `#${id}`) window.history.pushState(null, '', `#${id}`);
    // Keyboard and screen reader users continue from the section, as with a plain link.
    section.focus({ preventScroll: true });

    const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    const end = document.documentElement.scrollHeight - window.innerHeight;
    const to = Math.min(end, section.getBoundingClientRect().top + window.scrollY - margin);
    if (reduce) window.scrollTo(0, to);
    else {
      glide.current = animate(window.scrollY, to, {
        duration: 1.1,
        ease: [0.65, 0, 0.35, 1],
        onUpdate: (y) => window.scrollTo(0, y),
      });
    }
  };

  return (
    <div className="relative">
      {dot !== undefined && (
        <span
          aria-hidden
          className="absolute start-0 top-0 mt-1.5 size-2 rounded-full bg-[var(--color-focus)] transition-[translate] duration-500 ease-standard motion-reduce:transition-none"
          style={{ translate: `0 ${dot}px` }}
        />
      )}
      <ol ref={list} className="flex flex-col gap-2 text-sm">
        {titles.map((title, i) => (
          <li key={title}>
            <a
              href={`#section-${i + 1}`}
              onClick={(event) => go(event, i)}
              aria-current={i === active ? 'location' : undefined}
              className={`flex gap-2 rounded-sm ps-4 ${i === active ? 'text-fg font-semibold' : 'text-fg-muted hover:text-fg'} ${focusRing}`}
            >
              <bdi dir="ltr" className="tabular-nums">{i + 1}.</bdi>
              <span>{title}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
