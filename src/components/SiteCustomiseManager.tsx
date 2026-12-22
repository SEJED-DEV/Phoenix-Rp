"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ContextMenuItem, NavLinkItem, SiteConfig, SiteContentItem } from "@/lib/site-config";
import type { SiteCustomizationSection } from "@/lib/site-customization";
import { clientLog } from "@/lib/client-log";

const CONTEXT_ACTIONS: NonNullable<ContextMenuItem["action"]>[] = ["copy_connect", "refresh", "back", "scroll_top"];

type LandingCopy = Pick<SiteConfig,
  | "heroLineOne" | "heroLineTwo" | "heroLead"
  | "aboutKicker" | "aboutTitle" | "aboutLead" | "aboutText"
  | "cityKicker" | "cityTitle" | "citySubtitle"
  | "stepsKicker" | "stepsTitle" | "stepsSubtitle"
  | "joinKicker" | "joinTitle" | "joinText"
  | "ctaDiscordLabel" | "ctaConnectLabel" | "directConnectLabel" | "factStatusLabel" | "factHostLabel"
  | "tourKicker" | "tourTitle" | "tourSubtitle">;

type LandingField = { key: keyof LandingCopy; label: string; max: number; multiline?: boolean };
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

function emptyNav(): NavLinkItem { return { label: "", href: "/" }; }
function emptyContext(): ContextMenuItem { return { id: "", label: "", href: "/" }; }
function emptyContent(): SiteContentItem { return { title: "", description: "" }; }

type SectionKey = SiteCustomizationSection;

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="sc-preview-row">
      <span className="sc-preview-label">{label}</span>
      <span className="sc-preview-value">{value || "—"}</span>
    </div>
  );
}

