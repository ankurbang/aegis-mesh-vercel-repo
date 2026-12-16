import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AegisMesh — Zero-Trust Distributed AI Agent Architecture",
  description: "Security-by-design multi-agent mesh with Ed25519 DIDs, Dynamic Trust, Policy Enforcement, and Groq LLM execution.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 antialiased min-h-screen">{children}</body>
    </html>
  );
}
