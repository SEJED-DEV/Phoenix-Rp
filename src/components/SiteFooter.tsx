import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-top">
          <div>
            <p className="footer-name">Tunisian Phoenix RP</p>
            <p className="footer-tag">Born from fire, built by the community.</p>
          </div>

          <nav className="footer-links" aria-label="Footer">
            <a href="https://discord.gg/XWTehUwsNb" target="_blank" rel="noopener noreferrer">
              Discord
            </a>
            <a href="https://cfx.re/join/bddk9b4" target="_blank" rel="noopener noreferrer">
              Connect
            </a>
            <Link href="/docs">Docs</Link>
            <Link href="/changelog">Changelog</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </div>

        <p className="footer-copy">
          © 2026 Tunisian Phoenix RP. Not affiliated with Rockstar Games or Take-Two.
          {" "}Built by{" "}
          <a href="https://sejed.dev" target="_blank" rel="noopener noreferrer">
            sejed.dev
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
