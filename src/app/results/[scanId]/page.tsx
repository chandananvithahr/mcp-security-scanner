"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type CheckStatus = "PASS" | "FAIL" | "WARN" | "ERROR";
type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";

interface CheckResult {
  name: string;
  check_id: string;
  status: CheckStatus;
  severity: Severity;
  detail: string;
  remediation: string;
}

interface ScanResult {
  scan_id: string;
  url: string;
  email: string | null;
  timestamp: string;
  overall_score: number;
  checks: CheckResult[];
  summary: string;
  total_checks: number;
  passed: number;
  failed: number;
  warned: number;
  errors: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STATUS_STYLES: Record<CheckStatus, string> = {
  PASS: "bg-green-500/15 text-green-400 border-green-500/30",
  FAIL: "bg-red-500/15 text-red-400 border-red-500/30",
  WARN: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  ERROR: "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

const SEVERITY_STYLES: Record<Severity, string> = {
  CRITICAL: "text-red-400",
  HIGH: "text-orange-400",
  MEDIUM: "text-yellow-400",
  LOW: "text-green-400",
  INFO: "text-slate-400",
};

function scoreColor(score: number): string {
  if (score >= 80) return "#00ff88";
  if (score >= 50) return "#eab308";
  return "#ef4444";
}

function scoreLabel(score: number): string {
  if (score >= 90) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 50) return "Needs Improvement";
  return "Critical Risk";
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ScoreRing({ score }: { score: number }) {
  const color = scoreColor(score);
  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center">
      <svg className="h-40 w-40 -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="#1e293b" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-4xl font-black" style={{ color }}>
          {score}
        </span>
        <span className="text-xs text-slate-400">/ 100</span>
      </div>
    </div>
  );
}

function CheckRow({ check }: { check: CheckResult }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-4 px-4 py-3 text-left hover:bg-slate-800/50 transition-colors"
      >
        <span className="font-mono text-xs text-slate-500 w-16 shrink-0">{check.check_id}</span>
        <span className="flex-1 text-sm font-medium text-slate-200">{check.name}</span>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[check.status]}`}
        >
          {check.status}
        </span>
        <span className={`text-xs font-medium ${SEVERITY_STYLES[check.severity]} w-16 text-right`}>
          {check.severity}
        </span>
        <svg
          className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {expanded && (
        <div className="border-t border-slate-800 px-4 py-4 space-y-3">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Finding
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{check.detail}</p>
          </div>
          {check.status !== "PASS" && (
            <div>
              <div className="text-xs font-semibold text-[#00ff88] uppercase tracking-wider mb-1">
                Remediation
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">{check.remediation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function ResultsPage() {
  const params = useParams();
  const scanId = params.scanId as string;

  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!scanId) return;

    async function fetchResult() {
      try {
        const res = await fetch(`/api/scan?scanId=${encodeURIComponent(scanId)}`);
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error ?? `Failed to load scan (${res.status})`);
        }
        const data = await res.json();
        setResult(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load scan results.");
      } finally {
        setLoading(false);
      }
    }

    fetchResult();
  }, [scanId]);

  async function handleDownloadPdf() {
    if (!result) return;
    setDownloading(true);
    try {
      const res = await fetch(`/api/report/${encodeURIComponent(result.scan_id)}`, {
        method: "GET",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error ?? "PDF generation failed");
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `mcp-scan-${result.scan_id.slice(0, 8)}.pdf`;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      alert(err instanceof Error ? err.message : "PDF download failed");
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="h-12 w-12 rounded-full border-2 border-slate-700 border-t-[#00ff88] animate-spin mx-auto" />
          <p className="text-slate-400">Loading scan results...</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center px-6">
        <div className="max-w-md text-center space-y-4">
          <div className="text-5xl">⚠</div>
          <h1 className="text-2xl font-bold text-white">Scan Not Found</h1>
          <p className="text-slate-400">{error ?? "This scan result does not exist or has expired."}</p>
          <a
            href="/"
            className="inline-block rounded-md bg-[#00ff88] px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#00cc6e] transition-colors"
          >
            Run New Scan
          </a>
        </div>
      </div>
    );
  }

  const failedChecks = result.checks.filter((c) => c.status === "FAIL");
  const warnedChecks = result.checks.filter((c) => c.status === "WARN");
  const passedChecks = result.checks.filter((c) => c.status === "PASS");

  return (
    <div className="min-h-screen bg-[#0f172a]">
      {/* Top bar */}
      <nav className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <a href="/" className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-[#00ff88] flex items-center justify-center">
              <span className="text-slate-950 text-xs font-black">M</span>
            </div>
            <span className="font-bold text-white tracking-tight">MCP Audit</span>
          </a>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="flex items-center gap-2 rounded-md border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors disabled:opacity-50"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              {downloading ? "Generating PDF..." : "Download PDF Report"}
            </button>
            <a
              href="/"
              className="rounded-md bg-[#00ff88] px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-[#00cc6e] transition-colors"
            >
              New Scan
            </a>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-6 py-12">
        {/* Header */}
        <div className="mb-10">
          <div className="mb-2 flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500">Scan ID: {result.scan_id}</span>
            <span className="text-slate-700">·</span>
            <span className="text-xs text-slate-500">
              {new Date(result.timestamp).toLocaleString()}
            </span>
          </div>
          <h1 className="text-3xl font-black text-white mb-1">Security Scan Results</h1>
          <p className="font-mono text-sm text-slate-400">{result.url}</p>
        </div>

        {/* Score + stats */}
        <div className="mb-8 rounded-xl border border-slate-700 bg-slate-900 p-6">
          <div className="flex flex-col sm:flex-row items-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <ScoreRing score={result.overall_score} />
              <span
                className="text-sm font-semibold"
                style={{ color: scoreColor(result.overall_score) }}
              >
                {scoreLabel(result.overall_score)}
              </span>
            </div>

            <div className="flex-1">
              <p className="text-slate-300 text-sm leading-relaxed mb-4">{result.summary}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Total Checks", value: result.total_checks, color: "text-slate-300" },
                  { label: "Passed", value: result.passed, color: "text-green-400" },
                  { label: "Failed", value: result.failed, color: "text-red-400" },
                  { label: "Warnings", value: result.warned, color: "text-yellow-400" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="rounded-lg bg-slate-800 p-3 text-center">
                    <div className={`text-2xl font-black ${color}`}>{value}</div>
                    <div className="text-xs text-slate-500 mt-1">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Checks list */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Security Checks</h2>
          <div className="space-y-2">
            {/* Failed first */}
            {failedChecks.map((check) => (
              <CheckRow key={check.check_id} check={check} />
            ))}
            {warnedChecks.map((check) => (
              <CheckRow key={check.check_id} check={check} />
            ))}
            {passedChecks.map((check) => (
              <CheckRow key={check.check_id} check={check} />
            ))}
          </div>
        </div>

        {/* CTA — continuous monitoring */}
        {(result.failed > 0 || result.warned > 0) && (
          <div className="rounded-xl border border-[#00ff88]/20 bg-[#00ff88]/5 p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex-1">
                <h3 className="font-bold text-white mb-1">
                  Set up continuous monitoring
                </h3>
                <p className="text-sm text-slate-400">
                  Get alerted immediately when new vulnerabilities are detected. Re-scan every 24 hours
                  with Slack notifications. $299/month.
                </p>
              </div>
              <a
                href="/#pricing"
                className="shrink-0 rounded-md bg-[#00ff88] px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#00cc6e] transition-colors"
              >
                Start Monitoring
              </a>
            </div>
          </div>
        )}

        {result.failed === 0 && result.warned === 0 && (
          <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-6 text-center">
            <div className="text-3xl mb-2">✓</div>
            <h3 className="font-bold text-white mb-1">All checks passed!</h3>
            <p className="text-sm text-slate-400">
              Your MCP server passed all automated OWASP MCP Top 10 checks. Set up continuous monitoring
              to stay ahead of new vulnerabilities.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
