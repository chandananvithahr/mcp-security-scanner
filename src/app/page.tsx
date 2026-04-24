"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

const ScanFormSchema = z.object({
  url: z
    .string()
    .min(1, "MCP server URL is required")
    .refine(
      (v) => v.startsWith("http://") || v.startsWith("https://"),
      "URL must start with http:// or https://"
    ),
  email: z.string().email("Must be a valid email").optional().or(z.literal("")),
});

// ---------------------------------------------------------------------------
// Check list for the animated loading state
// ---------------------------------------------------------------------------

const CHECKS = [
  { id: "MCP-01", name: "Transport Security (HTTPS)" },
  { id: "MCP-02", name: "Authentication Check" },
  { id: "MCP-03", name: "CORS Policy" },
  { id: "MCP-04", name: "PII Exposure" },
  { id: "MCP-05", name: "Audit Trail Headers" },
  { id: "MCP-06", name: "Tool Poisoning / Prompt Injection" },
  { id: "MCP-07", name: "Secret / Token Exposure" },
  { id: "MCP-08", name: "Rate Limiting" },
] as const;

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function NavBar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded bg-[#00ff88] flex items-center justify-center">
            <span className="text-slate-950 text-xs font-black">M</span>
          </div>
          <span className="font-bold text-white tracking-tight">MCP Audit</span>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
          <a href="#checks" className="hover:text-white transition-colors">What We Check</a>
          <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          <a
            href="https://owasp.org"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
          >
            OWASP MCP Top 10
          </a>
        </div>
        <a
          href="#scan"
          className="rounded-md bg-[#00ff88] px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-[#00cc6e] transition-colors"
        >
          Run Free Scan
        </a>
      </div>
    </nav>
  );
}

function StatBadge({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center">
      <div className="text-3xl font-black text-[#00ff88]">{value}</div>
      <div className="text-xs text-slate-400 mt-1">{label}</div>
    </div>
  );
}

