import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSiteConfig } from "@/lib/site";
import styles from "./not-found.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  return {
    title: "Page not found (404)",
    description: `The page you requested could not be found on ${site.siteName}.`,
    robots: { index: false },
  };
}

export default async function NotFound() {
  const site = await getSiteConfig();

  return (
    <main className={styles.page}>
      <div className={styles.grid} aria-hidden="true" />
      <section className={styles.content}>
        <div className={styles.brand}>
          <Image src={site.logoUrl} alt="" width={42} height={42} unoptimized />
          <span>{site.siteShortName}</span>
        </div>
        <p className={styles.eyebrow}>ERROR / 404</p>
        <p className={styles.code}>404</p>
        <h1>This page is off the map.</h1>
        <p className={styles.description}>
          The address may be incorrect, the page may have moved, or the link may no longer exist.
          Nothing is broken on your side — let&apos;s get you back on track.
        </p>
        <div className={styles.actions}>
          <Link href="/" className={styles.primary}>Return home</Link>
          <Link href="/docs" className={styles.secondary}>Visit help center</Link>
        </div>
        <span className={styles.footer}>PHOENIX RP · LOST, NOT FORGOTTEN</span>
      </section>
    </main>
  );
}
