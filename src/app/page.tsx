import Image from "next/image";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroVideo } from "@/components/HeroVideo";
import { RevealObserver } from "@/components/Reveal";
import styles from "./page.module.css";

const PATHS = [
  {
    name: "Law enforcement",
    description:
      "Protect the city and uphold the law. Bring order to the streets with discipline and purpose.",
    icon: (
      <path d="M12 3.2 19 6v5.6c0 4.4-2.9 7.6-7 9.2-4.1-1.6-7-4.8-7-9.2V6l7-2.8Z" />
    ),
  },
  {
    name: "Emergency services",
    description:
      "Answer the call when it matters most. Save lives and keep the city standing.",
    icon: (
      <>
        <path d="M12 5.5v13" />
        <path d="M5.5 12h13" />
        <circle cx="12" cy="12" r="8.6" />
      </>
    ),
  },
  {
    name: "Civilian life",
    description:
      "Build a name, a business, and a story of your own. The city is what you make of it.",
    icon: (
      <>
        <path d="M4.5 20V9.5L12 4l7.5 5.5V20" />
        <path d="M9.5 20v-5h5v5" />
      </>
    ),
  },
  {
    name: "The underground",
    description:
      "Take risks, build an empire, and carve out your place in the shadows.",
    icon: (
      <>
        <circle cx="9" cy="9" r="4.2" />
        <path d="m12.2 12.2 7.3 7.3" />
        <path d="m15.5 15.5 2-2" />
      </>
    ),
  },
] as const;

const STEPS = [
  {
    number: "01",
    title: "Join the community",
    text: "Open Discord, read the rules, and meet the people behind the city.",
  },
  {
    number: "02",
    title: "Find your place",
    text: "Apply for the job that fits your story — serve the city, build a life, or run the underground.",
  },
  {
    number: "03",
    title: "Rise from the ashes",
    text: "Log in, meet your neighbors, and make a mark that outlasts the wipe.",
  },
] as const;

const SPECS = [
  { value: "FiveM", label: "Platform" },
  { value: "128", label: "Server slots" },
  { value: "Tunisia", label: "Region" },
  { value: "Custom", label: "Framework" },
] as const;

const FACTS = [
  { term: "Framework", detail: "Custom-built" },
  { term: "Roleplay", detail: "Serious" },
  { term: "Staff", detail: "Active" },
] as const;

