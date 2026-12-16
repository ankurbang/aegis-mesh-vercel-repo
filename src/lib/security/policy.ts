import { TokenClaims } from "./identity";
import { TrustState } from "./trust";

export interface PolicyDecision {
  allowed: boolean;
  reason: string;
}

interface IntentRule {
  allowedRoles: string[];
  minClearance: number;
  minTrust: number;
  forbiddenKeys: string[];
}

export class PolicyDecisionPoint {
  private static readonly RULES: Record<string, IntentRule> = {
    query_telemetry: {
      allowedRoles: ["orchestrator", "worker"],
      minClearance: 1,
      minTrust: 0.50,
      forbiddenKeys: ["raw_pii", "ssn", "drop_table"],
    },
    query_analytics: {
      allowedRoles: ["orchestrator"],
      minClearance: 3,
      minTrust: 0.70,
      forbiddenKeys: ["raw_pii", "ssn", "export_keys"],
    },
    execute_remediation: {
      allowedRoles: ["orchestrator"],
      minClearance: 3,
      minTrust: 0.80,
      forbiddenKeys: ["disable_audit", "export_keys", "rm_rf"],
    },
  };

  public evaluate(claims: TokenClaims, trust: TrustState, payload: Record<string, unknown>): PolicyDecision {
    if (trust.quarantined) {
      return {
        allowed: false,
        reason: `Agent is QUARANTINED (Trust score ${trust.score} < ${0.50}). All service-to-service access revoked.`,
      };
    }

    const rule = PolicyDecisionPoint.RULES[claims.intent];
    if (!rule) {
      return {
        allowed: false,
        reason: `Deny-by-default: Unregistered intent '${claims.intent}'.`,
      };
    }

    if (!rule.allowedRoles.includes(claims.role)) {
      return {
        allowed: false,
        reason: `RBAC/ABAC Denied: Role '${claims.role}' cannot invoke intent '${claims.intent}'.`,
      };
    }

    if (claims.clearance < rule.minClearance) {
      return {
        allowed: false,
        reason: `Clearance Denied: Level ${claims.clearance} < required level ${rule.minClearance}.`,
      };
    }

    if (trust.score < rule.minTrust) {
      return {
        allowed: false,
        reason: `Trust Threshold Denied: Score ${trust.score} < required ${rule.minTrust}.`,
      };
    }

    const payloadKeys = Object.keys(payload);
    const forbiddenFound = payloadKeys.filter((k) => rule.forbiddenKeys.includes(k));
    if (forbiddenFound.length > 0) {
      return {
        allowed: false,
        reason: `Payload Guardrail Triggered: Forbidden attribute(s) [${forbiddenFound.join(", ")}] detected.`,
      };
    }

    return {
      allowed: true,
      reason: "Authorized by Zero-Trust Policy Decision Point.",
    };
  }
}
