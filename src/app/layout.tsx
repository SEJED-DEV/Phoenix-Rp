import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import "@/lib/shake404/shake404.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ContextMenu } from "@/components/ContextMenu";
import { DEFAULT_THEME, THEME_COOKIE, isTheme } from "@/lib/theme";

const bodyFont = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const instant = false;

export const metadata: Metadata = {
  metadataBase: new URL("https://phoenixrp.online"),
  title: {
    default: "Tunisian Phoenix RP — FiveM Roleplay Community",
    template: "%s | Tunisian Phoenix RP",
  },
  description:
    "Tunisian Phoenix RP is a FiveM roleplay community built on passion, authenticity, and the spirit of Tunisia. Born from fire, built by the community.",
  applicationName: "Tunisian Phoenix RP",
  icons: {
    icon: "/images/logo.webp",
    shortcut: "/images/logo.webp",
    apple: "/images/logo.webp",
  },
  keywords: [
    "Tunisian Phoenix RP",
    "Phoenix RP",
    "FiveM",
    "GTA RP",
    "Tunisia",
    "roleplay",
    "PhoenixRP",
  ],
  openGraph: {
    title: "Tunisian Phoenix RP",
    description:
      "A Tunisian FiveM Roleplay Community — Born from fire, built by the community.",
    url: "https://phoenixrp.online",
    siteName: "Tunisian Phoenix RP",
    locale: "en_US",
    type: "website",
    images: [{ url: "/images/banner.webp", width: 480, height: 270, alt: "Tunisian Phoenix RP banner" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tunisian Phoenix RP",
    description:
      "A Tunisian FiveM Roleplay Community — Born from fire, built by the community.",
    images: ["/images/banner.webp"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get(THEME_COOKIE)?.value;
  const initialTheme = isTheme(cookieTheme) ? cookieTheme : DEFAULT_THEME;

  return (
    <html
      lang="en"
      className={bodyFont.variable}
      data-theme={initialTheme}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider initialTheme={initialTheme}>
          {children}
          <ContextMenu />
        </ThemeProvider>
      </body>
    </html>
  );
}
