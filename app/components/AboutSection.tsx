'use client';
import { useState, useMemo } from 'react';

interface AboutSectionProps {
  onClose: () => void;
}

type TechLayer = 'All' | 'AI & MCP' | 'Frontend & Crypto' | 'Data & Cloud' | 'Security & QA';

interface TechItem {
  name: string;
  layer: Exclude<TechLayer, 'All'>;
  detail: string;
}

interface ArchitectProfile {
  id: string;
  name: string;
  codename: string;
  roleTitle: string;
  pillar: string;
  blueprintSummary: string;
  stackTags: string[];
  standards: string[];
}

const SYSTEM_VERSION = 'v1.0.0 // Autonomous Campus Core';

const ARCHITECTS: ArchitectProfile[] = [
  {
    id: 'shubham',
    name: 'Shubham Ravale',
    codename: 'NEURAL & MCP CORE',
    roleTitle: 'AI Engines, MCP, RAG & Full-Stack Architecture',
    pillar: 'Autonomous Intelligence & System Design',
    blueprintSummary:
      'Architects the Model Context Protocol (MCP) bridge, RAG pipelines, AI-driven modules, and responsive full-stack interfaces so complex workflows feel effortless and alive.',
    stackTags: ['MCP Protocol', 'RAG Pipelines', 'Next.js / React', 'LLM Orchestration'],
    standards: [
      'Context-first modular system design',
      'End-to-end AI + UI integration speed',
      'Clean state, resilient APIs & sharp UX',
    ],
  },
  {
    id: 'makrand',
    name: 'Makrand S Patil',
    codename: 'DATA & AI INTELLIGENCE',
    roleTitle: 'Backend Data Analyst & AI Engineer',
    pillar: 'Data Signals, Analytics & AI Pipelines',
    blueprintSummary:
      'Transforms raw academic and operational data into structured intelligence, AI evaluation/data flows, and high-signal analytics that power smart decisions.',
    stackTags: ['Data Analysis', 'AI Pipelines', 'Structured Metrics', 'Data Integrity'],
    standards: [
      'Signal over noise in data modeling',
      'Accurate evaluation & metric validation',
      'Scalable analytical backend foundations',
    ],
  },
  {
    id: 'kaveri',
    name: 'Kaveri M Patil',
    codename: 'CLOUD, HOSTING & QA',
    roleTitle: 'Deployer, Hosting & Quality Assurance Lead',
    pillar: 'Production Reliability & Edge Verification',
    blueprintSummary:
      'Drives live cloud deployments, hosting uptime, and rigorous functional/edge testing so every feature ships cleanly without breaking live user flows.',
    stackTags: ['Cloud Hosting', 'Release & Deploy', 'Edge & Functional QA', 'Uptime Checks'],
    standards: [
      'Zero-surprise release & hosting discipline',
      'Thorough edge-case & regression testing',
      'Production stability under real usage',
    ],
  },
];