function ContentList({ label, items, max, onChange }: { label: string; items: SiteContentItem[]; max: number; onChange: (items: SiteContentItem[]) => void; }) {
  function patch(index: number, value: Partial<SiteContentItem>) { onChange(items.map((item, i) => (i === index ? { ...item, ...value } : item))); }
  return (
    <div>
      {items.map((item, index) => (
        <div className="cc-form-grid" key={`${label}-${index}`} style={{ marginTop: 12 }}>
          <label className="cc-field"><span>{label} {index + 1} title</span><input className="cc-input" value={item.title} onChange={(event) => patch(index, { title: event.target.value })} maxLength={120} /></label>
          <label className="cc-field"><span>{label} {index + 1} description</span><input className="cc-input" value={item.description} onChange={(event) => patch(index, { description: event.target.value })} maxLength={500} /></label>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => onChange(items.filter((_, i) => i !== index))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-small" style={{ marginTop: 12 }} onClick={() => onChange([...items, emptyContent()].slice(0, max))} disabled={items.length >= max}>Add {label.toLowerCase()}</button>
    </div>
  );
}

function SectionBlock({ kicker, title, preview, open, onToggle, onSave, busy, message, children }: { kicker: string; title: string; preview: React.ReactNode; open: boolean; onToggle: () => void; onSave: () => void; busy: boolean; message: string | null; children: React.ReactNode }) {
  return (
    <section className="card cc-panel sc-section">
      <button type="button" className="sc-section-head" onClick={onToggle} aria-expanded={open}>
        <div>
          <p className="section-kicker">{kicker}</p>
          <h2 className="card-title" style={{ marginTop: 8 }}>{title}</h2>
        </div>
        <span className="sc-section-chevron" aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <div className="sc-preview">{preview}</div>
      {open ? (
        <div className="sc-section-body">
          {children}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 16 }}>
            <button type="button" className="btn btn-primary btn-small" onClick={onSave} disabled={busy}>{busy ? "Saving..." : "Save this section"}</button>
            {message ? <p className="panel-muted" style={{ margin: 0 }}>{message}</p> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function SiteCustomiseManager({ site }: { site: SiteConfig }) {
  const maintenanceEnabled = site.maintenanceEnabled;
  const [maintenanceTitle, setMaintenanceTitle] = useState(site.maintenanceTitle);
  const [maintenanceMessage, setMaintenanceMessage] = useState(site.maintenanceMessage);
  const [maintenanceEta, setMaintenanceEta] = useState(site.maintenanceEta);
  const [siteUrl, setSiteUrl] = useState(site.siteUrl);
  const [discordUrl, setDiscordUrl] = useState(site.discordUrl);
  const [connectUrl, setConnectUrl] = useState(site.connectUrl);
  const [loginUrl, setLoginUrl] = useState(site.loginUrl);
  const [botInviteUrl, setBotInviteUrl] = useState(site.botInviteUrl);
  const [navLinks, setNavLinks] = useState(site.navLinks);
  const [contextMenu, setContextMenu] = useState(site.contextMenuItems);
  const [landing, setLanding] = useState<LandingCopy>({
    heroLineOne: site.heroLineOne, heroLineTwo: site.heroLineTwo, heroLead: site.heroLead,
    aboutKicker: site.aboutKicker, aboutTitle: site.aboutTitle, aboutLead: site.aboutLead, aboutText: site.aboutText,
    cityKicker: site.cityKicker, cityTitle: site.cityTitle, citySubtitle: site.citySubtitle,
    stepsKicker: site.stepsKicker, stepsTitle: site.stepsTitle, stepsSubtitle: site.stepsSubtitle,
    joinKicker: site.joinKicker, joinTitle: site.joinTitle, joinText: site.joinText,
    ctaDiscordLabel: site.ctaDiscordLabel, ctaConnectLabel: site.ctaConnectLabel, directConnectLabel: site.directConnectLabel,
    factStatusLabel: site.factStatusLabel, factHostLabel: site.factHostLabel,
    tourKicker: site.tourKicker, tourTitle: site.tourTitle, tourSubtitle: site.tourSubtitle,
  });
  const [paths, setPaths] = useState(site.paths);
  const [steps, setSteps] = useState(site.steps);
  const [tourItems, setTourItems] = useState(site.tourItems);
  const [busyKey, setBusyKey] = useState<SectionKey | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageKey, setMessageKey] = useState<SectionKey | null>(null);
  const [openKey, setOpenKey] = useState<SectionKey | null>("maintenance");
  useEffect(() => {
    setMaintenanceTitle(site.maintenanceTitle);
    setMaintenanceMessage(site.maintenanceMessage);
    setMaintenanceEta(site.maintenanceEta);
    setSiteUrl(site.siteUrl);
    setDiscordUrl(site.discordUrl);
    setConnectUrl(site.connectUrl);
    setLoginUrl(site.loginUrl);
    setBotInviteUrl(site.botInviteUrl);
    setNavLinks(site.navLinks);
    setContextMenu(site.contextMenuItems);
    setLanding({
      heroLineOne: site.heroLineOne, heroLineTwo: site.heroLineTwo, heroLead: site.heroLead,
      aboutKicker: site.aboutKicker, aboutTitle: site.aboutTitle, aboutLead: site.aboutLead, aboutText: site.aboutText,
      cityKicker: site.cityKicker, cityTitle: site.cityTitle, citySubtitle: site.citySubtitle,
      stepsKicker: site.stepsKicker, stepsTitle: site.stepsTitle, stepsSubtitle: site.stepsSubtitle,
      joinKicker: site.joinKicker, joinTitle: site.joinTitle, joinText: site.joinText,
      ctaDiscordLabel: site.ctaDiscordLabel, ctaConnectLabel: site.ctaConnectLabel, directConnectLabel: site.directConnectLabel,
      factStatusLabel: site.factStatusLabel, factHostLabel: site.factHostLabel,
      tourKicker: site.tourKicker, tourTitle: site.tourTitle, tourSubtitle: site.tourSubtitle,
    });
    setPaths(site.paths);
    setSteps(site.steps);
    setTourItems(site.tourItems);
  }, [site]);


  function patchNav(index: number, value: Partial<NavLinkItem>) { setNavLinks((rows) => rows.map((row, i) => (i === index ? { ...row, ...value } : row))); }
  function patchContext(index: number, value: Partial<ContextMenuItem>) { setContextMenu((rows) => rows.map((row, i) => (i === index ? { ...row, ...value } : row))); }
  function setLandingField(key: keyof LandingCopy, value: string) { setLanding((current) => ({ ...current, [key]: value })); }

  function payloadFor(key: SectionKey) {
    if (key === "maintenance") return { section: key, maintenanceTitle, maintenanceMessage, maintenanceEta };
    if (key === "links") return { section: key, siteUrl, discordUrl, connectUrl, loginUrl, botInviteUrl };
    if (key === "nav") return { section: key, navLinks };
    if (key === "context") return { section: key, contextMenu };
    if (key === "landing") {
      const landingFields = { ...landing } as Partial<LandingCopy>;
      delete landingFields.tourKicker;
      delete landingFields.tourTitle;
      delete landingFields.tourSubtitle;
      return { section: key, ...landingFields, paths, steps };
    }
    return { section: key, tourKicker: landing.tourKicker, tourTitle: landing.tourTitle, tourSubtitle: landing.tourSubtitle, tourItems };
  }

  const router = useRouter();

  async function save(key: SectionKey) {
    setBusyKey(key); setMessage(null); setMessageKey(null);
    void clientLog("staff.site-customization.save.click", { section: key });
    try {
      const response = await fetch("/api/staff/site-customization", { cache: "no-store", method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payloadFor(key)) });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; warnings?: string[]; persisted?: { id?: boolean } };
      const errMap: Record<string, string> = {
        db_not_configured: "Database not configured on the server.",
        not_found: "You do not have access to save this.",
        invalid_body: "The save request was invalid.",
        site_settings_read_failed: "Could not read current settings. Nothing was changed.",
        site_settings_write_failed: "The database did not confirm the save. Please try again.",
      };
      const err = data.error ? (errMap[data.error] || data.error) : "Could not save.";
      const warnings = Array.isArray(data.warnings) ? data.warnings.filter((w): w is string => typeof w === "string") : [];
      if (response.ok && data.ok === true && data.persisted?.id === true) {
        setMessage(warnings.length ? `Saved and verified. ${warnings.join(" ")}` : "Saved and verified.");
        router.refresh();
      } else {
        setMessage(data.ok === true ? "The server accepted the save but could not verify the stored configuration. Refresh and check before relying on it." : err);
      }
      setMessageKey(key);
    } catch {
      setMessage("Could not save."); setMessageKey(key);
    } finally {
      setBusyKey(null);
    }
  }

  const toggle = (k: SectionKey) => setOpenKey((cur) => (cur === k ? null : k));
  const isOpen = (k: SectionKey) => openKey === k;
  const isBusy = (k: SectionKey) => busyKey === k;
  const msgFor = (k: SectionKey) => (messageKey === k ? message : null);

  return (
    <div className="sc-sections">
      <SectionBlock kicker="Maintenance" title="Coming back soon" open={isOpen("maintenance")} onToggle={() => toggle("maintenance")} onSave={() => void save("maintenance")} busy={isBusy("maintenance")} message={msgFor("maintenance")} preview={<>
        <PreviewRow label="Status" value={maintenanceEnabled ? "Enabled (server/env controlled)" : "Off (server/env controlled)"} />
        <PreviewRow label="Title" value={maintenanceTitle} />
        <PreviewRow label="ETA" value={maintenanceEta || "Not set"} />
      </>}>
        <p className="panel-muted" style={{ marginTop: 8 }}>Owners and settings managers can still use the site while maintenance is on.</p>
        <label className="cc-field" style={{ marginTop: 16 }}><span>Maintenance title</span><input className="cc-input" value={maintenanceTitle} onChange={(e) => setMaintenanceTitle(e.target.value)} maxLength={120} /></label>
        <label className="cc-field" style={{ marginTop: 12 }}><span>Maintenance message</span><textarea className="cc-input" value={maintenanceMessage} onChange={(e) => setMaintenanceMessage(e.target.value)} maxLength={500} rows={4} /></label>
        <label className="cc-field" style={{ marginTop: 12 }}><span>Estimated return</span><input className="cc-input" value={maintenanceEta} onChange={(e) => setMaintenanceEta(e.target.value)} placeholder="e.g. today at 18:00" maxLength={80} /></label>
        <label className="cc-perm-item" style={{ marginTop: 14, opacity: 0.75 }}>
          <input type="checkbox" checked={maintenanceEnabled} readOnly disabled aria-describedby="maintenance-dev-note" />
          <span>
            <span className="cc-perm-name">Show coming-back-soon screen <span style={{ fontSize: 11, opacity: 0.8 }}>(locked)</span></span>
            <span className="cc-perm-key" id="maintenance-dev-note">Dev/server-only: set SITE_MAINTENANCE=1 or 0 in server env.</span>
          </span>
        </label>
      </SectionBlock>

      <SectionBlock kicker="Destinations" title="Site links & integrations" open={isOpen("links")} onToggle={() => toggle("links")} onSave={() => void save("links")} busy={isBusy("links")} message={msgFor("links")} preview={<>
        <PreviewRow label="Website origin" value={siteUrl} />
        <PreviewRow label="Discord" value={discordUrl} />
        <PreviewRow label="Server connect" value={connectUrl} />
        <PreviewRow label="Login" value={loginUrl} />
        <PreviewRow label="Bot invite" value={botInviteUrl || "Not configured"} />
      </>}>
        <p className="panel-muted" style={{ marginTop: 8 }}>These destinations power the website metadata, header, footer, login action, landing-page buttons and bot invite. Changes are shared across desktop and mobile.</p>
        <label className="cc-field" style={{ marginTop: 12 }}><span>Canonical website URL</span><input className="cc-input" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} maxLength={200} placeholder="https://your-domain.example" /></label>
        <label className="cc-field" style={{ marginTop: 12 }}><span>Community Discord invite</span><input className="cc-input" value={discordUrl} onChange={(e) => setDiscordUrl(e.target.value)} maxLength={200} placeholder="https://discord.gg/..." /></label>
        <label className="cc-field" style={{ marginTop: 12 }}><span>FiveM connect URL</span><input className="cc-input" value={connectUrl} onChange={(e) => setConnectUrl(e.target.value)} maxLength={200} placeholder="fivem://connect/..." /></label>
        <label className="cc-field" style={{ marginTop: 12 }}><span>Login destination</span><input className="cc-input" value={loginUrl} onChange={(e) => setLoginUrl(e.target.value)} maxLength={200} placeholder="/api/auth/login" /></label>
        <label className="cc-field" style={{ marginTop: 12 }}><span>Bot invite URL (optional)</span><input className="cc-input" value={botInviteUrl} onChange={(e) => setBotInviteUrl(e.target.value)} maxLength={200} placeholder="https://discord.com/oauth2/authorize?..." /></label>
      </SectionBlock>

      <SectionBlock kicker="Taskbar" title="Navigation links" open={isOpen("nav")} onToggle={() => toggle("nav")} onSave={() => void save("nav")} busy={isBusy("nav")} message={msgFor("nav")} preview={<PreviewRow label="Links" value={navLinks.map((l) => l.label).filter(Boolean).join(" • ") || "No links"} />}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginTop: 8 }}>
          <p className="panel-muted" style={{ margin: 0 }}>Shown in the site taskbar (max 8).</p>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setNavLinks((rows) => [...rows, emptyNav()].slice(0, 8))} disabled={navLinks.length >= 8}>Add link</button>
        </div>
        {navLinks.map((link, index) => (
          <div className="cc-form-grid" key={`nav-${index}`} style={{ marginTop: 12 }}>
            <label className="cc-field"><span>Link {index + 1} label</span><input className="cc-input" value={link.label} onChange={(e) => patchNav(index, { label: e.target.value })} maxLength={40} /></label>
            <label className="cc-field"><span>Link {index + 1} URL</span><input className="cc-input" value={link.href} onChange={(e) => patchNav(index, { href: e.target.value, external: !e.target.value.startsWith("/") })} maxLength={200} /></label>
            <label className="cc-perm-item"><input type="checkbox" checked={!!link.external} onChange={(e) => patchNav(index, { external: e.target.checked })} /><span><span className="cc-perm-name">Open in a new tab</span></span></label>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setNavLinks((rows) => rows.filter((_, i) => i !== index))}>Remove</button>
          </div>
        ))}
      </SectionBlock>

      <SectionBlock kicker="Custom context menu" title="Quick menu items" open={isOpen("context")} onToggle={() => toggle("context")} onSave={() => void save("context")} busy={isBusy("context")} message={msgFor("context")} preview={<PreviewRow label="Items" value={contextMenu.map((i) => i.label).filter(Boolean).join(" • ") || "No items"} />}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginTop: 8 }}>
          <p className="panel-muted" style={{ margin: 0 }}>Desktop right-click quick menu (max 10).</p>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setContextMenu((rows) => [...rows, emptyContext()].slice(0, 10))} disabled={contextMenu.length >= 10}>Add item</button>
        </div>
        {contextMenu.map((item, index) => (
          <div className="cc-form-grid" key={`menu-${index}`} style={{ marginTop: 12 }}>
            <label className="cc-field"><span>Menu item {index + 1} label</span><input className="cc-input" value={item.label} onChange={(e) => patchContext(index, { label: e.target.value })} maxLength={40} /></label>
            <label className="cc-field"><span>Menu item {index + 1} URL</span><input className="cc-input" value={item.href ?? ""} onChange={(e) => patchContext(index, { href: e.target.value })} maxLength={200} /></label>
            <label className="cc-field"><span>Menu item {index + 1} action</span>
              <select className="cc-input" value={item.action ?? ""} onChange={(e) => { const value = e.target.value; const action = CONTEXT_ACTIONS.find((c) => c === value); patchContext(index, { action, href: action ? undefined : item.href }); }}>
                <option value="">Link</option>
                {CONTEXT_ACTIONS.map((action) => <option key={action} value={action}>{action}</option>)}
              </select>
            </label>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setContextMenu((rows) => rows.filter((_, i) => i !== index))}>Remove</button>
          </div>
        ))}
      </SectionBlock>

      <SectionBlock kicker="Landing page" title="Headings &amp; buttons" open={isOpen("landing")} onToggle={() => toggle("landing")} onSave={() => void save("landing")} busy={isBusy("landing")} message={msgFor("landing")} preview={<>
        <PreviewRow label="Hero" value={`${landing.heroLineOne} ${landing.heroLineTwo}`.trim()} />
        <PreviewRow label="About" value={landing.aboutTitle} />
        <PreviewRow label="Paths / Steps" value={`${paths.length} paths, ${steps.length} steps`} />
      </>}>
        <p className="panel-muted" style={{ marginTop: 8 }}>Text shown on the public landing page. Placeholders such as <code>{"{site}"}</code> stay in sync with the site name.</p>
        {LANDING_FIELDS.filter((field) => !field.key.startsWith("tour")).map((field) => (
          <label className="cc-field" key={field.key} style={{ marginTop: 12 }}>
            <span>{field.label}</span>
            {field.multiline ? <textarea className="cc-input" value={landing[field.key]} onChange={(e) => setLandingField(field.key, e.target.value)} maxLength={field.max} rows={3} /> : <input className="cc-input" value={landing[field.key]} onChange={(e) => setLandingField(field.key, e.target.value)} maxLength={field.max} />}
          </label>
        ))}
        <h3 className="card-title" style={{ marginTop: 20, fontSize: 16 }}>City paths</h3>
        <ContentList label="Path" items={paths} max={8} onChange={setPaths} />
        <h3 className="card-title" style={{ marginTop: 20, fontSize: 16 }}>Getting-started steps</h3>
        <ContentList label="Step" items={steps} max={8} onChange={setSteps} />
      </SectionBlock>

      <SectionBlock kicker="Tour" title="Split-screen preview" open={isOpen("tour")} onToggle={() => toggle("tour")} onSave={() => void save("tour")} busy={isBusy("tour")} message={msgFor("tour")} preview={<>
        <PreviewRow label="Title" value={landing.tourTitle} />
        <PreviewRow label="Stops" value={tourItems.map((i) => i.title).filter(Boolean).join(" • ") || "No stops"} />
      </>}>
        {LANDING_FIELDS.filter((field) => field.key.startsWith("tour")).map((field) => (
          <label className="cc-field" key={field.key} style={{ marginTop: 12 }}>
            <span>{field.label}</span>
            {field.multiline ? <textarea className="cc-input" value={landing[field.key]} onChange={(e) => setLandingField(field.key, e.target.value)} maxLength={field.max} rows={3} /> : <input className="cc-input" value={landing[field.key]} onChange={(e) => setLandingField(field.key, e.target.value)} maxLength={field.max} />}
          </label>
        ))}
        <h3 className="card-title" style={{ marginTop: 20, fontSize: 16 }}>Tour stops</h3>
        <ContentList label="Tour stop" items={tourItems} max={8} onChange={setTourItems} />
      </SectionBlock>
    </div>
  );
}
