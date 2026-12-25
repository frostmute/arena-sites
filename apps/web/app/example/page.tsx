import Link from 'next/link';
import type { Metadata } from 'next';
import { ThemeToggle } from '../theme-toggle';

export const metadata: Metadata = {
  title: 'Example archive',
  robots: { index: false, follow: false },
};

export default function ExampleArchivePage() {
  return (
    <>
      <div className="preview-bar">
        <Link href="/">← Back to Are.na-Sites</Link>
        <span>EXAMPLE ARCHIVE · ILLUSTRATIVE CONTENT</span>
        <span className="preview-bar-actions">
          <ThemeToggle />
          <Link href="/create">CREATE A DRAFT ↗</Link>
        </span>
      </div>
      <main className="example-shell">
        <header className="example-top">
          <Link href="/" className="example-brand">
            COMMONPLACE <span>✺</span>
          </Link>
          <span>AN ONGOING COLLECTION / 001—∞</span>
        </header>
        <section className="example-hero">
          <div>
            <p className="eyebrow">A PERSONAL INDEX &nbsp; / &nbsp; SAMPLE ARCHIVE</p>
            <h1>
              Collected
              <br />
              <em>things.</em>
            </h1>
          </div>
          <div className="example-intro">
            <span>ABOUT THIS COLLECTION &nbsp; ↙</span>
            <p>
              A sample archive illustrating how visual references, notes, and lists come together on
              a standalone page.
            </p>
            <p>
              Curated in Are.na.
              <br />
              Published on your own terms.
            </p>
          </div>
        </section>
        <div className="archive-rule">
          <span>THE COLLECTION</span>
          <span>06 ENTRIES &nbsp; / &nbsp; ALWAYS IN PROGRESS</span>
        </div>
        <section className="example-grid" aria-label="Example collection">
          <article className="example-item example-wide">
            <div className="artwork artwork-window">
              <div className="art-sun" />
              <div className="art-window" />
              <span>
                THE ART OF
                <br />
                PAYING ATTENTION
              </span>
              <small>STUDY NO. 01 / FORM &amp; LIGHT</small>
            </div>
            <div className="item-caption">
              <div>
                <span>01 / VISUAL STUDY</span>
                <h2>In the soft light</h2>
              </div>
              <span>IMAGE ↗</span>
            </div>
          </article>
          <article className="example-item">
            <div className="artwork artwork-type">
              <span>STUDIES IN</span>
              <strong>
                looking
                <br />
                <em>closer.</em>
              </strong>
              <small>AN EXERCISE IN NOTICING &nbsp; ✺</small>
            </div>
            <div className="item-caption">
              <div>
                <span>02 / NOTE TO SELF</span>
                <h2>A practice of looking</h2>
              </div>
              <span>TEXT ↗</span>
            </div>
          </article>
          <article className="example-item">
            <div className="artwork artwork-sculpture">
              <div className="sculpture-shape" />
              <small>OBJECT STUDY / 003</small>
            </div>
            <div className="item-caption">
              <div>
                <span>03 / FOUND FORM</span>
                <h2>Objects in conversation</h2>
              </div>
              <span>IMAGE ↗</span>
            </div>
          </article>
          <article className="example-item">
            <div className="artwork artwork-quote">
              <span>✺</span>
              <blockquote>
                “The things we collect are a way of telling a story about who we are.”
              </blockquote>
              <small>A NOTE ON KEEPING THINGS</small>
            </div>
            <div className="item-caption">
              <div>
                <span>04 / A THOUGHT</span>
                <h2>On collecting</h2>
              </div>
              <span>TEXT ↗</span>
            </div>
          </article>
          <article className="example-item example-wide">
            <div className="artwork artwork-paper">
              <div className="paper-circle" />
              <div className="paper-copy">
                <span>FIELD NOTES / NO. 005</span>
                <strong>
                  A little more
                  <br />
                  <em>room to think.</em>
                </strong>
                <small>AN ARCHIVE OF ATTENTION · 2026</small>
              </div>
            </div>
            <div className="item-caption">
              <div>
                <span>05 / FIELD NOTES</span>
                <h2>Making space</h2>
              </div>
              <span>IMAGE ↗</span>
            </div>
          </article>
          <article className="example-item">
            <div className="artwork artwork-list">
              <span>AN INCOMPLETE LIST</span>
              <ol>
                <li>Things worth keeping</li>
                <li>Things worth noticing</li>
                <li>Things worth sharing</li>
                <li>Things still in progress</li>
              </ol>
              <small>AND EVERYTHING IN BETWEEN ↗</small>
            </div>
            <div className="item-caption">
              <div>
                <span>06 / AN INDEX</span>
                <h2>For future reference</h2>
              </div>
              <span>TEXT ↗</span>
            </div>
          </article>
        </section>
        <footer className="example-footer">
          <div>
            <span>✺</span>
            <p>
              A place for references
              <br />
              <em>worth keeping.</em>
            </p>
          </div>
          <div>
            <span>COMMONPLACE</span>
            <p>
              An illustrative sample showing the Archive Grid layout before connecting a live Are.na
              channel.
            </p>
            <Link href="/create">Create a draft ↗</Link>
          </div>
        </footer>
      </main>
    </>
  );
}
