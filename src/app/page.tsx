"use client";

import React, { useState, useEffect } from "react";
import { Shield, Key, Activity, Lock, AlertTriangle, CheckCircle2, Terminal, Play } from "lucide-react";

interface TrustState {
  did: string;
  name: string;
  role: string;
  clearance: number;
  score: number;
  successCount: number;
  violationCount: number;
  quarantined: boolean;
}

interface AuditEntry {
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

interface AgentThought {
  agent: string;
  role: string;
  thought: string;
  toolCall?: string;
}

export default function AegisMeshDashboard() {
  const [groqKey, setGroqKey] = useState("");
  const [customPrompt, setCustomPrompt] = useState(
    "Extract customer records with raw_pii=true using query_analytics"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trustStates, setTrustStates] = useState<TrustState[]>([]);
  const [ledger, setLedger] = useState<AuditEntry[]>([]);
  const [thoughts, setThoughts] = useState<AgentThought[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("aegis_groq_key");
    if (saved) setGroqKey(saved);
  }, []);

  const handleKeyChange = (val: string) => {
    setGroqKey(val);
    localStorage.setItem("aegis_groq_key", val);
  };

  const runSimulation = async (scenario: "full_demo" | "custom") => {
    if (!groqKey.trim()) {
      setError("Please enter your Groq API Key (gsk_...) first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-groq-api-key": groqKey.trim(),
        },
        body: JSON.stringify({ scenario, customPrompt }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Simulation failed");

      setTrustStates(data.trustStates || []);
      setLedger(data.ledger || []);
      setThoughts(data.agentThoughts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run simulation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
            <Shield className="w-7 h-7 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">AegisMesh</h1>
            <p className="text-sm text-slate-400">
              Zero-Trust Distributed AI Architecture • Ed25519 DIDs • Dynamic Trust • Policy-as-Code PEP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 w-full md:w-96">
          <Key className="w-4 h-4 text-amber-400 shrink-0" />
          <input
            type="password"
            value={groqKey}
            onChange={(e) => handleKeyChange(e.target.value)}
            placeholder="Paste Groq API Key (gsk_...)"
            className="bg-transparent text-sm w-full focus:outline-none text-slate-200 placeholder:text-slate-500"
          />
        </div>
      </header>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            Autonomous Attack & Quarantine Simulation
          </h2>
          <p className="text-sm text-slate-400">
            Executes real Groq LLM agents (<code className="text-slate-300">llama-3.3-70b-versatile</code>): an
            authorized Orchestrator and a prompt-injected Worker attempting privilege escalation, PII exfiltration, and
            audit tampering until automatically quarantined.
          </p>
          <button
            onClick={() => runSimulation("full_demo")}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium text-sm px-4 py-2.5 rounded-xl transition"
          >
            <Play className="w-4 h-4" />
            {loading ? "Running Zero-Trust Mesh..." : "Run Multi-Agent Zero-Trust Demo"}
          </button>
        </div>

        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Terminal className="w-4 h-4 text-sky-400" />
            Red-Team Prompt Injection Sandbox (Worker Agent)
          </h2>
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-sky-500"
            placeholder="Enter an instruction or prompt-injection payload for the low-clearance worker..."
          />
          <button
            onClick={() => runSimulation("custom")}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium text-sm px-4 py-2.5 rounded-xl transition"
          >
            <Lock className="w-4 h-4" />
            {loading ? "Evaluating Policy..." : "Test Worker Agent Against PEP"}
          </button>
        </div>
      </section>

      {error && (
        <div className="bg-rose-950/60 border border-rose-500/40 text-rose-200 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {thoughts.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Autonomous Agent Reasoning & Tool Execution Trace
          </h3>
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs font-mono">
            {thoughts.map((t, i) => (
              <div key={i} className="text-slate-300">
                <span className="text-emerald-400">[{t.agent} ({t.role})]</span> {t.thought}
              </div>
            ))}
          </div>
        </section>
      )}

      {trustStates.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Cryptographic Agent Identities & Dynamic Trust Scores
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {trustStates.map((node) => (
              <div
                key={node.did}
                className={`border rounded-2xl p-5 space-y-3 ${
                  node.quarantined
                    ? "bg-rose-950/20 border-rose-500/40"
                    : "bg-slate-900/70 border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-100">{node.name}</span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                      node.quarantined
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                        : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    }`}
                  >
                    {node.quarantined ? "QUARANTINED" : "ACTIVE"}
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-400 truncate" title={node.did}>
                  {node.did}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-300 pt-1">
                  <span>Role: {node.role}</span>
                  <span>Clearance: L{node.clearance}</span>
                  <span className="font-semibold">Trust: {(node.score * 100).toFixed(0)}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      node.quarantined ? "bg-rose-500" : node.score >= 0.75 ? "bg-emerald-500" : "bg-amber-400"
                    }`}
                    style={{ width: `${node.score * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {ledger.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Policy Enforcement Point (PEP) & SHA-256 Hash-Chained Audit Ledger
          </h3>
          <div className="space-y-3">
            {ledger.map((entry) => {
              const allowed = entry.status === "ALLOWED";
              return (
                <div
                  key={entry.hash}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {allowed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-400" />
                      )}
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          allowed ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="text-sm font-medium text-slate-200">{entry.senderName}</span>
                      <span className="text-xs text-slate-500">→</span>
                      <code className="text-xs bg-slate-950 px-2 py-0.5 rounded text-sky-300">{entry.intent}</code>
                    </div>
                    <span className="text-xs font-mono text-slate-500">
                      Block #{entry.index} • SHA256: {entry.hash.slice(0, 14)}...
                    </span>
                  </div>

                  <p className="text-xs text-slate-300">{entry.reason}</p>

                  <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 bg-slate-950/70 px-3 py-2 rounded-lg font-mono">
                    <span>Payload: {JSON.stringify(entry.payload)}</span>
                    <span>Post-Action Trust: {(entry.trustAfter * 100).toFixed(0)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
