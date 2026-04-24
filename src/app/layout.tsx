import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MCP Audit — OWASP MCP Top 10 Security Scanner",
  description:
    "Scan your MCP server for OWASP MCP Top 10 security vulnerabilities in 60 seconds. Free report. No signup required.",
  keywords: ["MCP security", "OWASP MCP Top 10", "Model Context Protocol", "MCP scanner", "AI security"],
  openGraph: {
    title: "MCP Audit — Is Your MCP Server Production-Ready?",
    description: "We scanned 100 public MCP servers — 87% had critical auth issues. Scan yours free.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
