import { describe, expect, it } from "vitest";
import {
  canBypassMaintenance,
  resolveMaintenanceEnabled,
} from "@/lib/site-maintenance";

describe("maintenance mode", () => {
  it("lets SITE_MAINTENANCE=1 force maintenance on", () => {
    expect(resolveMaintenanceEnabled(false, "1")).toBe(true);
  });

  it("lets SITE_MAINTENANCE=0 force maintenance off", () => {
    expect(resolveMaintenanceEnabled(true, "0")).toBe(false);
  });

  it("uses the database flag when there is no override", () => {
    expect(resolveMaintenanceEnabled(true, undefined)).toBe(true);
    expect(resolveMaintenanceEnabled(false, "")).toBe(false);
  });

  it("allows the locked owner past the maintenance screen", () => {
    expect(canBypassMaintenance("985444871722631199", [])).toBe(true);
  });

  it("allows users with settings management past the maintenance screen", () => {
    expect(canBypassMaintenance("123", ["settings.manage"])).toBe(true);
  });

  it("keeps ordinary users behind the maintenance screen", () => {
    expect(canBypassMaintenance("123", ["panel.access"])).toBe(false);
    expect(canBypassMaintenance(null, ["settings.manage"])).toBe(false);
  });
});
