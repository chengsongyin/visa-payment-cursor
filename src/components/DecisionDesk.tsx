"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ACTION_LABEL,
  CASES,
  DecisionAction,
  PaymentCase,
  TYPE_LABEL,
  formatMoney,
  formatWhen,
} from "@/lib/cases";

type Filter = "all" | PaymentCase["type"] | "open";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "open", label: "Open queue" },
  { id: "all", label: "All cases" },
  { id: "dispute", label: "Disputes" },
  { id: "fraud", label: "Fraud" },
  { id: "auth_exception", label: "Auth" },
  { id: "merchant_risk", label: "Merchant" },
];

function priorityTone(p: PaymentCase["priority"]) {
  switch (p) {
    case "critical":
      return "bg-danger/15 text-danger";
    case "high":
      return "bg-gold/20 text-gold-deep";
    case "medium":
      return "bg-cobalt/15 text-cobalt";
    default:
      return "bg-line-soft text-muted";
  }
}

function statusTone(s: PaymentCase["status"]) {
  switch (s) {
    case "ready":
      return "text-teal";
    case "analyzing":
      return "text-ai";
    case "escalated":
      return "text-gold-deep";
    case "decided":
      return "text-muted";
    default:
      return "text-ink-soft";
  }
}

export default function DecisionDesk() {
  const [cases, setCases] = useState<PaymentCase[]>(CASES);
  const [filter, setFilter] = useState<Filter>("open");
  const [selectedId, setSelectedId] = useState(CASES[0].id);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [aiRunning, setAiRunning] = useState(false);
  const [, startTransition] = useTransition();

  const selected = cases.find((c) => c.id === selectedId) ?? cases[0];

  const visible = useMemo(() => {
    return cases.filter((c) => {
      if (filter === "all") return true;
      if (filter === "open") return c.status !== "decided";
      return c.type === filter;
    });
  }, [cases, filter]);

  const stats = useMemo(() => {
    const open = cases.filter((c) => c.status !== "decided");
    const critical = open.filter((c) => c.priority === "critical").length;
    const avgConf =
      open.reduce((sum, c) => sum + c.recommendation.confidence, 0) /
      Math.max(open.length, 1);
    const slaRisk = open.filter((c) => c.slaHoursLeft < 5).length;
    return { open: open.length, critical, avgConf, slaRisk };
  }, [cases]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }

  function applyDecision(action: DecisionAction) {
    const at = new Date().toISOString();
    startTransition(() => {
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== selected.id) return c;
          return {
            ...c,
            status: action === "escalate" ? "escalated" : "decided",
            decision: {
              action,
              by: "You",
              at,
              note: note || "Decision recorded from Decision Desk.",
            },
            timeline: [
              ...c.timeline,
              {
                id: `d-${at}`,
                at,
                actor: "analyst" as const,
                label:
                  action === "escalate"
                    ? "Escalated to specialist"
                    : `Decision: ${ACTION_LABEL[action]}`,
                detail: note || undefined,
              },
            ],
          };
        }),
      );
      setNote("");
      showToast(
        action === "escalate"
          ? `${selected.id} escalated`
          : `${selected.id} decided · ${ACTION_LABEL[action]}`,
      );
    });
  }

  function rerunAi() {
    setAiRunning(true);
    window.setTimeout(() => {
      const bump = Math.min(
        0.98,
        selected.recommendation.confidence + 0.02 + Math.random() * 0.03,
      );
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== selected.id) return c;
          return {
            ...c,
            status: c.status === "analyzing" ? "ready" : c.status,
            recommendation: {
              ...c.recommendation,
              confidence: Number(bump.toFixed(2)),
            },
            timeline: [
              ...c.timeline,
              {
                id: `ai-${Date.now()}`,
                at: new Date().toISOString(),
                actor: "ai" as const,
                label: "GenAI decision pass refreshed",
                detail: `Confidence now ${(bump * 100).toFixed(0)}%`,
              },
            ],
          };
        }),
      );
      setAiRunning(false);
      showToast("AI decisioning refreshed");
    }, 1400);
  }

  const confPct = Math.round(selected.recommendation.confidence * 100);

  return (
    <div className="flex min-h-full flex-col">
      <header className="relative overflow-hidden border-b border-line/70 px-5 py-5 md:px-8">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent animate-beam"
          aria-hidden
        />
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="animate-rise">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
              Visa · Core Platforms Prototype
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-ink md:text-4xl">
              CaseForge
            </h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              Scalable case management and intelligent decisioning for
              disputes, fraud, auth exceptions, and merchant risk.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 animate-rise [animation-delay:80ms]">
            {[
              { label: "Open cases", value: String(stats.open) },
              { label: "Critical", value: String(stats.critical) },
              {
                label: "Avg AI conf.",
                value: `${Math.round(stats.avgConf * 100)}%`,
              },
              { label: "SLA at risk", value: String(stats.slaRisk) },
            ].map((s) => (
              <div
                key={s.label}
                className="min-w-[108px] rounded-md border border-line/80 bg-surface-elevated/70 px-3 py-2 backdrop-blur"
              >
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  {s.label}
                </div>
                <div className="mt-1 font-[family-name:var(--font-display)] text-xl font-semibold tabular-nums">
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 gap-4 p-4 md:p-6 lg:grid-cols-[300px_minmax(0,1fr)_340px]">
        {/* Queue */}
        <aside className="flex flex-col rounded-xl border border-line/80 bg-surface-elevated/80 shadow-[0_1px_0_rgba(7,21,37,0.04)] backdrop-blur animate-rise [animation-delay:120ms]">
          <div className="border-b border-line-soft px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold">
                Case queue
              </h2>
              <span className="font-mono text-[11px] text-muted">
                {visible.length}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                    filter === f.id
                      ? "bg-ink text-paper"
                      : "bg-paper-2/80 text-ink-soft hover:bg-paper-2"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <ul className="flex-1 overflow-y-auto p-2">
            {visible.map((c) => {
              const active = c.id === selected.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`mb-1 w-full rounded-lg border px-3 py-2.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                      active
                        ? "border-gold/60 bg-gold/10 shadow-[inset_3px_0_0_var(--gold)]"
                        : "border-transparent hover:border-line-soft hover:bg-surface"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] text-muted">
                        {c.id}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${priorityTone(c.priority)}`}
                      >
                        {c.priority}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold leading-snug">
                      {TYPE_LABEL[c.type]}
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[12px] text-ink-soft">
                      <span className="truncate">{c.merchant}</span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(c.amount, c.currency)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px]">
                      <span className={statusTone(c.status)}>
                        {c.status.replace("_", " ")}
                      </span>
                      <span className="font-mono text-muted">
                        SLA {c.slaHoursLeft.toFixed(1)}h
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Detail */}
        <section className="flex flex-col gap-4 animate-rise [animation-delay:160ms]">
          <div className="rounded-xl border border-line/80 bg-surface-elevated/85 p-5 shadow-[0_1px_0_rgba(7,21,37,0.04)] backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
                    {selected.id}
                  </h2>
                  <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[11px] text-paper">
                    {selected.reference}
                  </span>
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
                  {selected.description}
                </p>
              </div>
              <div className="text-right">
                <div className="font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums">
                  {formatMoney(selected.amount, selected.currency)}
                </div>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-muted">
                  •••• {selected.panLast4} · {selected.region}
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { k: "Type", v: TYPE_LABEL[selected.type] },
                { k: "Channel", v: selected.channel },
                { k: "Cardholder", v: selected.cardholder },
                { k: "Opened", v: formatWhen(selected.openedAt) },
              ].map((row) => (
                <div
                  key={row.k}
                  className="rounded-lg border border-line-soft bg-surface/80 px-3 py-2"
                >
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    {row.k}
                  </div>
                  <div className="mt-1 text-sm font-medium">{row.v}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {selected.signals.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-cobalt/25 bg-cobalt/8 px-2.5 py-1 text-[12px] text-cobalt"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="grid flex-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-line/80 bg-surface-elevated/85 p-5 backdrop-blur">
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold">
                Workflow timeline
              </h3>
              <ol className="mt-4 space-y-0">
                {selected.timeline.map((ev, i) => (
                  <li key={ev.id} className="relative flex gap-3 pb-4 pl-1">
                    {i < selected.timeline.length - 1 && (
                      <span
                        className="absolute left-[7px] top-3 h-[calc(100%-4px)] w-px bg-line"
                        aria-hidden
                      />
                    )}
                    <span
                      className={`relative z-10 mt-1 size-2 shrink-0 rounded-full ${
                        ev.actor === "ai"
                          ? "bg-ai"
                          : ev.actor === "analyst"
                            ? "bg-gold"
                            : "bg-ink-soft"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-medium">{ev.label}</span>
                        <span className="font-mono text-[10px] text-muted">
                          {formatWhen(ev.at)}
                        </span>
                      </div>
                      {ev.detail && (
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                          {ev.detail}
                        </p>
                      )}
                      <span className="mt-1 inline-block font-mono text-[10px] uppercase tracking-wider text-muted">
                        {ev.actor}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-line/80 bg-surface-elevated/85 p-5 backdrop-blur">
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold">
                Platform capabilities
              </h3>
              <ul className="mt-4 space-y-3">
                {[
                  {
                    title: "Generative AI workflows",
                    body: "Rationale, lookalike retrieval, and confidence scoring on every case.",
                  },
                  {
                    title: "Service-based architecture",
                    body: "Cases ingest via VCR, fraud rail, and acquirer risk feeds.",
                  },
                  {
                    title: "API-driven integrations",
                    body: "Decision actions publish downstream to issuer and merchant systems.",
                  },
                  {
                    title: "Data-driven decisioning",
                    body: "Risk factors and precedent graph inform analyst overrides.",
                  },
                ].map((item) => (
                  <li
                    key={item.title}
                    className="rounded-lg border border-line-soft bg-surface px-3 py-2.5"
                  >
                    <div className="text-sm font-semibold">{item.title}</div>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">
                      {item.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* AI panel */}
        <aside className="flex flex-col gap-4 animate-rise [animation-delay:200ms]">
          <div className="relative overflow-hidden rounded-xl border border-ai/30 bg-[linear-gradient(165deg,#062636_0%,#0a3a4d_48%,#0d4a3c_100%)] p-5 text-paper shadow-[0_12px_40px_rgba(7,21,37,0.18)]">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 20%, rgba(232,164,0,0.25), transparent 40%), radial-gradient(circle at 80% 0%, rgba(10,126,164,0.35), transparent 35%)",
              }}
              aria-hidden
            />
            {aiRunning && (
              <div
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-scan"
                aria-hidden
              />
            )}
            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                  Intelligent decisioning
                </p>
                <button
                  type="button"
                  onClick={rerunAi}
                  disabled={aiRunning || selected.status === "decided"}
                  className="rounded border border-white/20 bg-white/10 px-2 py-1 text-[11px] font-medium text-white/90 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  {aiRunning ? "Scoring…" : "Re-run AI"}
                </button>
              </div>
              <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl font-semibold leading-snug">
                {ACTION_LABEL[selected.recommendation.action]}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-white/75">
                {selected.recommendation.summary}
              </p>

              <div className="mt-5">
                <div className="flex items-end justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-white/55">
                    Confidence
                  </span>
                  <span className="font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums">
                    {confPct}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
                  <div
                    key={`${selected.id}-${confPct}`}
                    className="h-full rounded-full bg-gradient-to-r from-gold to-[#f0d26a] animate-conf"
                    style={{ width: `${confPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line/80 bg-surface-elevated/85 p-4 backdrop-blur">
            <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold">
              Why this recommendation
            </h3>
            <ul className="mt-3 space-y-2">
              {selected.recommendation.rationale.map((r) => (
                <li
                  key={r}
                  className="flex gap-2 text-[12px] leading-relaxed text-ink-soft"
                >
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ai" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-line/80 bg-surface-elevated/85 p-4 backdrop-blur">
            <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold">
              Risk factors
            </h3>
            <ul className="mt-3 space-y-2.5">
              {selected.recommendation.riskFactors.map((f) => (
                <li key={f.label}>
                  <div className="mb-1 flex justify-between text-[12px]">
                    <span>{f.label}</span>
                    <span className="font-mono tabular-nums text-muted">
                      {Math.round(f.weight * 100)}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-paper-2">
                    <div
                      className="h-full rounded-full bg-cobalt/80"
                      style={{ width: `${f.weight * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {selected.recommendation.similarCases.length > 0 && (
            <div className="rounded-xl border border-line/80 bg-surface-elevated/85 p-4 backdrop-blur">
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold">
                Similar precedents
              </h3>
              <ul className="mt-3 space-y-2">
                {selected.recommendation.similarCases.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-surface px-2.5 py-2 text-[12px]"
                  >
                    <span className="font-mono text-muted">{s.id}</span>
                    <span className="truncate text-ink-soft">{s.outcome}</span>
                    <span className="font-mono tabular-nums text-teal">
                      {Math.round(s.similarity * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl border border-line/80 bg-surface-elevated/90 p-4 backdrop-blur">
            <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold">
              Record decision
            </h3>
            {selected.decision ? (
              <div className="mt-3 rounded-lg border border-teal/30 bg-teal/8 px-3 py-3 text-sm">
                <div className="font-semibold text-teal">
                  {ACTION_LABEL[selected.decision.action]}
                </div>
                <p className="mt-1 text-[12px] text-ink-soft">
                  By {selected.decision.by} · {formatWhen(selected.decision.at)}
                </p>
                <p className="mt-2 text-[12px] text-muted">
                  {selected.decision.note}
                </p>
              </div>
            ) : (
              <>
                <label className="mt-3 block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Analyst note
                  </span>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    placeholder="Optional rationale for audit trail…"
                    className="mt-1 w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none ring-gold focus:ring-2"
                  />
                </label>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      applyDecision(selected.recommendation.action)
                    }
                    className="col-span-2 rounded-lg bg-gold px-3 py-2.5 text-sm font-semibold text-ink transition hover:bg-gold-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    Accept AI · {ACTION_LABEL[selected.recommendation.action]}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDecision("escalate")}
                    className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px] font-medium hover:bg-paper-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    Escalate
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyDecision(
                        selected.recommendation.action === "deny_claim"
                          ? "approve_claim"
                          : "deny_claim",
                      )
                    }
                    className="rounded-lg border border-danger/30 bg-danger/8 px-3 py-2 text-[13px] font-medium text-danger hover:bg-danger/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    Override
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>
      </main>

      <footer className="border-t border-line/60 px-5 py-3 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-muted md:px-8">
        CaseForge prototype · API-driven decision desk for Visa payment
        operations
      </footer>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-ink/10 bg-ink px-4 py-2 text-sm text-paper shadow-lg animate-rise"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
