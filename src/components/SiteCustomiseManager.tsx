"use client";

import { useState } from "react";
import type {
  ContextMenuItem,
  NavLinkItem,
  SiteConfig,
  SiteContentItem,
} from "@/lib/site-config";
import { clientLog } from "@/lib/client-log";

const CONTEXT_ACTIONS: NonNullable<ContextMenuItem["action"]>[] = [
  "copy_connect",
  "refresh",
  "back",
  "scroll_top",
];

type LandingCopy = Pick<
  SiteConfig,
  | "heroLineOne"
  | "heroLineTwo"
  | "heroLead"
  | "aboutKicker"
  | "aboutTitle"
  | "aboutLead"
  | "aboutText"
  | "cityKicker"
  | "cityTitle"
  | "citySubtitle"
  | "stepsKicker"
  | "stepsTitle"
  | "stepsSubtitle"
  | "joinKicker"
  | "joinTitle"
  | "joinText"
  | "ctaDiscordLabel"
  | "ctaConnectLabel"
  | "directConnectLabel"
  | "factStatusLabel"
  | "factHostLabel"
  | "tourKicker"
  | "tourTitle"
  | "tourSubtitle"
>;

type LandingField = {
  key: keyof LandingCopy;
  label: string;
  max: number;
  multiline?: boolean;
};

const LANDING_FIELDS: LandingField[] = [
  { key: "heroLineOne", label: "Hero first line", max: 80 },
  { key: "heroLineTwo", label: "Hero second line", max: 80 },
  { key: "heroLead", label: "Hero lead", max: 500, multiline: true },
  { key: "aboutKicker", label: "About kicker", max: 80 },
  { key: "aboutTitle", label: "About title", max: 120 },
  { key: "aboutLead", label: "About lead", max: 500, multiline: true },
  { key: "aboutText", label: "About text", max: 700, multiline: true },
  { key: "cityKicker", label: "City kicker", max: 80 },
  { key: "cityTitle", label: "City title", max: 120 },
  { key: "citySubtitle", label: "City subtitle", max: 300 },
  { key: "stepsKicker", label: "Getting-started kicker", max: 80 },
  { key: "stepsTitle", label: "Getting-started title", max: 120 },
  { key: "stepsSubtitle", label: "Getting-started subtitle", max: 300 },
  { key: "joinKicker", label: "Join kicker", max: 80 },
  { key: "joinTitle", label: "Join title", max: 120 },
  { key: "joinText", label: "Join text", max: 500, multiline: true },
  { key: "ctaDiscordLabel", label: "Discord button label", max: 60 },
  { key: "ctaConnectLabel", label: "Connect button label", max: 60 },
  { key: "directConnectLabel", label: "Direct-connect label", max: 60 },
  { key: "factStatusLabel", label: "Status fact label", max: 60 },
  { key: "factHostLabel", label: "Host fact label", max: 60 },
  { key: "tourKicker", label: "Tour kicker", max: 80 },
  { key: "tourTitle", label: "Tour title", max: 120 },
  { key: "tourSubtitle", label: "Tour subtitle", max: 300 },
];

function emptyNav(): NavLinkItem {
  return { label: "", href: "/" };
}

function emptyContext(): ContextMenuItem {
  return { id: "", label: "", href: "/" };
}

function emptyContent(): SiteContentItem {
  return { title: "", description: "" };
}

