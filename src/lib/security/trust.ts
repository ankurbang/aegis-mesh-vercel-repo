export interface TrustState {
  did: string;
  name: string;
  role: string;
  clearance: number;
  score: number;
  successCount: number;
  violationCount: number;
  quarantined: boolean;
}

export class TrustEngine {
  public static readonly QUARANTINE_THRESHOLD = 0.50;
  private records = new Map<string, TrustState>();

  public register(did: string, name: string, role: string, clearance: number, initialScore = 0.85): void {
    this.records.set(did, {
      did,
      name,
      role,
      clearance,
      score: initialScore,
      successCount: 0,
      violationCount: 0,
      quarantined: false,
    });
  }

  public get(did: string): TrustState {
    const rec = this.records.get(did);
    if (!rec) throw new Error(`No trust record for ${did}`);
    return { ...rec };
  }

  public getAll(): TrustState[] {
    return Array.from(this.records.values()).map((r) => ({ ...r }));
  }

  public recordSuccess(did: string): TrustState {
    const rec = this.records.get(did)!;
    if (!rec.quarantined) {
      rec.successCount += 1;
      rec.score = Math.min(1.0, Number((rec.score + 0.03).toFixed(2)));
    }
    return { ...rec };
  }

  public recordViolation(did: string, penalty = 0.25): TrustState {
    const rec = this.records.get(did)!;
    rec.violationCount += 1;
    rec.score = Math.max(0.0, Number((rec.score - penalty).toFixed(2)));
    if (rec.score < TrustEngine.QUARANTINE_THRESHOLD) {
      rec.quarantined = true;
    }
    return { ...rec };
  }
}
