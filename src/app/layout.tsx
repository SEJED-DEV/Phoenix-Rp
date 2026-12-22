import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import "@/lib/shake404/shake404.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ContextMenu } from "@/components/ContextMenu";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { PwaClient } from "@/components/PwaClient";
import { ClientErrorMonitor } from "@/components/ClientErrorMonitor";
import { SiteChrome } from "@/components/SiteChrome";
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
  const icon = `/icon?v=${encodeURIComponent(site.logoUrl || site.faviconUrl || "default")}`;
  return {
    metadataBase: siteUrl,
    title: {
      default: `${site.siteName} - ${formatSiteText(site.metadataTitleSuffix, site)}`,
      template: `%s | ${site.siteName}`,
    },
    description: `${formatSiteText(site.metadataDescriptionPrefix, site)} ${site.tagline}`,
    applicationName: site.siteName,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: site.siteShortName || site.siteName,
    },
    icons: {
      icon,
      shortcut: icon,
      apple: "/icons/apple-touch-icon.png",
    },
    keywords: site.metadataKeywords,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: `${site.siteName} - ${formatSiteText(site.metadataTitleSuffix, site)}`,
      description: `${formatSiteText(site.metadataDescriptionPrefix, site)} ${site.tagline}`,
      url: siteUrl ?? "/",
      siteName: site.siteName,
      locale: site.locale,
      type: "website",
      images: [{ url: site.bannerUrl }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${site.siteName} - ${formatSiteText(site.metadataTitleSuffix, site)}`,
      description: `${formatSiteText(site.metadataDescriptionPrefix, site)} ${site.tagline}`,
      images: [site.bannerUrl],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get(THEME_COOKIE)?.value;
  const initialTheme = isTheme(cookieTheme) ? cookieTheme : DEFAULT_THEME;
  const site = await getSiteConfig();
  const siteUrl = validSiteUrl(site.siteUrl)?.toString();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.siteName,
    url: siteUrl,
    logo: site.logoUrl,
    description: `${formatSiteText(site.metadataDescriptionPrefix, site)} ${site.tagline}`,
    sameAs: [site.discordUrl],
  };

  return (
    <html lang="en" suppressHydrationWarning data-theme={initialTheme}>
      <body className={`${bodyFont.variable} antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <SiteConfigProvider value={site}>
          <ThemeProvider initialTheme={initialTheme}>
            <PwaClient />
            <ClientErrorMonitor />
            <ContextMenu />
            <SiteChrome>{children}</SiteChrome>
          </ThemeProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
}

