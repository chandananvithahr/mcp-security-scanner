import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing — MCP Audit",
  description:
    "Simple, transparent pricing for MCP security scanning. Start free, upgrade when you need continuous monitoring.",
};

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "/forever",
    description: "Prove the value before you commit.",
    cta: "Start Free Scan",
    ctaHref: "/",
    highlight: false,
    badge: null,
    features: [
      "1 scan",
      "8 OWASP MCP Top 10 checks",
      "PDF security report",
      "No account required",
      "Results in ~30 seconds",
    ],
  },
  {
    name: "Pro",
    price: "$299",
    period: "/month",
    description: "For teams shipping MCP servers to production.",
    cta: "Start Monitoring",
    ctaHref: "mailto:hello@mcp-audit.com?subject=Pro%20Plan",
    highlight: true,
    badge: "MOST POPULAR",
    features: [
      "Unlimited scans",
      "Continuous monitoring",
      "Re-scan every 24 hours",
      "Slack alerts on new issues",
      "PDF reports",
      "Email notifications",
      "Priority support",
    ],
  },
  {
    name: "Enterprise",
    price: "$999",
    period: "/month",
    description: "For security-first organizations with strict compliance needs.",
    cta: "Contact Sales",
    ctaHref: "mailto:hello@mcp-audit.com?subject=Enterprise%20Plan",
    highlight: false,
    badge: null,
    features: [
      "Everything in Pro",
      "Custom security checks",
      "CI/CD integration",
      "99.9% uptime SLA",
      "Dedicated support engineer",
      "EU AI Act compliance report",
      "SOC 2 evidence package",
    ],
  },
] as const;

const FAQ = [
  {
    q: "What exactly does a scan check?",
    a: "Every scan runs 8 automated checks against the OWASP MCP Top 10: transport security (HTTPS enforcement), authentication, CORS policy, PII exposure in tool responses, audit trail headers, prompt injection / tool poisoning, secret exposure via debug endpoints, and rate limiting.",
  },
  {
    q: "Is my MCP server data stored?",
    a: "Scan results are stored for 30 days so you can retrieve your PDF report. We do not store the contents of tool responses beyond what is needed to compute the security score.",
  },
  {
    q: "How does continuous monitoring work?",
    a: "On Pro and Enterprise plans we re-scan your registered MCP server every 24 hours. If a check that previously passed now fails, you receive a Slack message and email within minutes.",
  },
  {
    q: "Can I cancel at any time?",
    a: "Yes. Pro and Enterprise plans are month-to-month with no lock-in. Cancel any time from your dashboard and you will not be charged again.",
  },
  {
    q: "What is CI/CD integration?",
    a: "Enterprise customers get a REST API key and a GitHub Action that runs MCP security checks in your pull request pipeline and blocks merges if critical issues are found.",
  },
] as const;

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

function CheckIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0 text-[#00ff88]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function NavBar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <a href="/" className="flex items-center gap-2">
          <div className="h-6 w-6 rounded bg-[#00ff88] flex items-center justify-center">
            <span className="text-slate-950 text-xs font-black">M</span>
          </div>
          <span className="font-bold text-white tracking-tight">MCP Audit</span>
        </a>
        <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
          <a href="/#checks" className="hover:text-white transition-colors">
            What We Check
          </a>
          <a href="/pricing" className="text-white">
            Pricing
          </a>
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
          href="/"
          className="rounded-md bg-[#00ff88] px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-[#00cc6e] transition-colors"
        >
          Run Free Scan
        </a>
      </div>
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0f172a]">
      <NavBar />

      <main className="pt-24">
        {/* ── Hero ──────────────────────────────────────────────────────────── */}
        <section className="px-6 py-20 text-center">
          <div className="mb-4 inline-block rounded-full border border-[#00ff88]/30 bg-[#00ff88]/10 px-3 py-1 text-xs font-medium text-[#00ff88]">
            PRICING
          </div>
          <h1 className="mx-auto max-w-2xl text-5xl font-black leading-tight tracking-tight text-white sm:text-6xl">
            Simple, transparent pricing
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-slate-400">
            Start with one free scan to see exactly what we find. Upgrade to Pro when you need
            continuous monitoring and alerts.
          </p>
        </section>

        {/* ── Pricing cards ─────────────────────────────────────────────────── */}
        <section className="px-6 pb-20">
          <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-xl p-6 ${
                  plan.highlight
                    ? "border-2 border-[#00ff88] bg-slate-900"
                    : "border border-slate-700 bg-slate-900"
                }`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#00ff88] px-3 py-1 text-xs font-bold text-slate-950">
                    {plan.badge}
                  </div>
                )}

                <div className="mb-5">
                  <div className="text-lg font-bold text-white">{plan.name}</div>
                  <div className="mt-1 text-4xl font-black text-white">
                    {plan.price}
                    <span className="text-sm font-normal text-slate-400">{plan.period}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">{plan.description}</p>
                </div>

                <ul className="mb-6 space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckIcon />
                      {feature}
                    </li>
                  ))}
                </ul>

                <a
                  href={plan.ctaHref}
                  className={`block w-full rounded-md py-2.5 text-center text-sm font-bold transition-colors ${
                    plan.highlight
                      ? "bg-[#00ff88] text-slate-950 hover:bg-[#00cc6e]"
                      : plan.name === "Free"
                      ? "border border-[#00ff88] text-[#00ff88] hover:bg-[#00ff88]/10"
                      : "border border-slate-600 text-slate-300 hover:border-slate-500 hover:text-white"
                  }`}
                >
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* ── Feature comparison callout ─────────────────────────────────────── */}
        <section className="border-y border-slate-800 bg-slate-950 px-6 py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="mb-4 text-3xl font-black text-white">Why teams choose Pro</h2>
            <p className="mb-10 text-slate-400">
              A one-time scan tells you where you stand today. Continuous monitoring catches the
              vulnerability introduced in your 11pm deployment before your users do.
            </p>
            <div className="grid gap-6 sm:grid-cols-3 text-left">
              {[
                {
                  title: "Real-time alerts",
                  body: "Slack and email notifications the moment a check flips from PASS to FAIL — before your customers notice.",
                },
                {
                  title: "Daily re-scans",
                  body: "Your security posture changes every time you deploy. We check every 24 hours so your score is never stale.",
                },
                {
                  title: "PDF for your CISO",
                  body: "Every scan produces a branded PDF report your security team can approve and file for SOC 2 evidence.",
                },
              ].map((item) => (
                <div key={item.title} className="rounded-lg border border-slate-800 bg-slate-900 p-5">
                  <div className="mb-2 flex items-center gap-2">
                    <CheckIcon />
                    <span className="font-semibold text-white">{item.title}</span>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ ────────────────────────────────────────────────────────────── */}
        <section className="px-6 py-20">
          <div className="mx-auto max-w-2xl">
            <h2 className="mb-10 text-center text-3xl font-black text-white">
              Frequently asked questions
            </h2>
            <div className="space-y-6">
              {FAQ.map((item) => (
                <div key={item.q} className="rounded-lg border border-slate-800 bg-slate-900 p-5">
                  <h3 className="mb-2 font-semibold text-white">{item.q}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ──────────────────────────────────────────────────────── */}
        <section className="border-t border-slate-800 bg-slate-950 px-6 py-20 text-center">
          <h2 className="mb-4 text-3xl font-black text-white">
            Ready to find your vulnerabilities?
          </h2>
          <p className="mx-auto mb-8 max-w-md text-slate-400">
            Run your first scan free — no account, no credit card. See your security score in 30
            seconds.
          </p>
          <a
            href="/"
            className="inline-block rounded-md bg-[#00ff88] px-8 py-3 text-sm font-bold text-slate-950 hover:bg-[#00cc6e] transition-colors"
          >
            Start Free Scan
          </a>
        </section>
      </main>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-800 bg-slate-950 py-10 px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded bg-[#00ff88] flex items-center justify-center">
              <span className="text-slate-950 text-xs font-black">M</span>
            </div>
            <span className="text-sm font-bold text-white">MCP Audit</span>
          </div>
          <p className="text-center text-xs text-slate-500">
            OWASP MCP Top 10 automated scanner. Not affiliated with OWASP Foundation or Anthropic.
          </p>
          <p className="text-xs text-slate-600">mcp-audit.com</p>
        </div>
      </footer>
    </div>
  );
}
