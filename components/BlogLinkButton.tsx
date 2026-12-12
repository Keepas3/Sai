'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import diary from './BlogLinkButton.module.css';

interface BlogLinkButtonProps {
  href?: string;
  children: ReactNode;
  // 'glass' (default): the centered blue rows from globals.css, used on
  // project pages. 'diary': a left-aligned pink bookmark slip for the Diary
  // blog post layout.
  variant?: 'glass' | 'diary';
}

// Plain text of the link label, when it is only text.
function labelText(children: ReactNode): string | null {
  if (typeof children === 'string') return children;
  if (Array.isArray(children) && children.every((c) => typeof c === 'string')) return children.join('');
  return null;
}

// Splits a URL into a readable site name and the dimmer rest of the address.
function splitUrl(href: string): { site: string; rest: string } | null {
  try {
    const url = new URL(href, 'https://example.invalid');
    if (url.hostname === 'example.invalid') return { site: url.pathname, rest: url.search + url.hash };
    const rest = (url.pathname === '/' ? '' : url.pathname) + url.search + url.hash;
    return { site: url.hostname.replace(/^www\./, ''), rest };
  } catch {
    return null;
  }
}

// The blog's "glassy" link rows (see .glass-link-btn in globals.css) used to
// render as a single <a> wrapping both the link text AND the ⋮ icon, so
// tapping the icon just followed the link like the rest of the row instead
// of opening a share/copy menu. Split into: an inner <a> for the text (still
// navigates on click) and a separate <button> for the icon that opens a
// small popup instead.
export default function BlogLinkButton({ href, children, variant = 'glass' }: BlogLinkButtonProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  if (!href) {
    if (variant === 'diary') return <span className={diary.slip}><span className={diary.label}>{children}</span></span>;
    return (
      <span className="glass-link-btn">
        <span className="glass-link-text">{children}</span>
      </span>
    );
  }

  const rel = !href.startsWith('/') ? 'noreferrer noopener' : undefined;
  const target = !href.startsWith('/') ? '_blank' : undefined;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable (e.g. insecure context) — menu just stays open.
    }
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ url: href });
      } catch {
        // User dismissed the native share sheet — not an error.
      }
      setMenuOpen(false);
    } else {
      await copyLink();
    }
  };

  const menu = menuOpen && (
    <div className={variant === 'diary' ? diary.menu : 'glass-link-menu'} role="menu">
      <button type="button" role="menuitem" className={variant === 'diary' ? diary.menuItem : 'glass-link-menu-item'} onClick={shareLink}>
        Share
      </button>
      <button type="button" role="menuitem" className={variant === 'diary' ? diary.menuItem : 'glass-link-menu-item'} onClick={copyLink}>
        {copied ? 'Copied!' : 'Copy Link'}
      </button>
    </div>
  );

  if (variant === 'diary') {
    // When the label is just the raw URL, show the site name in front and
    // the rest of the address dimmed; a custom label gets the site beneath.
    const text = labelText(children);
    const parts = splitUrl(href);
    const isRawUrl = !!text && !!parts && text.replace(/\/$/, '') === href.replace(/\/$/, '');
    return (
      <div className={diary.slip} ref={containerRef}>
        <a href={href} rel={rel} target={target} className={diary.link}>
          <span className={diary.arrow} aria-hidden>↗</span>
          {isRawUrl && parts ? (
            <span className={diary.label}>
              <span className={diary.site}>{parts.site}</span>
              <span className={diary.rest}>{parts.rest}</span>
            </span>
          ) : (
            <span className={diary.labelStack}>
              <span className={diary.site}>{children}</span>
              {parts && <span className={diary.rest}>{parts.site}</span>}
            </span>
          )}
        </a>
        <button
          type="button"
          className={diary.more}
          aria-label="Link options"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          ⋮
        </button>
        {menu}
      </div>
    );
  }

  return (
    <div className="glass-link-btn" ref={containerRef}>
      <a href={href} rel={rel} target={target} className="glass-link-text-wrap">
        <span className="glass-link-text">{children}</span>
      </a>

      <button
        type="button"
        className="glass-link-icon"
        aria-label="Link options"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        ⋮
      </button>

      {menu}
    </div>
  );
}
