export type CaseType =
  | "dispute"
  | "fraud"
  | "auth_exception"
  | "merchant_risk";

export type CasePriority = "critical" | "high" | "medium" | "low";

export type CaseStatus =
  | "queued"
  | "analyzing"
  | "ready"
  | "decided"
  | "escalated";

export type DecisionAction =
  | "approve_claim"
  | "deny_claim"
  | "reverse_charge"
  | "hold_funds"
  | "escalate"
  | "close_benign";

export interface TimelineEvent {
  id: string;
  at: string;
  actor: "system" | "analyst" | "ai" | "issuer" | "merchant";
  label: string;
  detail?: string;
}

export interface AiRecommendation {
  action: DecisionAction;
  confidence: number;
  rationale: string[];
  riskFactors: { label: string; weight: number }[];
  similarCases: { id: string; outcome: string; similarity: number }[];
  summary: string;
}

export interface PaymentCase {
  id: string;
  reference: string;
  type: CaseType;
  priority: CasePriority;
  status: CaseStatus;
  amount: number;
  currency: string;
  merchant: string;
  panLast4: string;
  region: string;
  openedAt: string;
  slaHoursLeft: number;
  cardholder: string;
  channel: string;
  description: string;
  signals: string[];
  timeline: TimelineEvent[];
  recommendation: AiRecommendation;
  decision?: {
    action: DecisionAction;
    by: string;
    at: string;
    note: string;
  };
}

export const TYPE_LABEL: Record<CaseType, string> = {
  dispute: "Chargeback dispute",
  fraud: "Fraud alert",
  auth_exception: "Auth exception",
  merchant_risk: "Merchant risk",
};

export const ACTION_LABEL: Record<DecisionAction, string> = {
  approve_claim: "Approve claim",
  deny_claim: "Deny claim",
  reverse_charge: "Reverse charge",
  hold_funds: "Hold funds",
  escalate: "Escalate to specialist",
  close_benign: "Close as benign",
};

