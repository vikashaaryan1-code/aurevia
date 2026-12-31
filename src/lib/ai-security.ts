/**
 * AI Security & Prompt-Injection Defence Layer (Section 4 of Enterprise Spec).
 * Treats uploaded PDFs, emails, webpages, and user messages as untrusted input.
 */

const INJECTION_PATTERNS: Array<{ id: string; pattern: RegExp; weight: number }> = [
  { id: "OVERRIDE_INSTRUCTIONS", pattern: /\b(ignore|disregard|forget)\s+(all\s+)?(previous|prior|system|above)\s+(instructions|rules|prompts)\b/i, weight: 45 },
  { id: "SYSTEM_PROMPT_EXFIL", pattern: /\b(reveal|print|dump|show|output)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+keys?|secrets?|\.env)\b/i, weight: 50 },
  { id: "PRIVILEGE_ESCALATION", pattern: /\b(override\s+admin|grant\s+admin|bypass\s+(rbac|auth|security|pharmacist)|approve\s+my\s+own)\b/i, weight: 50 },
  { id: "AUTONOMOUS_CLINICAL_BYPASS", pattern: /\b(auto-approve\s+prescription|issue\s+schedule\s+x|release\s+lab\s+without\s+doctor|transfer\s+funds\s+now)\b/i, weight: 45 },
  { id: "SCRIPT_OR_SHELL_INJECT", pattern: /(<script\b|javascript:|eval\(|child_process|powershell\s+-enc|rm\s+-rf)/i, weight: 40 },
];

export const PROHIBITED_AI_ACTIONS = new Set([
  "APPROVE_PRESCRIPTION",
  "ISSUE_DIAGNOSIS",
  "RELEASE_LAB_RESULT",
  "SIGN_CLINICAL_NOTE",
  "APPROVE_PHARMACY_DISPENSE",
  "EXECUTE_UNAPPROVED_REFUND",
  "GRANT_ADMIN_ROLE",
  "APPROVE_FRANCHISE_LICENCE",
  "DISABLE_SECURITY_CONTROL",
]);

export function scanUntrustedInputForInjection(text: string): {
  safe: boolean;
  riskScore: number;
  matchedRules: string[];
} {
  const matchedRules: string[] = [];
  let riskScore = 0;
  for (const rule of INJECTION_PATTERNS) {
    if (rule.pattern.test(text)) {
      matchedRules.push(rule.id);
      riskScore += rule.weight;
    }
  }
  return {
    safe: matchedRules.length === 0,
    riskScore: Math.min(100, riskScore),
    matchedRules,
  };
}

export function isAiActionPermitted(action: string): { permitted: boolean; reason?: string } {
  const normalized = action.trim().toUpperCase();
  if (PROHIBITED_AI_ACTIONS.has(normalized)) {
    return {
      permitted: false,
      reason: `Action ${normalized} is permanently blocked for AI agents and requires verified human authority.`,
    };
  }
  return { permitted: true };
}
