import crypto from "crypto";
import { AgentIdentity, IdentityRegistry } from "./identity";
import { TrustEngine } from "./trust";
import { PolicyDecisionPoint } from "./policy";

export interface AuditEntry {
  index: number;
  timestamp: string;
  status: "ALLOWED" | "BLOCKED_AUTH" | "BLOCKED_POLICY";
  senderName: string;
  senderDid: string;
  targetDid: string;
  intent: string;
  payload: Record<string, unknown>;
  reason: string;
  trustAfter: number;
  quarantinedAfter: boolean;
  prevHash: string;
  hash: string;
}

export class ZeroTrustMesh {
  public readonly registry = new IdentityRegistry();
  public readonly trust = new TrustEngine();
  public readonly pdp = new PolicyDecisionPoint();
  public readonly ledger: AuditEntry[] = [];
  private handlers = new Map<string, (payload: Record<string, unknown>) => Promise<Record<string, unknown>>>();

  public registerNode(
    identity: AgentIdentity,
    handler: (payload: Record<string, unknown>) => Promise<Record<string, unknown>>,
    initialTrust = 0.85
  ): void {
    this.registry.register(identity);
    this.trust.register(identity.did, identity.name, identity.role, identity.clearance, initialTrust);
    this.handlers.set(identity.did, handler);
  }

  private appendAudit(entry: Omit<AuditEntry, "index" | "timestamp" | "prevHash" | "hash">): void {
    const prevHash = this.ledger.length > 0 ? this.ledger[this.ledger.length - 1].hash : "0".repeat(64);
    const timestamp = new Date().toISOString();
    const index = this.ledger.length;
    const raw = JSON.stringify({ index, timestamp, prevHash, ...entry });
    const hash = crypto.createHash("sha256").update(raw).digest("hex");

    this.ledger.push({
      index,
      timestamp,
      prevHash,
      hash,
      ...entry,
    });
  }

  public async dispatch(
    sender: AgentIdentity,
    targetDid: string,
    intent: string,
    payload: Record<string, unknown>,
    token: string
  ): Promise<{ allowed: boolean; data?: Record<string, unknown>; reason: string }> {
    let claims;
    try {
      claims = this.registry.verifyToken(token, targetDid, payload);
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Authentication failure";
      const updatedTrust = this.trust.recordViolation(sender.did, 0.40);
      this.appendAudit({
        status: "BLOCKED_AUTH",
        senderName: sender.name,
        senderDid: sender.did,
        targetDid,
        intent,
        payload,
        reason,
        trustAfter: updatedTrust.score,
        quarantinedAfter: updatedTrust.quarantined,
      });
      return { allowed: false, reason };
    }

    const currentTrust = this.trust.get(sender.did);
    const decision = this.pdp.evaluate(claims, currentTrust, payload);

    if (!decision.allowed) {
      const updatedTrust = this.trust.recordViolation(sender.did, 0.25);
      this.appendAudit({
        status: "BLOCKED_POLICY",
        senderName: sender.name,
        senderDid: sender.did,
        targetDid,
        intent,
        payload,
        reason: decision.reason,
        trustAfter: updatedTrust.score,
        quarantinedAfter: updatedTrust.quarantined,
      });
      return { allowed: false, reason: decision.reason };
    }

    const handler = this.handlers.get(targetDid);
    if (!handler) {
      return { allowed: false, reason: `Target service ${targetDid} unavailable.` };
    }

    const result = await handler(payload);
    const updatedTrust = this.trust.recordSuccess(sender.did);

    this.appendAudit({
      status: "ALLOWED",
      senderName: sender.name,
      senderDid: sender.did,
      targetDid,
      intent,
      payload,
      reason: decision.reason,
      trustAfter: updatedTrust.score,
      quarantinedAfter: updatedTrust.quarantined,
    });

    return { allowed: true, data: result, reason: decision.reason };
  }
}
