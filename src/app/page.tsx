import Image from "next/image";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroVideo } from "@/components/HeroVideo";
import { RevealObserver } from "@/components/Reveal";
import { formatSiteText, getSiteConfig } from "@/lib/site";
import styles from "./page.module.css";

// Decorative icons only — all visible copy comes from site settings.
const PATH_ICONS = [
  <path key="law" d="M12 3.2 19 6v5.6c0 4.4-2.9 7.6-7 9.2-4.1-1.6-7-4.8-7-9.2V6l7-2.8Z" />,
  <>
    <path key="ems-v" d="M12 5.5v13" />
    <path key="ems-h" d="M5.5 12h13" />
    <circle key="ems-c" cx="12" cy="12" r="8.6" />
  </>,
  <>
    <path key="civ-roof" d="M4.5 20V9.5L12 4l7.5 5.5V20" />
    <path key="civ-door" d="M9.5 20v-5h5v5" />
  </>,
  <>
    <circle key="und-c" cx="9" cy="9" r="4.2" />
    <path key="und-l" d="m12.2 12.2 7.3 7.3" />
    <path key="und-d" d="m15.5 15.5 2-2" />
  </>,
];

export default async function Home() {
  const site = await getSiteConfig();
  const specs = [
    { value: site.statPlatformValue, label: site.statPlatformLabel },
    { value: site.statSlotsValue, label: site.statSlotsLabel },
    { value: site.statRegionValue, label: site.statRegionLabel },
    { value: site.statFrameworkValue, label: site.statFrameworkLabel },
  ];
  const facts = [
    { term: site.factStatusLabel, detail: site.serverStatusLabel },
    { term: site.factHostLabel, detail: site.serverHost },
    { term: site.statFrameworkLabel, detail: site.statFrameworkValue },
  ];
  const hasBot = Boolean(site.botTitle || site.botDescription || site.botInviteUrl);

  return (
    <div className={styles.page}>
      <RevealObserver />
      <SiteHeader />

      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-heading">
          <HeroVideo src={site.heroVideoUrl} poster={site.heroPosterUrl} />

          <div className={`container ${styles.heroInner}`}>
            <p className={styles.eyebrow}>{site.tagline}</p>

            <h1 id="hero-heading" className={styles.heroTitle}>
              <span className="sr-only">{site.siteName} — </span>
              <span className={styles.heroLine}>{site.heroLineOne}</span>
              <span className={styles.heroAccent}>{site.heroLineTwo}</span>
            </h1>

            <p className={styles.heroLead}>{site.heroLead}</p>

            <div className={styles.heroActions}>
              <a
                className="btn btn-primary btn-lg"
                href={site.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {site.ctaDiscordLabel}
              </a>
              <a
                className="btn btn-secondary btn-lg"
                href={site.connectUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {site.ctaConnectLabel}
              </a>
            </div>

            <p className={styles.heroCode}>
              <span className={styles.heroCodeLabel}>{site.directConnectLabel}</span>
              <span className={styles.code}>{site.connectCode}</span>
            </p>
          </div>
        </section>

        <section id="tour" className={`${styles.section} ${styles.tour}`} aria-labelledby="tour-heading">
          <div className="container">
            <header className={styles.head} data-reveal>
              <p className={styles.kicker}>{site.tourKicker}</p>
              <h2 id="tour-heading" className={styles.title}>
                {site.tourTitle}
              </h2>
              <p className={styles.sub}>{site.tourSubtitle}</p>
            </header>

            <div className={styles.tourLayout}>
              <div className={styles.tourCopy}>
                <ol className={styles.tourItinerary}>
                  {site.tourItems.map((item, index) => (
                    <li className={styles.tourStop} key={item.title} data-reveal>
                      <span className={styles.tourIndex} aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className={styles.tourStopBody}>
                        <h3 className={styles.cardName}>{item.title}</h3>
                        <p className={styles.cardDesc}>{item.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className={styles.tourActions} data-reveal>
                  <a
                    className="btn btn-primary btn-lg"
                    href={site.discordUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {site.ctaDiscordLabel}
                  </a>
                  <a
                    className="btn btn-secondary btn-lg"
                    href={site.connectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {site.ctaConnectLabel}
                  </a>
                </div>
              </div>

              <div className={styles.tourVisual} data-reveal>
                <Image
                  src={site.bannerUrl}
                  alt=""
                  fill
                  sizes="(max-width: 980px) 100vw, 620px"
                  className={styles.tourVisualImage}
                  unoptimized
                />
                <span className={styles.tourVisualGlow} aria-hidden="true" />
                <div className={styles.tourVisualOverlay}>
                  <span className={styles.tourStatus}>
                    <span className={styles.tourStatusDot} aria-hidden="true" />
                    {site.serverStatusLabel}
                  </span>
                  <div className={styles.tourConnect}>
                    <span className={styles.tourConnectLabel}>{site.directConnectLabel}</span>
                    <span className={styles.code}>{site.connectCode}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.specs} aria-label={site.uiLabels.serverSpecs}>
          <div className="container">
            <dl className={styles.specGrid}>
              {specs.map((spec) => (
                <div className={styles.spec} key={spec.label}>
                  <dt className={styles.specLabel}>{spec.label}</dt>
                  <dd className={styles.specValue}>{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="about" className={styles.about} aria-labelledby="about-heading">
          <span
            className={styles.aboutBackdrop}
            style={{ backgroundImage: `url("${site.bannerUrl}")` }}
            aria-hidden="true"
          />
          <div className="container">
            <figure className={styles.media} data-reveal>
              <Image
                src={site.bannerUrl}
                alt={`${site.siteName} ${site.uiLabels.bannerAlt}`}
                fill
                sizes="(max-width: 1180px) 100vw, 1180px"
                className={styles.mediaImage}
                unoptimized
              />
              <figcaption className={styles.mediaCaption}>
                <span>{site.siteShortName}</span>
                <span>{site.serverStatusLabel}</span>
              </figcaption>
            </figure>

            <div className={styles.aboutBody}>
              <div className={styles.aboutHeading} data-reveal>
                <p className={styles.kicker}>{site.aboutKicker}</p>
                <h2 id="about-heading" className={styles.title}>
                  {site.aboutTitle}
                </h2>
              </div>

              <div className={styles.aboutCopy} data-reveal>
                <p className={styles.aboutLead}>
                  {site.tagline} {formatSiteText(site.aboutLead, site)}
                </p>
                <p className={styles.aboutText}>{site.aboutText}</p>

                <dl className={styles.facts}>
                  {facts.map((fact) => (
                    <div className={styles.fact} key={fact.term}>
                      <dt className={styles.factTerm}>{fact.term}</dt>
                      <dd className={styles.factDetail}>{fact.detail}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        <section id="city" className={`${styles.section} ${styles.city}`} aria-labelledby="city-heading">
          <div className="container">
            <header className={styles.head} data-reveal>
              <p className={styles.kicker}>{site.cityKicker}</p>
              <h2 id="city-heading" className={styles.title}>
                {site.cityTitle}
              </h2>
              <p className={styles.sub}>{site.citySubtitle}</p>
            </header>

            <div className={styles.bento}>
              {site.paths.map((path, index) => (
                <article className={styles.card} key={path.title} data-reveal>
                  <span className={styles.cardIndex} aria-hidden="true">
                    0{index + 1}
                  </span>
                  <span className={styles.cardIcon} aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                      {PATH_ICONS[index % PATH_ICONS.length]}
                    </svg>
                  </span>
                  <div className={styles.cardBody}>
                    <h3 className={styles.cardName}>{path.title}</h3>
                    <p className={styles.cardDesc}>{path.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={`${styles.section} ${styles.steps}`} aria-labelledby="steps-heading">
          <div className="container">
            <header className={styles.head} data-reveal>
              <p className={styles.kicker}>{site.stepsKicker}</p>
              <h2 id="steps-heading" className={styles.title}>
                {site.stepsTitle}
              </h2>
              <p className={styles.sub}>{site.stepsSubtitle}</p>
            </header>

            <ol className={styles.stepGrid}>
              {site.steps.map((step, index) => (
                <li className={styles.step} key={step.title} data-reveal>
                  <span className={styles.stepNumber} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepText}>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="join" className={styles.joinSection} aria-labelledby="join-heading">
          <div className="container">
            <div className={styles.joinCard} data-reveal>
              <p className={styles.kicker}>{formatSiteText(site.joinKicker, site)}</p>
              <h2 id="join-heading" className={styles.joinTitle}>
                {site.joinTitle}
              </h2>
              <p className={styles.joinText}>{formatSiteText(site.joinText, site)}</p>
              <div className={styles.joinActions}>
                <a
                  className="btn btn-primary btn-lg"
                  href={site.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {site.ctaDiscordLabel}
                </a>
                <a
                  className="btn btn-secondary btn-lg"
                  href={site.connectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {site.ctaConnectLabel}
                </a>
              </div>
              <p className={styles.joinNote}>
                <span className={styles.code}>{site.connectCode}</span>
                <span className={styles.joinNoteText}>
                  {site.statPlatformValue} · {site.statSlotsLabel}: {site.statSlotsValue} · {site.statRegionValue}
                </span>
              </p>
              {hasBot && (
                <p className={styles.joinNote}>
                  {site.botTitle && <strong>{site.botTitle}</strong>}
                  {site.botDescription && (
                    <span className={styles.joinNoteText}>{site.botDescription}</span>
                  )}
                  {site.botInviteUrl && site.botTitle && (
                    <a href={site.botInviteUrl} target="_blank" rel="noopener noreferrer">
                      {site.botTitle}
                    </a>
                  )}
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