const TECHNOLOGIES: TechItem[] = [
  {
    name: 'Model Context Protocol (MCP)',
    layer: 'AI & MCP',
    detail: 'Unified context & tool routing across campus modules',
  },
  {
    name: 'RAG & Vector Pipelines',
    layer: 'AI & MCP',
    detail: 'Grounded document retrieval & semantic knowledge flows',
  },
  {
    name: 'Multi-LLM & Agentic Workflows',
    layer: 'AI & MCP',
    detail: 'Task-specialized AI reasoning, prompts & structured outputs',
  },
  {
    name: 'AI Evaluation & Guardrails',
    layer: 'AI & MCP',
    detail: 'Answer quality checks, validation & safe fallbacks',
  },
  {
    name: 'Next.js App Router & React',
    layer: 'Frontend & Crypto',
    detail: 'Fast server/client rendering, dynamic routes & modular UI',
  },
  {
    name: 'TypeScript & Tailwind CSS',
    layer: 'Frontend & Crypto',
    detail: 'Strict type safety with responsive, high-contrast interfaces',
  },
  {
    name: 'Web Crypto (AES-GCM)',
    layer: 'Frontend & Crypto',
    detail: 'Client-side cryptographic protection for sensitive payloads',
  },
  {
    name: 'Real-Time State & Event Sync',
    layer: 'Frontend & Crypto',
    detail: 'Instant cross-view updates, timers & live status indicators',
  },
  {
    name: 'Analytical & Data Pipelines',
    layer: 'Data & Cloud',
    detail: 'Structured data aggregation, trend metrics & insight feeds',
  },
  {
    name: 'Relational & Document Stores',
    layer: 'Data & Cloud',
    detail: 'Organized records, files & persistent user/system states',
  },
  {
    name: 'Cloud Hosting & Edge Deploy',
    layer: 'Data & Cloud',
    detail: 'Continuous builds, environment isolation & live hosting',
  },
  {
    name: 'API Gateways & Route Handlers',
    layer: 'Data & Cloud',
    detail: 'Typed REST/MCP endpoints with clean error handling',
  },
  {
    name: 'Role-Based Access Control (RBAC)',
    layer: 'Security & QA',
    detail: 'Scoped permissions for students, faculty, principal & admin',
  },
  {
    name: 'SHA-256 & Session Verification',
    layer: 'Security & QA',
    detail: 'Hash-level integrity checks & authenticated session flows',
  },
  {
    name: 'End-to-End & Edge QA Testing',
    layer: 'Security & QA',
    detail: 'Flow verification, network status checks & defect isolation',
  },
  {
    name: 'Audit Logs & Health Telemetry',
    layer: 'Security & QA',
    detail: 'Traceable actions, uptime monitoring & live diagnostics',
  },
];

const LAYERS: TechLayer[] = ['All', 'AI & MCP', 'Frontend & Crypto', 'Data & Cloud', 'Security & QA'];

