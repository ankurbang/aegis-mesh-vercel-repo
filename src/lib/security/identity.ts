import crypto from "crypto";

export interface TokenClaims {
  iss: string;
  aud: string;
  iat: number;
  exp: number;
  jti: string;
  role: string;
  clearance: number;
  intent: string;
  payloadHash: string;
}

export class AgentIdentity {
  public readonly did: string;
  public readonly name: string;
  public readonly role: string;
  public readonly clearance: number;
  private readonly privateKey: crypto.KeyObject;
  public readonly publicKey: crypto.KeyObject;

  constructor(name: string, role: string, clearance: number) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
    const pubDer = publicKey.export({ type: "spki", format: "der" });
    const fingerprint = crypto.createHash("sha256").update(pubDer).digest("hex").slice(0, 14);

    this.name = name;
    this.role = role;
    this.clearance = clearance;
    this.privateKey = privateKey;
    this.publicKey = publicKey;
    this.did = `did:agent:${name}:${fingerprint}`;
  }

  public signRequest(targetDid: string, intent: string, payload: Record<string, unknown>): string {
    const payloadHash = AgentIdentity.hashPayload(payload);
    const now = Math.floor(Date.now() / 1000);
    const claims: TokenClaims = {
      iss: this.did,
      aud: targetDid,
      iat: now,
      exp: now + 30,
      jti: crypto.randomUUID(),
      role: this.role,
      clearance: this.clearance,
      intent,
      payloadHash,
    };

    const encodedClaims = Buffer.from(JSON.stringify(claims)).toString("base64url");
    const signature = crypto.sign(null, Buffer.from(encodedClaims), this.privateKey).toString("base64url");
    return `${encodedClaims}.${signature}`;
  }

  public static hashPayload(payload: Record<string, unknown>): string {
    const canonical = JSON.stringify(payload, Object.keys(payload).sort());
    return crypto.createHash("sha256").update(canonical).digest("hex");
  }
}

export class IdentityRegistry {
  private keys = new Map<string, crypto.KeyObject>();

  public register(identity: AgentIdentity): void {
    this.keys.set(identity.did, identity.publicKey);
  }

  public verifyToken(token: string, expectedAudience: string, payload: Record<string, unknown>): TokenClaims {
    const [encodedClaims, signatureB64] = token.split(".");
    if (!encodedClaims || !signatureB64) {
      throw new Error("Malformed cryptographic token.");
    }

    const claims = JSON.parse(Buffer.from(encodedClaims, "base64url").toString("utf8")) as TokenClaims;
    const publicKey = this.keys.get(claims.iss);
    if (!publicKey) {
      throw new Error(`Untrusted or unregistered Agent DID: ${claims.iss}`);
    }

    const validSig = crypto.verify(
      null,
      Buffer.from(encodedClaims),
      publicKey,
      Buffer.from(signatureB64, "base64url")
    );
    if (!validSig) {
      throw new Error("Ed25519 signature verification failed.");
    }

    const now = Math.floor(Date.now() / 1000);
    if (claims.exp < now) {
      throw new Error("Token expired (Replay protection triggered).");
    }

    if (claims.aud !== expectedAudience) {
      throw new Error(`Audience mismatch: expected ${expectedAudience}, got ${claims.aud}`);
    }

    const expectedHash = AgentIdentity.hashPayload(payload);
    if (claims.payloadHash !== expectedHash) {
      throw new Error("Payload integrity check failed: tampering detected.");
    }

    return claims;
  }
}
