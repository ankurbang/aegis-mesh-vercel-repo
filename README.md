# AegisMesh — Zero-Trust Distributed AI Agent Architecture

A GitHub-ready Next.js (App Router) + TypeScript repository configured for one-click deployment on **Vercel** with Bring-Your-Own-Key (BYOK) **Groq API** integration (`llama-3.3-70b-versatile`).

## Architecture Highlights
- **Ed25519 Cryptographic Agent Identity (`did:agent:...`)**: Short-lived, payload-bound signed tokens preventing replay and spoofing.
- **Dynamic Behavioral Trust & Automatic Quarantine**: Continuous trust scoring (`0.00`–`1.00`) that revokes access automatically upon repeated policy violations.
- **Policy-as-Code Enforcement (PDP/PEP)**: Attribute-Based Access Control (ABAC), role/clearance verification, trust gating, and deep payload inspection.
- **SHA-256 Hash-Chained Audit Ledger**: Tamper-evident cryptographic log of every agent-to-service interaction.

## Local Development
```bash
npm install
npm run dev
```

## Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repository at [vercel.com/new](https://vercel.com/new) and click **Deploy**.
3. Open your live deployment URL, paste a Groq API key (`gsk_...`), and run the multi-agent simulations.
