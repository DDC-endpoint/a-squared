import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Poppins } from "next/font/google";
import Nav from "@/components/Nav";
import Reticle from "@/components/Reticle";
import SmoothScroll from "@/components/SmoothScroll";
import ProjectTransitionProvider from "@/components/ProjectTransition";
import "./globals.css";

const adomania = localFont({
  src: [
    { path: "../fonts/adomania-light.otf", weight: "300", style: "normal" },
    { path: "../fonts/adomania.otf", weight: "400", style: "normal" },
    { path: "../fonts/adomania-lightitalic.otf", weight: "300", style: "italic" },
    { path: "../fonts/adomania-italic.otf", weight: "400", style: "italic" },
  ],
  variable: "--font-adomania",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "asquared | Brand films, stills and post", template: "%s | asquared" },
  description: "asquared makes brand films, campaign photography and post, from treatment to final grade.",
};

export const viewport: Viewport = { themeColor: "#050505" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${adomania.variable} ${poppins.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <div className="grain" aria-hidden="true" />
        <SmoothScroll />
        <ProjectTransitionProvider>
          <Nav />
          {children}
        </ProjectTransitionProvider>
        <Reticle />
      </body>
    </html>
  );
}
