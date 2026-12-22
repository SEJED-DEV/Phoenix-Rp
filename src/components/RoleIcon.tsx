export function RoleIcon({ name, size = 14 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (name) {
    case "crown": return <svg {...common}><path d="m3 7 4 4 5-7 5 7 4-4v10H3z"/><path d="M3 17h18"/></svg>;
    case "shield": return <svg {...common}><path d="M12 3 20 6v6c0 5-3.4 7.4-8 9-4.6-1.6-8-4-8-9V6z"/><path d="m9 12 2 2 4-5"/></svg>;
    case "star": return <svg {...common}><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"/></svg>;
    case "bolt": return <svg {...common}><path d="m13 2-9 12h7l-1 8 10-12h-7z"/></svg>;
    case "wrench": return <svg {...common}><path d="M14.7 6.3a4 4 0 0 0-5.66 5.66L3 18l3 3 6.04-6.04a4 4 0 0 0 5.66-5.66l-3 3-2.7-2.7z"/></svg>;
    case "users": return <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
    case "sword": return <svg {...common}><path d="m14 5 5-2-2 5-9 9-3-3z"/><path d="m5 14-2 7 7-2M14 5l5 5"/></svg>;
    case "heart": return <svg {...common}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>;
    case "flame": return <svg {...common}><path d="M12 22c4.4 0 7-3.1 7-7 0-3-1.7-5.2-4-7-.2 2-1.1 3-2 3-1-3-2.7-5.5-5-8 0 4-1 6-2 8-1 2-1 3.5-1 4 0 3.9 2.6 7 7 7Z"/><path d="M10 18c0-1.6.8-2.8 2-4 1.2 1.2 2 2.4 2 4a2 2 0 0 1-4 0Z"/></svg>;
    case "gem": return <svg {...common}><path d="m6 3-4 6 10 13L22 9l-4-6z"/><path d="M2 9h20M6 3l3 6 3 13 3-13 3-6"/></svg>;
    case "trophy": return <svg {...common}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H3v2a5 5 0 0 0 5 5M17 6h4v2a5 5 0 0 1-5 5"/></svg>;
    case "briefcase": return <svg {...common}><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/></svg>;
    case "code": return <svg {...common}><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/></svg>;
    case "headset": return <svg {...common}><path d="M3 13v-2a9 9 0 0 1 18 0v2"/><path d="M5 13h2v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2ZM17 13h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2zM17 21h-5"/></svg>;
    case "camera": return <svg {...common}><path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3"/></svg>;
    case "compass": return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/></svg>;
    case "flag": return <svg {...common}><path d="M5 21V4M5 4c5-4 9 4 14 0v11c-5 4-9-4-14 0"/></svg>;
    case "badge": return <svg {...common}><path d="M12 3 15 5l4-.2.2 4L21 12l-1.8 3.2.2 4-4-.2L12 21l-3.2-2-4 .2.2-4L3 12l2-3.2-.2-4 4 .2z"/><path d="m9 12 2 2 4-4"/></svg>;
    case "leaf": return <svg {...common}><path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-6 10-16Z"/><path d="M4 21c3-5 6-8 11-11"/></svg>;
    case "sparkles": return <svg {...common}><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>;
    case "building": return <svg {...common}><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h2M14 7h2M9 11h2M14 11h2M9 15h2M14 15h2M10 21v-3h4v3"/></svg>;
    case "rocket": return <svg {...common}><path d="M5 14c-2 1-3 4-3 6 2 0 5-1 6-3M9 15l-1-5c3-5 8-7 13-7 0 5-2 10-7 13l-5-1Z"/><circle cx="15" cy="9" r="2"/></svg>;
    case "eye": return <svg {...common}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>;
    default: return <svg {...common}><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></svg>;
  }
}
