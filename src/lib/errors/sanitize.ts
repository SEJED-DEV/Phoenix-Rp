const SECRET_KEY = /(authorization|cookie|set-cookie|token|secret|password|passwd|api[_-]?key|service[_-]?role|private[_-]?key|session|credential)/i;
const SECRET_VALUE = /(bearer\s+)[a-z0-9._~+\/-]+=*/gi;

export function redactDiagnosticText(value: unknown, maxLength = 12000): string {
  if (typeof value !== "string") return "";
  return value
    .replace(SECRET_VALUE, "$1[REDACTED]")
    .replace(/((?:password|token|secret|api[_-]?key|authorization|cookie)\s*[:=]\s*)[^\s,;]+/gi, "$1[REDACTED]")
    .slice(0, maxLength);
}

export function sanitizeDiagnosticValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[TRUNCATED]";
  if (value === null || typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") return redactDiagnosticText(value, 1200);
  if (Array.isArray(value)) return value.slice(0, 30).map((item) => sanitizeDiagnosticValue(item, depth + 1));
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>).slice(0, 40)) {
      output[key] = SECRET_KEY.test(key) ? "[REDACTED]" : sanitizeDiagnosticValue(item, depth + 1);
    }
    return output;
  }
  return String(value);
}

export function safeDiagnosticRoute(value: unknown): string {
  if (typeof value !== "string") return "/";
  const route = value.split("?")[0].split("#")[0].slice(0, 500);
  return route.startsWith("/") ? route : "/";
}
