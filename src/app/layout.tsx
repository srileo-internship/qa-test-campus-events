import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Your project",
  description: "A Srileo internship Full-Stack project.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <header className="site-header">
          <p className="site-name">Your project</p>
        </header>
        {children}
        <footer className="site-footer">
          <p>Built during the Srileo internship.</p>
        </footer>
      </body>
    </html>
  );
}
