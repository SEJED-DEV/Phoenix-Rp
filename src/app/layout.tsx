import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import "@/lib/shake404/shake404.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ContextMenu } from "@/components/ContextMenu";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { DEFAULT_THEME, THEME_COOKIE, isTheme } from "@/lib/theme";
import { formatSiteText, getSiteConfig, validSiteUrl } from "@/lib/site";

const bodyFont = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  const siteUrl = validSiteUrl(site.siteUrl);
  const icon = "/icon";
  return {
    metadataBase: siteUrl,
    title: {
      default: `${site.siteName} — ${formatSiteText(site.metadataTitleSuffix, site)}`,
      template: `%s | ${site.siteName}`,
    },
    description: `${formatSiteText(site.metadataDescriptionPrefix, site)} ${site.tagline}`,
    applicationName: site.siteName,
    icons: {
      icon,
      shortcut: icon,
      apple: icon,
    },
    keywords: [
      site.siteName,
      site.siteShortName,
      ...site.metadataKeywords.map((keyword) => formatSiteText(keyword, site)),
    ],
    openGraph: {
      title: site.siteName,
      description: site.tagline,
      url: siteUrl,
      siteName: site.siteName,
      locale: "en_US",
      type: "website",
      images: [{ url: site.bannerUrl, width: 480, height: 270, alt: `${site.siteName} banner` }],
    },
    twitter: {
      card: "summary_large_image",
      title: site.siteName,
      description: site.tagline,
      images: [site.bannerUrl],
    },
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get(THEME_COOKIE)?.value;
  const initialTheme = isTheme(cookieTheme) ? cookieTheme : DEFAULT_THEME;
  const site = await getSiteConfig();

  return (
    <html
      lang="en"
      className={bodyFont.variable}
      data-theme={initialTheme}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider initialTheme={initialTheme}>
          <SiteConfigProvider value={site}>
            {children}
            <ContextMenu />
          </SiteConfigProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