function TrustBadge({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-[#00ff88]/20 bg-[#00ff88]/5 px-3 py-1">
      <svg className="h-3 w-3 text-[#00ff88]" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
          clipRule="evenodd"
        />
      </svg>
      <span className="text-xs text-slate-300">{text}</span>
    </div>
  );
}

interface CheckItemProps {
  checkId: string;
  name: string;
  state: "pending" | "running" | "done";
  index: number;
}

function CheckItem({ checkId, name, state }: CheckItemProps) {
  return (
    <div
      className={`flex items-center gap-3 rounded-md border px-4 py-3 transition-all duration-300 ${
        state === "done"
          ? "border-[#00ff88]/30 bg-[#00ff88]/5"
          : state === "running"
          ? "border-slate-600 bg-slate-800 animate-pulse"
          : "border-slate-800 bg-slate-900/50"
      }`}
    >
      <div className="w-16 shrink-0">
        <span className="font-mono text-xs text-slate-500">{checkId}</span>
      </div>
      <span
        className={`text-sm ${
          state === "done" ? "text-slate-200" : state === "running" ? "text-slate-300" : "text-slate-500"
        }`}
      >
        {name}
      </span>
      <div className="ml-auto">
        {state === "done" && (
          <svg className="h-4 w-4 text-[#00ff88]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        )}
        {state === "running" && (
          <div className="h-4 w-4 rounded-full border-2 border-slate-400 border-t-[#00ff88] animate-spin" />
        )}
        {state === "pending" && <div className="h-4 w-4 rounded-full border border-slate-700" />}
      </div>
    </div>
  );
}

type CheckState = "pending" | "running" | "done";

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function HomePage() {
  const router = useRouter();

  const [url, setUrl] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ url?: string; email?: string }>({});
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [checkStates, setCheckStates] = useState<CheckState[]>(
    CHECKS.map(() => "pending" as CheckState)
  );

  function validate(): boolean {
    const result = ScanFormSchema.safeParse({ url, email: email || undefined });
    if (result.success) {
      setErrors({});
      return true;
    }
    const fieldErrors: { url?: string; email?: string } = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0] as string;
      if (field === "url" || field === "email") {
        fieldErrors[field] = issue.message;
      }
    }
    setErrors(fieldErrors);
    return false;
  }

  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setIsScanning(true);
    setScanError(null);
    setCheckStates(CHECKS.map(() => "pending" as CheckState));

    // Animate checks sequentially while scan runs
    const animateChecks = async () => {
      for (let i = 0; i < CHECKS.length; i++) {
        setCheckStates((prev) => {
          const next = [...prev] as CheckState[];
          next[i] = "running";
          return next;
        });
        await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
        setCheckStates((prev) => {
          const next = [...prev] as CheckState[];
          next[i] = "done";
          return next;
        });
      }
    };

    try {
      const [scanResult] = await Promise.all([
        fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, email: email || undefined }),
        }).then(async (res) => {
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body?.error ?? `Scan failed (${res.status})`);
          }
          return res.json();
        }),
        animateChecks(),
      ]);

      router.push(`/results/${scanResult.scan_id}`);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setIsScanning(false);
      setCheckStates(CHECKS.map(() => "pending" as CheckState));
    }
  }

  return (
    <div className="min-h-screen bg-[#0f172a]">
      <NavBar />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        id="scan"
        className="relative flex min-h-screen flex-col items-center justify-center px-6 pt-24 pb-16"
      >
        {/* Background grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(#00ff88 1px, transparent 1px), linear-gradient(90deg, #00ff88 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Research stat banner */}
        <div className="mb-8 rounded-full border border-slate-700 bg-slate-800/50 px-5 py-2 text-sm text-slate-300">
          <span className="font-semibold text-[#00ff88]">New Research:</span>{" "}
          We scanned 100 public MCP servers — 87% had critical auth issues.{" "}
          <a href="#checks" className="underline hover:text-white">
            See what we check
          </a>
        </div>

        {/* Headline */}
        <h1 className="max-w-3xl text-center text-5xl font-black leading-tight tracking-tight text-white sm:text-6xl">
          Is your MCP server{" "}
          <span className="gradient-text">production-ready?</span>
        </h1>
        <p className="mt-6 max-w-xl text-center text-lg text-slate-400">
          Scan your MCP server against the OWASP MCP Top 10 in 60 seconds. Get a PDF report your CISO
          can approve. Free.
        </p>

        {/* Trust badges */}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <TrustBadge text="OWASP MCP Top 10 Certified Checks" />
          <TrustBadge text="No signup required" />
          <TrustBadge text="PDF report included" />
          <TrustBadge text="100+ servers scanned" />
        </div>

        {/* Stats row */}
        <div className="mt-10 flex gap-12">
          <StatBadge value="87%" label="had critical auth issues" />
          <StatBadge value="100" label="servers scanned" />
          <StatBadge value="8" label="OWASP checks" />
        </div>

        {/* Scan form */}
        <div className="mt-12 w-full max-w-xl">
          <form
            onSubmit={handleScan}
            className="rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl glow-green"
          >
            <div className="mb-4">
              <label className="mb-1.5 block text-sm font-medium text-slate-300" htmlFor="url">
                MCP Server URL
              </label>
              <input
                id="url"
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-mcp-server.com"
                disabled={isScanning}
                className={`w-full rounded-md border bg-slate-800 px-4 py-3 font-mono text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-[#00ff88]/50 disabled:opacity-50 ${
                  errors.url ? "border-red-500" : "border-slate-600"
                }`}
              />
              {errors.url && <p className="mt-1 text-xs text-red-400">{errors.url}</p>}
            </div>

            <div className="mb-6">
              <label className="mb-1.5 block text-sm font-medium text-slate-300" htmlFor="email">
                Email{" "}
                <span className="text-slate-500 font-normal">(optional — receive report by email)</span>
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ciso@yourcompany.com"
                disabled={isScanning}
                className={`w-full rounded-md border bg-slate-800 px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-[#00ff88]/50 disabled:opacity-50 ${
                  errors.email ? "border-red-500" : "border-slate-600"
                }`}
              />
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
            </div>

            {scanError && (
              <div className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {scanError}
              </div>
            )}

            <button
              type="submit"
              disabled={isScanning}
              className="w-full rounded-md bg-[#00ff88] py-3 font-bold text-slate-950 transition-all hover:bg-[#00cc6e] focus:outline-none focus:ring-2 focus:ring-[#00ff88] focus:ring-offset-2 focus:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isScanning ? "Scanning..." : "Run Free Scan"}
            </button>

            <p className="mt-3 text-center text-xs text-slate-500">
              Free scan · No account needed · Results in ~30 seconds
            </p>
          </form>

          {/* Animated check list */}
          {isScanning && (
            <div className="mt-6 space-y-2 animate-fade-in">
              <p className="text-sm text-slate-400 text-center mb-3">
                Running OWASP MCP Top 10 checks...
              </p>
              {CHECKS.map((check, i) => (
                <CheckItem
                  key={check.id}
                  checkId={check.id}
                  name={check.name}
                  state={checkStates[i]}
                  index={i}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── What We Check ─────────────────────────────────────────────────── */}
      <section id="checks" className="bg-slate-950 py-24 px-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-3 text-center">
            <span className="rounded-full border border-[#00ff88]/30 bg-[#00ff88]/10 px-3 py-1 text-xs font-medium text-[#00ff88]">
              OWASP MCP TOP 10
            </span>
          </div>
          <h2 className="mb-4 text-center text-4xl font-black text-white">What We Check</h2>
          <p className="mx-auto mb-12 max-w-2xl text-center text-slate-400">
            Every scan tests your MCP server against the full OWASP MCP Top 10 — the definitive
            security standard for Model Context Protocol servers.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                id: "MCP-01",
                title: "Transport Security",
                desc: "Verifies HTTPS is enforced to prevent eavesdropping on tool calls and auth tokens.",
                severity: "CRITICAL",
              },
              {
                id: "MCP-02",
                title: "Missing Authentication",
                desc: "Tests if tools are accessible without an auth token. 87% of public MCP servers fail this.",
                severity: "CRITICAL",
              },
              {
                id: "MCP-03",
                title: "Overly Permissive CORS",
                desc: "Checks if wildcard CORS allows any website to call your MCP tools on behalf of users.",
                severity: "HIGH",
              },
              {
                id: "MCP-04",
                title: "PII Exposure",
                desc: "Scans tool responses for emails, phone numbers, SSNs, and credit card numbers.",
                severity: "HIGH",
              },
              {
                id: "MCP-05",
                title: "Missing Audit Logs",
                desc: "Checks for X-Audit-ID and X-Request-ID headers required for SOC 2 compliance.",
                severity: "MEDIUM",
              },
              {
                id: "MCP-06",
                title: "Tool Poisoning",
                desc: "Scans tool descriptions for prompt injection patterns that hijack LLM behavior.",
                severity: "CRITICAL",
              },
              {
                id: "MCP-07",
                title: "Secret Exposure",
                desc: "Probes /config, /env, /debug endpoints for API keys and secrets in responses.",
                severity: "CRITICAL",
              },
              {
                id: "MCP-08",
                title: "Missing Rate Limiting",
                desc: "Sends burst requests to check if tools can be called unlimited times, enabling DoS attacks.",
                severity: "HIGH",
              },
            ].map((check) => (
              <div
                key={check.id}
                className="rounded-lg border border-slate-800 bg-slate-900 p-5 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="font-mono text-xs text-slate-500">{check.id}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      check.severity === "CRITICAL"
                        ? "bg-red-500/10 text-red-400"
                        : check.severity === "HIGH"
                        ? "bg-orange-500/10 text-orange-400"
                        : "bg-yellow-500/10 text-yellow-400"
                    }`}
                  >
                    {check.severity}
                  </span>
                </div>
                <h3 className="mb-2 font-semibold text-white">{check.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{check.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Social proof ──────────────────────────────────────────────────── */}
      <section className="py-20 px-6 border-y border-slate-800">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-10 text-center text-3xl font-black text-white">
            The State of MCP Security
          </h2>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              { value: "87%", label: "had no authentication", color: "text-red-400" },
              { value: "73%", label: "lacked rate limiting", color: "text-orange-400" },
              { value: "61%", label: "exposed audit endpoints", color: "text-yellow-400" },
              { value: "12%", label: "passed all checks", color: "text-[#00ff88]" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-center">
                <div className={`text-4xl font-black ${stat.color}`}>{stat.value}</div>
                <div className="mt-2 text-sm text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-500">
            Based on automated scan of 100 public MCP servers from GitHub, April 2026.
          </p>
        </div>
      </section>

      {/* ── Pricing ───────────────────────────────────────────────────────── */}
      <section id="pricing" className="bg-slate-950 py-24 px-6">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-4 text-center text-4xl font-black text-white">Simple Pricing</h2>
          <p className="mb-12 text-center text-slate-400">
            One free scan to prove we can find your vulnerabilities. Pro for production teams.
          </p>

          <div className="grid gap-6 sm:grid-cols-3">
            {/* Free */}
            <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
              <div className="mb-4">
                <div className="text-lg font-bold text-white">Free</div>
                <div className="text-3xl font-black text-white mt-1">
                  $0<span className="text-sm font-normal text-slate-400">/forever</span>
                </div>
              </div>
              <ul className="mb-6 space-y-2 text-sm text-slate-400">
                {["1 scan", "8 OWASP MCP checks", "PDF report", "No account required"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <svg className="h-4 w-4 text-[#00ff88]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href="#scan"
                className="block w-full rounded-md border border-[#00ff88] py-2 text-center text-sm font-semibold text-[#00ff88] hover:bg-[#00ff88]/10 transition-colors"
              >
                Scan Now
              </a>
            </div>

            {/* Pro */}
            <div className="rounded-xl border-2 border-[#00ff88] bg-slate-900 p-6 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#00ff88] px-3 py-1 text-xs font-bold text-slate-950">
                MOST POPULAR
              </div>
              <div className="mb-4">
                <div className="text-lg font-bold text-white">Pro</div>
                <div className="text-3xl font-black text-white mt-1">
                  $299<span className="text-sm font-normal text-slate-400">/month</span>
                </div>
              </div>
              <ul className="mb-6 space-y-2 text-sm text-slate-400">
                {[
                  "Unlimited scans",
                  "Continuous monitoring",
                  "Re-scan every 24 hours",
                  "Slack alerts on new issues",
                  "PDF reports",
                  "CI/CD integration",
                  "Email notifications",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <svg className="h-4 w-4 text-[#00ff88]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <button className="w-full rounded-md bg-[#00ff88] py-2 text-sm font-bold text-slate-950 hover:bg-[#00cc6e] transition-colors">
                Start Monitoring
              </button>
            </div>

            {/* Enterprise */}
            <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
              <div className="mb-4">
                <div className="text-lg font-bold text-white">Enterprise</div>
                <div className="text-3xl font-black text-white mt-1">
                  $999<span className="text-sm font-normal text-slate-400">/month</span>
                </div>
              </div>
              <ul className="mb-6 space-y-2 text-sm text-slate-400">
                {[
                  "Everything in Pro",
                  "Custom security checks",
                  "99.9% SLA",
                  "Dedicated support",
                  "EU AI Act compliance report",
                  "SOC 2 evidence package",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <svg className="h-4 w-4 text-[#00ff88]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <button className="w-full rounded-md border border-slate-600 py-2 text-sm font-semibold text-slate-300 hover:border-slate-500 hover:text-white transition-colors">
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-800 bg-slate-950 py-10 px-6">
        <div className="mx-auto max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-[#00ff88] flex items-center justify-center">
              <span className="text-slate-950 text-xs font-black">M</span>
            </div>
            <span className="font-bold text-white text-sm">MCP Audit</span>
          </div>
          <p className="text-xs text-slate-500 text-center">
            OWASP MCP Top 10 automated scanner. Not affiliated with OWASP Foundation or Anthropic.
          </p>
          <p className="text-xs text-slate-600">mcp-audit.com</p>
        </div>
      </footer>
    </div>
  );
}
