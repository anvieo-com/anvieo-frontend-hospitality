import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import LayoutProvider from "@/components/LayoutProvider";
import { PermissionProvider } from "@/components/PermissionProvider";
import AppShell from "@/components/AppShell";
import { NotificationProvider } from "@/components/NotificationProvider";
import { BadgeProvider } from "@/components/BadgeProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { ThemeProvider } from "@/components/ThemeProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "ANVIEO ERP — ERP & AI dalam Satu Platform, Kendali Penuh Bisnis Anda",
  description: "Platform Cloud ERP & AI Modular untuk UMKM, Startup, dan Korporasi Indonesia. Kelola HR, Keuangan, Inventory, POS Kasir, dan E-Commerce dalam satu platform terintegrasi.",
  icons: {
    icon: [
      { url: '/anvieo.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/anvieo.png' },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){
              try {
                var t = localStorage.getItem('anvieo_theme');
                if (t === 'dark') {
                  document.documentElement.setAttribute('data-theme', 'dark');
                  document.documentElement.classList.add('dark');
                }
              } catch(e) {}
            })();`,
          }}
        />
      </head>
      <body className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
        <ThemeProvider>
          <LayoutProvider>
            <PermissionProvider>
              <NotificationProvider>
                <BadgeProvider>
                  <ToastProvider>
                    <AppShell>
                      {children}
                    </AppShell>
                  </ToastProvider>
                </BadgeProvider>
              </NotificationProvider>
            </PermissionProvider>
          </LayoutProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