function ContentList({
  label,
  items,
  max,
  onChange,
}: {
  label: string;
  items: SiteContentItem[];
  max: number;
  onChange: (items: SiteContentItem[]) => void;
}) {
  function patch(index: number, value: Partial<SiteContentItem>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...value } : item)));
  }

  return (
    <div>
      {items.map((item, index) => (
        <div className="cc-form-grid" key={`${label}-${index}`} style={{ marginTop: 12 }}>
          <label className="cc-field">
            <span>{label} {index + 1} title</span>
            <input
              className="cc-input"
              value={item.title}
              onChange={(event) => patch(index, { title: event.target.value })}
              maxLength={120}
            />
          </label>
          <label className="cc-field">
            <span>{label} {index + 1} description</span>
            <textarea
              className="cc-input"
              value={item.description}
              onChange={(event) => patch(index, { description: event.target.value })}
              maxLength={500}
              rows={3}
            />
          </label>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-ghost btn-small"
        style={{ marginTop: 12 }}
        onClick={() => onChange([...items, emptyContent()].slice(0, max))}
        disabled={items.length >= max}
      >
        Add {label.toLowerCase()}
      </button>
    </div>
  );
}

type SiteCustomiseSection = "all" | "maintenance" | "nav" | "context" | "landing" | "tour";

export function SiteCustomiseManager({
  site,
  section = "all",
}: {
  site: SiteConfig;
  section?: SiteCustomiseSection;
}) {
  const maintenanceEnabled = site.maintenanceEnabled;
  const [maintenanceTitle, setMaintenanceTitle] = useState(site.maintenanceTitle);
  const [maintenanceMessage, setMaintenanceMessage] = useState(site.maintenanceMessage);
  const [maintenanceEta, setMaintenanceEta] = useState(site.maintenanceEta);
  const [navLinks, setNavLinks] = useState<NavLinkItem[]>(site.navLinks);
  const [contextMenu, setContextMenu] = useState<ContextMenuItem[]>(site.contextMenuItems);
  const [landing, setLanding] = useState<LandingCopy>({
    heroLineOne: site.heroLineOne,
    heroLineTwo: site.heroLineTwo,
    heroLead: site.heroLead,
    aboutKicker: site.aboutKicker,
    aboutTitle: site.aboutTitle,
    aboutLead: site.aboutLead,
    aboutText: site.aboutText,
    cityKicker: site.cityKicker,
    cityTitle: site.cityTitle,
    citySubtitle: site.citySubtitle,
    stepsKicker: site.stepsKicker,
    stepsTitle: site.stepsTitle,
    stepsSubtitle: site.stepsSubtitle,
    joinKicker: site.joinKicker,
    joinTitle: site.joinTitle,
    joinText: site.joinText,
    ctaDiscordLabel: site.ctaDiscordLabel,
    ctaConnectLabel: site.ctaConnectLabel,
    directConnectLabel: site.directConnectLabel,
    factStatusLabel: site.factStatusLabel,
    factHostLabel: site.factHostLabel,
    tourKicker: site.tourKicker,
    tourTitle: site.tourTitle,
    tourSubtitle: site.tourSubtitle,
  });
  const [paths, setPaths] = useState<SiteContentItem[]>(site.paths);
  const [steps, setSteps] = useState<SiteContentItem[]>(site.steps);
  const [tourItems, setTourItems] = useState<SiteContentItem[]>(site.tourItems);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function patchNav(index: number, patch: Partial<NavLinkItem>) {
    setNavLinks((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function patchContext(index: number, patch: Partial<ContextMenuItem>) {
    setContextMenu((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function setLandingField(key: keyof LandingCopy, value: string) {
    setLanding((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    void clientLog("staff.site-customization.save.click");
    try {
      const response = await fetch("/api/staff/site-customization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maintenanceEnabled,
          maintenanceTitle,
          maintenanceMessage,
          maintenanceEta,
          navLinks,
          contextMenu,
          ...landing,
          paths,
          steps,
          tourItems,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setMessage(response.ok ? "Site settings saved." : data.error || "Could not save site settings.");
    } catch {
      setMessage("Could not save site settings.");
    } finally {
      setBusy(false);
    }
  }

  const showMaintenance = section === "all" || section === "maintenance";
  const showNav = section === "all" || section === "nav";
  const showContext = section === "all" || section === "context";
  const showLanding = section === "all" || section === "landing";
  const showTour = section === "all" || section === "tour";

  return (
    <div className="cc-grid">
      {showMaintenance ? (
      <section className="card cc-panel">
        <p className="section-kicker">Maintenance</p>
        <h2 className="card-title" style={{ marginTop: 8 }}>Coming back soon</h2>
        <p className="panel-muted" style={{ marginTop: 8 }}>
          Owners and settings managers can still use the site while maintenance is on.
        </p>

        <label className="cc-field" style={{ marginTop: 16 }}>
          <span>Maintenance title</span>
          <input
            className="cc-input"
            value={maintenanceTitle}
            onChange={(event) => setMaintenanceTitle(event.target.value)}
            maxLength={120}
          />
        </label>

        <label className="cc-field" style={{ marginTop: 12 }}>
          <span>Maintenance message</span>
          <textarea
            className="cc-input"
            value={maintenanceMessage}
            onChange={(event) => setMaintenanceMessage(event.target.value)}
            maxLength={500}
            rows={4}
          />
        </label>

        <label className="cc-field" style={{ marginTop: 12 }}>
          <span>Estimated return</span>
          <input
            className="cc-input"
            value={maintenanceEta}
            onChange={(event) => setMaintenanceEta(event.target.value)}
            placeholder="e.g. today at 18:00"
            maxLength={80}
          />
        </label>

        <label className="cc-perm-item" style={{ marginTop: 14, opacity: 0.75 }}>
          <input
            type="checkbox"
            checked={maintenanceEnabled}
            readOnly
            disabled
            aria-describedby="maintenance-dev-note"
          />
          <span>
            <span className="cc-perm-name">Show coming-back-soon screen <span style={{ fontSize: 11, opacity: 0.8 }}>(locked)</span></span>
            <span className="cc-perm-key" id="maintenance-dev-note">Dev/server-only: set SITE_MAINTENANCE=1 or 0 in server env.</span>
          </span>
        </label>
      </section>
      ) : null}

      {showNav ? (
      <section className="card cc-panel">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div>
            <p className="section-kicker">Taskbar</p>
            <h2 className="card-title" style={{ marginTop: 8 }}>Navigation links</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => setNavLinks((rows) => [...rows, emptyNav()].slice(0, 8))}
            disabled={navLinks.length >= 8}
          >
            Add link
          </button>
        </div>

        {navLinks.map((link, index) => (
          <div className="cc-form-grid" key={`nav-${index}`} style={{ marginTop: 12 }}>
            <label className="cc-field">
              <span>Link {index + 1} label</span>
              <input
                className="cc-input"
                value={link.label}
                onChange={(event) => patchNav(index, { label: event.target.value })}
                maxLength={40}
              />
            </label>
            <label className="cc-field">
              <span>Link {index + 1} URL</span>
              <input
                className="cc-input"
                value={link.href}
                onChange={(event) => patchNav(index, { href: event.target.value })}
                maxLength={200}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setNavLinks((rows) => rows.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </section>
      ) : null}

      {showContext ? (
      <section className="card cc-panel">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div>
            <p className="section-kicker">Custom context menu</p>
            <h2 className="card-title" style={{ marginTop: 8 }}>Quick menu items</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => setContextMenu((rows) => [...rows, emptyContext()].slice(0, 10))}
            disabled={contextMenu.length >= 10}
          >
            Add item
          </button>
        </div>

        {contextMenu.map((item, index) => (
          <div className="cc-form-grid" key={`menu-${index}`} style={{ marginTop: 12 }}>
            <label className="cc-field">
              <span>Menu item {index + 1} label</span>
              <input
                className="cc-input"
                value={item.label}
                onChange={(event) => patchContext(index, { label: event.target.value })}
                maxLength={40}
              />
            </label>
            <label className="cc-field">
              <span>Menu item {index + 1} URL</span>
              <input
                className="cc-input"
                value={item.href ?? ""}
                onChange={(event) => patchContext(index, { href: event.target.value })}
                maxLength={200}
              />
            </label>
            <label className="cc-field">
              <span>Menu item {index + 1} action</span>
              <select
                className="cc-input"
                value={item.action ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  const action = CONTEXT_ACTIONS.find((candidate) => candidate === value);
                  patchContext(index, { action, href: action ? undefined : item.href });
                }}
              >
                <option value="">Link</option>
                {CONTEXT_ACTIONS.map((action) => (
                  <option key={action} value={action}>{action}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setContextMenu((rows) => rows.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
      </section>
      ) : null}

      {showLanding ? (
      <section className="card cc-panel">
        <p className="section-kicker">Landing page</p>
        <h2 className="card-title" style={{ marginTop: 8 }}>Headings &amp; buttons</h2>
        <p className="panel-muted" style={{ marginTop: 8 }}>
          Text shown on the public landing page. Placeholders such as <code>{"{site}"}</code> stay in sync with the site name.
        </p>
        {LANDING_FIELDS.filter((field) => !field.key.startsWith("tour")).map((field) => (
          <label className="cc-field" key={field.key} style={{ marginTop: 12 }}>
            <span>{field.label}</span>
            {field.multiline ? (
              <textarea
                className="cc-input"
                value={landing[field.key]}
                onChange={(event) => setLandingField(field.key, event.target.value)}
                maxLength={field.max}
                rows={3}
              />
            ) : (
              <input
                className="cc-input"
                value={landing[field.key]}
                onChange={(event) => setLandingField(field.key, event.target.value)}
                maxLength={field.max}
              />
            )}
          </label>
        ))}

        <h3 className="card-title" style={{ marginTop: 20, fontSize: 16 }}>City paths</h3>
        <ContentList label="Path" items={paths} max={8} onChange={setPaths} />
        <h3 className="card-title" style={{ marginTop: 20, fontSize: 16 }}>Getting-started steps</h3>
        <ContentList label="Step" items={steps} max={8} onChange={setSteps} />
      </section>
      ) : null}

      {showTour ? (
      <section className="card cc-panel">
        <p className="section-kicker">Tour</p>
        <h2 className="card-title" style={{ marginTop: 8 }}>Split-screen preview</h2>
        {LANDING_FIELDS.filter((field) => field.key.startsWith("tour")).map((field) => (
          <label className="cc-field" key={field.key} style={{ marginTop: 12 }}>
            <span>{field.label}</span>
            {field.multiline ? (
              <textarea
                className="cc-input"
                value={landing[field.key]}
                onChange={(event) => setLandingField(field.key, event.target.value)}
                maxLength={field.max}
                rows={3}
              />
            ) : (
              <input
                className="cc-input"
                value={landing[field.key]}
                onChange={(event) => setLandingField(field.key, event.target.value)}
                maxLength={field.max}
              />
            )}
          </label>
        ))}

        <h3 className="card-title" style={{ marginTop: 20, fontSize: 16 }}>Tour stops</h3>
        <ContentList label="Tour stop" items={tourItems} max={8} onChange={setTourItems} />
      </section>
      ) : null}

      <section className="card cc-panel">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" className="btn btn-primary btn-small" onClick={() => void save()} disabled={busy}>
            {busy ? "Saving..." : "Save site settings"}
          </button>
          {message ? <p className="panel-muted" style={{ margin: 0 }}>{message}</p> : null}
        </div>
      </section>
    </div>
  );
}
