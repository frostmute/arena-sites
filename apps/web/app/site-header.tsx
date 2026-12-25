import Link from 'next/link';
import { ThemeToggle } from './theme-toggle';

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark" aria-label="Are.na-Sites home">
        <span className="wordmark-symbol" aria-hidden="true">
          ✺
        </span>
        are.na<span className="wordmark-light">-sites</span>
        <span className="wordmark-period">.</span>
      </Link>
      <nav className="site-nav" aria-label="Main navigation">
        <Link href="/#how-it-works" className="nav-desktop-only">
          How it works
        </Link>
        <Link href="/guide">Guide</Link>
        <Link href="/example" className="nav-hide-xs">
          Example <span aria-hidden="true">↗</span>
        </Link>
        <ThemeToggle />
        <Link href="/create" className="nav-cta">
          Create
          <span className="nav-cta-long">&nbsp;draft</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </nav>
    </header>
  );
}
