import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { ThemeProvider } from "@/components/theme-provider";

const sourceSans = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VisualStudy",
  description:
    "VisualStudy turns textbook chapters into memorable visual learning experiences designed for recall and reconstruction.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sourceSans.variable} ${sourceSerif.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-slate-900">
        <ThemeProvider>
          <div className="min-h-screen">
            <MobileNav />
            <div className="mx-auto flex w-full max-w-7xl">
              <Sidebar />
              <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</main>
            </div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
