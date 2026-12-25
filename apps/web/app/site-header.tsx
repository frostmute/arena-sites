import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark" aria-label="Arena Sites home"><span className="wordmark-symbol" aria-hidden="true">✺</span> arena<span className="wordmark-light">sites</span><span className="wordmark-period">.</span></Link>
      <nav className="site-nav" aria-label="Main navigation">
        <Link href="/#how-it-works">How it works</Link>
        <Link href="/guide">Guide</Link>
        <Link href="/example">View example <span aria-hidden="true">↗</span></Link>
        <Link href="/create" className="nav-cta">Create draft <span aria-hidden="true">↗</span></Link>
      </nav>
    </header>
  );
}
