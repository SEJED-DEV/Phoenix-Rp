import Link from "next/link";
import Image from "next/image";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { MobileNav } from "./MobileNav";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container">
        <div className="header-pill">
          <Link className="brand" href="/" aria-label="Tunisian Phoenix RP home">
            <span className="brand-mark" aria-hidden="true">
              <Image
                src="/images/logo.webp"
                alt=""
                width={26}
                height={26}
                className="brand-mark-img"
                priority
              />
            </span>
            <span className="brand-name">
              <span className="brand-name-main">Phoenix RP</span>
            </span>
          </Link>

          <nav className="header-nav" aria-label="Primary">
            <Link className="nav-link" href="/#about">
              About
            </Link>
            <Link className="nav-link" href="/#city">
              The city
            </Link>
            <Link className="nav-link" href="/#join">
              Join
            </Link>
            <Link className="nav-link" href="/docs">
              Docs
            </Link>
            <Link className="nav-link" href="/changelog">
              Changelog
            </Link>
          </nav>

          <div className="header-actions">
            <ThemeSwitcher />
            <a
              className="btn btn-primary btn-small header-join"
              href="https://discord.gg/XWTehUwsNb"
              target="_blank"
              rel="noopener noreferrer"
            >
              Join Discord
            </a>
            <MobileNav />
          </div>
        </div>
      </div>
    </header>
  );
}