export default function Home() {
  return (
    <div className={styles.page}>
      <RevealObserver />
      <SiteHeader />

      <main id="main">
        {/* ============ HERO ============ */}
        <section className={styles.hero} aria-labelledby="hero-heading">
          <HeroVideo />

          <div className={`container ${styles.heroInner}`}>
            <p className={styles.eyebrow}>Tunisian FiveM roleplay</p>

            <h1 id="hero-heading" className={styles.heroTitle}>
              <span className="sr-only">Tunisian </span>
              <span className={styles.heroLine}>Rise from</span>
              <span className={styles.heroAccent}>the ashes.</span>
            </h1>

            <p className={styles.heroLead}>
              A serious roleplay community with a custom framework, tuned
              performance, and stories that stay with you.
            </p>

            <div className={styles.heroActions}>
              <a
                className="btn btn-primary btn-lg"
                href="https://discord.gg/XWTehUwsNb"
                target="_blank"
                rel="noopener noreferrer"
              >
                Join the Discord
              </a>
              <a
                className="btn btn-secondary btn-lg"
                href="https://cfx.re/join/bddk9b4"
                target="_blank"
                rel="noopener noreferrer"
              >
                Connect to server
              </a>
            </div>

            <p className={styles.heroCode}>
              <span className={styles.heroCodeLabel}>Direct connect</span>
              <span className={styles.code}>cfx.re/join/bddk9b4</span>
            </p>
          </div>
        </section>

        {/* ============ SPEC STRIP ============ */}
        <section className={styles.specs} aria-label="Server specifications">
          <div className="container">
            <dl className={styles.specGrid}>
              {SPECS.map((spec) => (
                <div className={styles.spec} key={spec.label}>
                  <dt className={styles.specLabel}>{spec.label}</dt>
                  <dd className={styles.specValue}>{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ============ ABOUT ============ */}
        <section id="about" className={styles.about} aria-labelledby="about-heading">
          <div className="container">
            <figure className={styles.media} data-reveal>
              <Image
                src="/images/banner.webp"
                alt="Tunisian Phoenix RP community banner"
                fill
                sizes="(max-width: 1180px) 100vw, 1180px"
                className={styles.mediaImage}
              />
              <figcaption className={styles.mediaCaption}>
                <span>Phoenix RP</span>
                <span>Season 2 · Now recruiting</span>
              </figcaption>
            </figure>

            <div className={styles.aboutBody}>
              <div className={styles.aboutHeading} data-reveal>
                <p className={styles.kicker}>About the city</p>
                <h2 id="about-heading" className={styles.title}>
                  More than a server. A community.
                </h2>
              </div>

              <div className={styles.aboutCopy} data-reveal>
                <p className={styles.aboutLead}>
                  Born from fire, built by the community. Tunisian Phoenix RP is a
                  FiveM roleplay community built on passion, authenticity, and the
                  spirit of Tunisia.
                </p>
                <p className={styles.aboutText}>
                  A custom framework keeps the city smooth and the roleplay deep.
                  Whether you&apos;re protecting the city, saving lives, or building
                  an empire, there is a place for you here.
                </p>

                <dl className={styles.facts}>
                  {FACTS.map((fact) => (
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

        {/* ============ PATHS ============ */}
        <section id="city" className={`${styles.section} ${styles.city}`} aria-labelledby="city-heading">
          <div className="container">
            <header className={styles.head} data-reveal>
              <p className={styles.kicker}>Life in the city</p>
              <h2 id="city-heading" className={styles.title}>
                Choose your path.
              </h2>
              <p className={styles.sub}>
                Four ways to write your story. One community behind all of them.
              </p>
            </header>

            <div className={styles.bento}>
              {PATHS.map((path, index) => (
                <article className={styles.card} key={path.name} data-reveal>
                  <span className={styles.cardIndex} aria-hidden="true">
                    0{index + 1}
                  </span>
                  <span className={styles.cardIcon} aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                      {path.icon}
                    </svg>
                  </span>
                  <div className={styles.cardBody}>
                    <h3 className={styles.cardName}>{path.name}</h3>
                    <p className={styles.cardDesc}>{path.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ STEPS ============ */}
        <section className={`${styles.section} ${styles.steps}`} aria-labelledby="steps-heading">
          <div className="container">
            <header className={styles.head} data-reveal>
              <p className={styles.kicker}>Getting started</p>
              <h2 id="steps-heading" className={styles.title}>
                From first click to first story.
              </h2>
              <p className={styles.sub}>
                Three steps, one evening. The rest is up to you.
              </p>
            </header>

            <ol className={styles.stepGrid}>
              {STEPS.map((step) => (
                <li className={styles.step} key={step.number} data-reveal>
                  <span className={styles.stepNumber} aria-hidden="true">
                    {step.number}
                  </span>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepText}>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ============ JOIN ============ */}
        <section id="join" className={styles.joinSection} aria-labelledby="join-heading">
          <div className="container">
            <div className={styles.joinCard} data-reveal>
              <p className={styles.kicker}>Join Phoenix RP</p>
              <h2 id="join-heading" className={styles.joinTitle}>
                Ready to rise?
              </h2>
              <p className={styles.joinText}>
                The city is waiting. Join the Discord, meet the community, and start
                building your story with Tunisian Phoenix RP.
              </p>
              <div className={styles.joinActions}>
                <a
                  className="btn btn-primary btn-lg"
                  href="https://discord.gg/XWTehUwsNb"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Join the Discord
                </a>
                <a
                  className="btn btn-secondary btn-lg"
                  href="https://cfx.re/join/bddk9b4"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Connect to server
                </a>
              </div>
              <p className={styles.joinNote}>
                <span className={styles.code}>cfx.re/join/bddk9b4</span>
                <span className={styles.joinNoteText}>FiveM · 128 slots · Tunisia</span>
              </p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