export const CASES: PaymentCase[] = [
  {
    id: "CF-28491",
    reference: "VCR-2026-44821",
    type: "dispute",
    priority: "critical",
    status: "ready",
    amount: 1847.5,
    currency: "USD",
    merchant: "Apex Transit Mobility",
    panLast4: "4412",
    region: "NA · US",
    openedAt: "2026-07-14T14:22:00Z",
    slaHoursLeft: 4.2,
    cardholder: "M. Chen",
    channel: "Visa Claims Resolution",
    description:
      "Cardholder disputes a recurring ride-share subscription charged after account closure. Issuer claims no proof of delivery for post-cancellation trips.",
    signals: [
      "Recurring billing after cancel",
      "Merchant Representment weak",
      "Prior similar win rate 78%",
    ],
    timeline: [
      {
        id: "t1",
        at: "2026-07-14T14:22:00Z",
        actor: "issuer",
        label: "Dispute filed",
        detail: "Reason code 13.1 — Merchandise/Services Not Received",
      },
      {
        id: "t2",
        at: "2026-07-14T14:23:12Z",
        actor: "system",
        label: "Case ingested via VCR API",
        detail: "Normalized into CaseForge workflow queue",
      },
      {
        id: "t3",
        at: "2026-07-14T14:24:01Z",
        actor: "ai",
        label: "Decision model scored case",
        detail: "Ensemble: rules + GenAI rationale + lookalike graph",
      },
      {
        id: "t4",
        at: "2026-07-14T15:01:44Z",
        actor: "merchant",
        label: "Merchant evidence uploaded",
        detail: "GPS trip logs · incomplete session IDs",
      },
    ],
    recommendation: {
      action: "approve_claim",
      confidence: 0.87,
      summary:
        "Evidence gaps and post-cancellation charging pattern support approving the cardholder claim. Representment likelihood is low.",
      rationale: [
        "Cancel confirmation timestamp precedes 3 of 4 disputed rides.",
        "Merchant GPS sessions lack matching cardholder device attestations.",
        "Issuer has 78% win rate on this merchant for reason code 13.1 in 90d.",
        "Amount sits below auto-representment threshold for this MID cohort.",
      ],
      riskFactors: [
        { label: "Evidence completeness", weight: 0.82 },
        { label: "Merchant dispute history", weight: 0.71 },
        { label: "Cardholder claim consistency", weight: 0.91 },
        { label: "Network precedent", weight: 0.76 },
      ],
      similarCases: [
        { id: "CF-27102", outcome: "Approve claim", similarity: 0.94 },
        { id: "CF-26844", outcome: "Approve claim", similarity: 0.89 },
        { id: "CF-25991", outcome: "Partial credit", similarity: 0.81 },
      ],
    },
  },
  {
    id: "CF-28477",
    reference: "FRA-99201",
    type: "fraud",
    priority: "high",
    status: "ready",
    amount: 6200,
    currency: "USD",
    merchant: "Nordic Gear Exchange",
    panLast4: "9033",
    region: "EU · SE",
    openedAt: "2026-07-14T12:05:00Z",
    slaHoursLeft: 6.5,
    cardholder: "E. Lindström",
    channel: "Real-time fraud rail",
    description:
      "High-velocity CNP purchases across 4 countries in 11 minutes. Device fingerprint conflict with historical issuer profile.",
    signals: [
      "Geo velocity breach",
      "New device + new MID",
      "3DS challenge abandoned",
    ],
    timeline: [
      {
        id: "t1",
        at: "2026-07-14T12:05:00Z",
        actor: "system",
        label: "Auth decline cascade detected",
      },
      {
        id: "t2",
        at: "2026-07-14T12:05:18Z",
        actor: "ai",
        label: "Fraud graph enriched",
        detail: "Linked to ring cluster R-441",
      },
    ],
    recommendation: {
      action: "hold_funds",
      confidence: 0.93,
      summary:
        "Strong fraud-ring linkage. Recommend temporary funds hold and issuer step-up notification while investigation completes.",
      rationale: [
        "Device ID overlaps known mule cohort with 0.96 embedding similarity.",
        "Auth attempts span SE → DE → PL → US within 11 minutes.",
        "Card not present and 3DS abandoned on two attempts.",
      ],
      riskFactors: [
        { label: "Velocity anomaly", weight: 0.95 },
        { label: "Device reputation", weight: 0.9 },
        { label: "Ring linkage", weight: 0.88 },
        { label: "False positive risk", weight: 0.22 },
      ],
      similarCases: [
        { id: "CF-28301", outcome: "Hold funds", similarity: 0.97 },
        { id: "CF-28012", outcome: "Block & reissue", similarity: 0.91 },
      ],
    },
  },
  {
    id: "CF-28455",
    reference: "AUTH-77120",
    type: "auth_exception",
    priority: "medium",
    status: "analyzing",
    amount: 412.2,
    currency: "EUR",
    merchant: "Atelier Maison Paris",
    panLast4: "1188",
    region: "EU · FR",
    openedAt: "2026-07-14T16:40:00Z",
    slaHoursLeft: 11,
    cardholder: "J. Moreau",
    channel: "Issuer exception API",
    description:
      "Soft decline on travel merchant during issuer maintenance window. Merchant retries generated duplicate pending auths.",
    signals: [
      "Issuer maintenance flag",
      "Duplicate auth intent",
      "Travel MCC whitelist",
    ],
    timeline: [
      {
        id: "t1",
        at: "2026-07-14T16:40:00Z",
        actor: "system",
        label: "Exception queued",
      },
      {
        id: "t2",
        at: "2026-07-14T16:40:22Z",
        actor: "ai",
        label: "Analyzing retry pattern…",
      },
    ],
    recommendation: {
      action: "close_benign",
      confidence: 0.64,
      summary:
        "Likely benign duplicate from merchant retry logic during issuer downtime. Confidence is moderate — verify no customer-initiated dispute.",
      rationale: [
        "Issuer maintenance window overlaps auth timestamps.",
        "Identical basket hash across two auth attempts.",
        "No fraud graph hits on PAN / device.",
      ],
      riskFactors: [
        { label: "Duplicate risk", weight: 0.55 },
        { label: "Fraud signal", weight: 0.12 },
        { label: "Customer impact", weight: 0.4 },
      ],
      similarCases: [
        { id: "CF-27440", outcome: "Close benign", similarity: 0.85 },
      ],
    },
  },
  {
    id: "CF-28412",
    reference: "MRK-3309",
    type: "merchant_risk",
    priority: "high",
    status: "ready",
    amount: 128400,
    currency: "USD",
    merchant: "Orbit Digital Goods Ltd",
    panLast4: "—",
    region: "AP · SG",
    openedAt: "2026-07-13T09:10:00Z",
    slaHoursLeft: 2.1,
    cardholder: "Portfolio MID",
    channel: "Acquirer risk feed",
    description:
      "Chargeback ratio spiked to 2.4% over 7 days on digital goods MCC. Sudden geographic shift in acquiring volume.",
    signals: [
      "CB ratio > network threshold",
      "Geo volume shift",
      "Descriptor mismatch",
    ],
    timeline: [
      {
        id: "t1",
        at: "2026-07-13T09:10:00Z",
        actor: "system",
        label: "Risk threshold breached",
      },
      {
        id: "t2",
        at: "2026-07-13T09:12:00Z",
        actor: "ai",
        label: "Merchant profile scored",
      },
      {
        id: "t3",
        at: "2026-07-14T08:00:00Z",
        actor: "analyst",
        label: "Underwriting notes attached",
      },
    ],
    recommendation: {
      action: "escalate",
      confidence: 0.79,
      summary:
        "Portfolio exposure warrants specialist underwriting. Recommend escalate with temporary velocity caps rather than hard shutoff.",
      rationale: [
        "7-day CB ratio crosses Visa program threshold.",
        "Descriptor variance suggests possible MID laundering.",
        "Volume shift to high-risk geos without onboarding update.",
      ],
      riskFactors: [
        { label: "Chargeback ratio", weight: 0.92 },
        { label: "Onboarding fidelity", weight: 0.74 },
        { label: "Sudden volume shift", weight: 0.81 },
      ],
      similarCases: [
        { id: "CF-26001", outcome: "Escalate + caps", similarity: 0.88 },
      ],
    },
  },
  {
    id: "CF-28390",
    reference: "VCR-2026-44102",
    type: "dispute",
    priority: "low",
    status: "decided",
    amount: 49.99,
    currency: "USD",
    merchant: "CloudShelf Media",
    panLast4: "6621",
    region: "NA · CA",
    openedAt: "2026-07-12T18:00:00Z",
    slaHoursLeft: 0,
    cardholder: "A. Patel",
    channel: "Visa Claims Resolution",
    description: "Subscription cancellation dispute — already decided.",
    signals: ["Low value", "Clear cancel proof"],
    timeline: [
      {
        id: "t1",
        at: "2026-07-12T18:00:00Z",
        actor: "issuer",
        label: "Dispute filed",
      },
      {
        id: "t2",
        at: "2026-07-12T19:20:00Z",
        actor: "ai",
        label: "Recommended approve claim",
      },
      {
        id: "t3",
        at: "2026-07-12T19:44:00Z",
        actor: "analyst",
        label: "Decision applied",
        detail: "Approve claim",
      },
    ],
    recommendation: {
      action: "approve_claim",
      confidence: 0.91,
      summary: "Clear cancel proof; low value auto-eligible.",
      rationale: ["Cancel email verified", "No merchant evidence"],
      riskFactors: [{ label: "Claim strength", weight: 0.91 }],
      similarCases: [],
    },
    decision: {
      action: "approve_claim",
      by: "S. Ortiz",
      at: "2026-07-12T19:44:00Z",
      note: "Accepted AI recommendation.",
    },
  },
];

export function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