export default function AboutSection({ onClose }: AboutSectionProps) {
  const [mcpLoading, setMcpLoading] = useState(false);
  const [mcpResult, setMcpResult] = useState<string | null>(null);
  const [selectedDevId, setSelectedDevId] = useState<string>(ARCHITECTS[0].id);
  const [activeLayer, setActiveLayer] = useState<TechLayer>('All');

  const activeDev = ARCHITECTS.find((d) => d.id === selectedDevId) || ARCHITECTS[0];

  const visibleTech = useMemo(() => {
    if (activeLayer === 'All') return TECHNOLOGIES;
    return TECHNOLOGIES.filter((t) => t.layer === activeLayer);
  }, [activeLayer]);

  const handleTestMcpEngine = async () => {
    setMcpLoading(true);
    setMcpResult(null);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'system_alerts',
          payload: { action: 'get_active_maintenance_and_notices' },
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        const formatted =
          typeof data.data === 'string'
            ? data.data
            : JSON.stringify(data.data ?? data, null, 2);
        setMcpResult(`MCP Engine Online (${SYSTEM_VERSION})\n${formatted}`);
      } else {
        setMcpResult(data?.message || 'MCP engine responded with non-OK status.');
      }
    } catch {
      setMcpResult('Unable to reach /api/mcp endpoint.');
    } finally {
      setMcpLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-xl p-4">
      <div className="w-full max-w-5xl bg-slate-900 border border-cyan-500/40 rounded-3xl p-6 sm:p-8 relative space-y-5 text-white shadow-2xl max-h-[88vh] overflow-y-auto font-mono">
        {/* Header with Version */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] uppercase tracking-widest">
                {SYSTEM_VERSION}
              </span>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] uppercase tracking-widest">
                3-Pillar Engineering Architecture
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-sans">
              AI Campus OS — System Blueprint
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About Section"
            className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-sm cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Vision & System Blueprint */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 sm:p-5 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-widest">
              Vision
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 font-sans leading-relaxed">
              Engineer an autonomous, high-trust academic operating system that unifies AI reasoning, structured data intelligence, and verified cloud delivery into one cohesive platform.
            </p>
          </div>

          <div className="p-4 sm:p-5 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-widest">
              System Blueprint
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 font-sans leading-relaxed">
              Built on Next.js App Router and the Universal MCP Engine, coordinating role-aware APIs, RAG/AI pipelines, data analytics, cryptographic checks, and live deployment workflows.
            </p>
          </div>
        </div>

        {/* Interactive 3-Architect Command Matrix */}
        <div className="p-4 sm:p-5 bg-slate-950/95 border border-cyan-500/30 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-widest">
                Core Architecture & Role Ownership
              </h4>
              <p className="text-[11px] text-slate-400 font-sans">
                Select an architect to inspect their system layer, stack, and execution standard.
              </p>
            </div>
            <span className="text-[10px] px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-cyan-300">
              {activeDev.codename}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ARCHITECTS.map((dev) => {
              const isSelected = dev.id === activeDev.id;
              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => setSelectedDevId(dev.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'bg-gradient-to-br from-cyan-500/20 to-blue-600/15 border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                      : 'bg-slate-900/85 border-slate-800 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-white font-sans">{dev.name}</span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-950/90 border border-cyan-500/30 text-cyan-300 uppercase">
                      {dev.codename.split(' ')[0]}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-cyan-300 font-sans leading-snug">
                    {dev.roleTitle}
                  </div>
                  <div className="text-[10px] text-slate-400 font-sans">
                    {dev.pillar}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 bg-slate-900/95 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div>
                <span className="text-sm font-black text-white font-sans">{activeDev.name}</span>
                <span className="text-xs text-cyan-300 font-sans ml-2">• {activeDev.roleTitle}</span>
              </div>
              <span className="text-[10px] text-emerald-300 uppercase tracking-wider">
                {activeDev.pillar}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 font-sans leading-relaxed">
              {activeDev.blueprintSummary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase tracking-wider text-cyan-400 block">
                  Focus Capabilities
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeDev.stackTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-500/25 text-[10px] text-cyan-200 font-sans"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] uppercase tracking-wider text-emerald-400 block">
                  Engineering Benchmark
                </span>
                <ul className="space-y-1 text-[11px] text-slate-300 font-sans">
                  {activeDev.standards.map((std) => (
                    <li key={std} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                      <span>{std}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Live MCP Check Action */}
        <div className="p-4 bg-slate-950/90 border border-cyan-500/30 rounded-2xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                MCP Bridge Health Check
              </h4>
              <p className="text-[11px] text-slate-400 font-sans">
                Verify live connectivity between the frontend and /api/mcp.
              </p>
            </div>
            <button
              type="button"
              onClick={handleTestMcpEngine}
              disabled={mcpLoading}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl hover:opacity-95 transition-all cursor-pointer disabled:opacity-50 shrink-0"
            >
              {mcpLoading ? 'Checking...' : 'Check MCP Status'}
            </button>
          </div>

          {mcpResult && (
            <pre className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-[11px] text-cyan-200 overflow-x-auto whitespace-pre-wrap">
              {mcpResult}
            </pre>
          )}
        </div>

        {/* Expanded Interactive Technology Stack */}
        <div className="p-4 sm:p-5 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-widest">
                Modern Technology Matrix ({visibleTech.length})
              </h4>
              <p className="text-[11px] text-slate-400 font-sans">
                Filter across AI/MCP, frontend & cryptography, data/cloud, and security/QA layers.
              </p>
            </div>
            <span className="text-[10px] text-slate-400">{SYSTEM_VERSION}</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {LAYERS.map((layer) => {
              const active = activeLayer === layer;
              return (
                <button
                  key={layer}
                  type="button"
                  onClick={() => setActiveLayer(layer)}
                  className={`px-3 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    active
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-cyan-500/40'
                  }`}
                >
                  {layer}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {visibleTech.map((tech) => (
              <div
                key={tech.name}
                className="p-3 bg-slate-900/90 border border-slate-800 hover:border-cyan-500/30 rounded-xl space-y-1 transition-colors"
              >
                <div className="text-[9px] uppercase tracking-wider text-cyan-400">
                  {tech.layer}
                </div>
                <div className="text-xs font-bold text-white font-sans">{tech.name}</div>
                <div className="text-[11px] text-slate-400 font-sans leading-snug">{tech.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}