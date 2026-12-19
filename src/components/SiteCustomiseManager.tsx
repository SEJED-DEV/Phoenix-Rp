"use client";

import { useState } from "react";
import type { ContextMenuItem, NavLinkItem, SiteConfig } from "@/lib/site-config";
import { clientLog } from "@/lib/client-log";

const CONTEXT_ACTIONS: NonNullable<ContextMenuItem["action"]>[] = [
  "copy_connect",
  "refresh",
  "back",
  "scroll_top",
];

function emptyNav(): NavLinkItem {
  return { label: "", href: "/" };
}

function emptyContext(): ContextMenuItem {
  return { id: "", label: "", href: "/" };
}

export function SiteCustomiseManager({ site }: { site: SiteConfig }) {
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(site.maintenanceEnabled);
  const [maintenanceTitle, setMaintenanceTitle] = useState(site.maintenanceTitle);
  const [maintenanceMessage, setMaintenanceMessage] = useState(site.maintenanceMessage);
  const [maintenanceEta, setMaintenanceEta] = useState(site.maintenanceEta);
  const [navLinks, setNavLinks] = useState<NavLinkItem[]>(site.navLinks);
  const [contextMenu, setContextMenu] = useState<ContextMenuItem[]>(site.contextMenuItems);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function patchNav(index: number, patch: Partial<NavLinkItem>) {
    setNavLinks((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function patchContext(index: number, patch: Partial<ContextMenuItem>) {
    setContextMenu((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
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

  return (
    <div className="cc-grid">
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

        <label className="cc-perm-item" style={{ marginTop: 14 }}>
          <input
            type="checkbox"
            checked={maintenanceEnabled}
            onChange={(event) => setMaintenanceEnabled(event.target.checked)}
          />
          <span>
            <span className="cc-perm-name">Show coming-back-soon screen</span>
            <span className="cc-perm-key">SITE_MAINTENANCE=1 can force this on</span>
          </span>
        </label>
      </section>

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
