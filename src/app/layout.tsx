import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/unbounded/700.css";
import "@/styles/tokens.css";
import "@/styles/globals.css";
import { publicSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(publicSiteUrl()),
  title: { default: "recompiled — Your year, recompiled.", template: "%s · recompiled" },
  description: "Sua retrospectiva do ano em código, em formato de stories.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0d1117",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
