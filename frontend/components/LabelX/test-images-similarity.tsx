"use client";

import React, { useState } from "react";
import { Network, Play, Loader2, Image as ImageIcon, Sparkles } from "lucide-react";

const TEST_IMAGE_FILES = [
  "back.png",
  "back1.png",
  "food-label-cover.jpg",
  "front.png",
  "front1.png",
  "image-3-1024x760.png",
  "image.png",
  "nutrition-facts-label-download-image2.jpg",
  "test1.jpg",
  "test2.jpg",
  "test3.1.jpg",
  "test3.2.jpg",
  "test4.jpg",
];

interface ScannedNode {
  filename: string;
  productName: string;
  ingredients: string[];
  normSet: Set<string>;
}

interface SimilarityEdge {
  a: number;
  b: number;
  score: number;
  shared: string[];
}

interface TestImagesSimilarityPanelProps {
  onSelectTestFile?: (file: File) => void;
}

export function TestImagesSimilarityPanel({ onSelectTestFile }: TestImagesSimilarityPanelProps) {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [nodes, setNodes] = useState<ScannedNode[]>([]);
  const [edges, setEdges] = useState<SimilarityEdge[]>([]);
  const [selectedPair, setSelectedPair] = useState<SimilarityEdge | null>(null);

  const loadSingleImage = async (filename: string) => {
    if (!onSelectTestFile) return;
    const res = await fetch(`/test_images/${encodeURIComponent(filename)}`);
    const blob = await res.blob();
    const file = new File([blob], filename, { type: blob.type || "image/png" });
    onSelectTestFile(file);
  };

  const runSimilarityGraph = async () => {
    setRunning(true);
    setSelectedPair(null);
    const scanned: ScannedNode[] = [];

    for (let i = 0; i < TEST_IMAGE_FILES.length; i++) {
      const fname = TEST_IMAGE_FILES[i];
      setProgress(`Scanning ${i + 1}/${TEST_IMAGE_FILES.length}: ${fname}...`);
      try {
        const imgRes = await fetch(`/test_images/${encodeURIComponent(fname)}`);
        const blob = await imgRes.blob();
        const fd = new FormData();
        fd.append("file", new File([blob], fname, { type: blob.type || "image/png" }));

        const ocrRes = await fetch("/api/ocr", { method: "POST", body: fd });
        const raw = await ocrRes.text();
        const payload = JSON.parse(raw);
        const ings: string[] = Array.isArray(payload?.data?.ingredients)
          ? payload.data.ingredients
          : [];
        const normSet = new Set(
          ings
            .map((s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim())
            .filter((s) => s.length > 2)
        );
        scanned.push({
          filename: fname,
          productName: payload?.data?.product_name || fname,
          ingredients: ings,
          normSet,
        });
      } catch {
        scanned.push({
          filename: fname,
          productName: fname,
          ingredients: [],
          normSet: new Set(),
        });
      }
    }

    // Compute pairwise Jaccard similarity
    const computedEdges: SimilarityEdge[] = [];
    for (let i = 0; i < scanned.length; i++) {
      for (let j = i + 1; j < scanned.length; j++) {
        const setA = scanned[i].normSet;
        const setB = scanned[j].normSet;
        if (setA.size === 0 || setB.size === 0) continue;
        const shared: string[] = [];
        setA.forEach((tok) => {
          if (setB.has(tok)) shared.push(tok);
        });
        if (shared.length > 0) {
          const unionSize = new Set([...setA, ...setB]).size;
          const score = Math.round((shared.length / Math.max(1, unionSize)) * 100);
          computedEdges.push({ a: i, b: j, score, shared });
        }
      }
    }

    computedEdges.sort((x, y) => y.score - x.score);
    setNodes(scanned);
    setEdges(computedEdges);
    setSelectedPair(computedEdges[0] || null);
    setProgress(null);
    setRunning(false);
  };

  // Circular layout coordinates for SVG graph
  const cx = 240;
  const cy = 175;
  const rx = 185;
  const ry = 135;

  return (
    <div className="mt-6 rounded-[6px] border border-line bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-ink" />
          <div>
            <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink">
              Test Images Gallery &amp; Ingredient Similarity Graph
            </h4>
            <p className="text-[11px] text-inksoft">
              All {TEST_IMAGE_FILES.length} sample labels from test_images/ — click any image to scan, or build a cross-product similarity graph
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={runSimilarityGraph}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded-[5px] bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-paper hover:opacity-90 disabled:opacity-50"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          {running ? progress || "Building Graph..." : "Build Similarity Graph (All 13 Images)"}
        </button>
      </div>

      {/* Thumbnail Strip */}
      <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-7">
        {TEST_IMAGE_FILES.map((fname) => (
          <button
            key={fname}
            type="button"
            onClick={() => loadSingleImage(fname)}
            className="group flex flex-col items-center rounded-[5px] border border-line bg-paper2/50 p-1.5 text-center hover:border-ink transition-colors"
            title={`Click to load & scan ${fname}`}
          >
            <div className="h-14 w-full overflow-hidden rounded-[3px] bg-paper flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/test_images/${encodeURIComponent(fname)}`}
                alt={fname}
                className="h-full w-full object-cover group-hover:scale-105 transition-transform"
              />
            </div>
            <span className="mt-1 w-full truncate font-mono text-[9.5px] text-inksoft group-hover:text-ink">
              {fname}
            </span>
          </button>
        ))}
      </div>

      {/* Similarity Graph Output */}
      {nodes.length > 0 && (
        <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          {/* SVG Network Graph */}
          <div className="rounded-[6px] border border-line bg-paper p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-mono text-inksoft">
              <span>PRODUCT INGREDIENT SIMILARITY GRAPH</span>
              <span>{edges.length} shared links</span>
            </div>
            <svg viewBox="0 0 480 350" className="w-full h-auto">
              {/* Edges */}
              {edges.map((e, idx) => {
                const a1 = (2 * Math.PI * e.a) / nodes.length - Math.PI / 2;
                const a2 = (2 * Math.PI * e.b) / nodes.length - Math.PI / 2;
                const x1 = cx + rx * Math.cos(a1);
                const y1 = cy + ry * Math.sin(a1);
                const x2 = cx + rx * Math.cos(a2);
                const y2 = cy + ry * Math.sin(a2);
                const isSelected = selectedPair === e;
                return (
                  <g
                    key={idx}
                    className="cursor-pointer"
                    onClick={() => setSelectedPair(e)}
                  >
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isSelected ? "#34d399" : "#94a3b8"}
                      strokeOpacity={isSelected ? 0.95 : Math.max(0.25, e.score / 100)}
                      strokeWidth={isSelected ? 3 : Math.max(1, (e.score / 25))}
                    />
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((n, idx) => {
                const angle = (2 * Math.PI * idx) / nodes.length - Math.PI / 2;
                const x = cx + rx * Math.cos(angle);
                const y = cy + ry * Math.sin(angle);
                const shortName = n.filename.replace(/\.[^/.]+$/, "").slice(0, 10);
                return (
                  <g key={n.filename}>
                    <circle
                      cx={x}
                      cy={y}
                      r={14}
                      fill="#181b20"
                      stroke={n.ingredients.length > 0 ? "#e2e8f0" : "#475569"}
                      strokeWidth={1.5}
                    />
                    <text
                      x={x}
                      y={y + 3}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="8.5"
                      fontFamily="monospace"
                    >
                      {n.ingredients.length}
                    </text>
                    <text
                      x={x}
                      y={y + 24}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Top Similar Pairs */}
          <div className="rounded-[6px] border border-line bg-paper p-3.5 flex flex-col gap-2.5 max-h-[360px] overflow-y-auto">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-inksoft">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Pairwise Similarity Matches</span>
            </div>
            {edges.length === 0 ? (
              <p className="text-[12px] text-inksoft">
                No overlapping exact ingredient tokens detected across the scanned test images.
              </p>
            ) : (
              edges.slice(0, 8).map((e, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedPair(e)}
                  className={`w-full rounded-[5px] border p-2.5 text-left transition-colors ${
                    selectedPair === e
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : "border-line bg-paper2/40 hover:border-ink/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-ink">
                    <span className="truncate">
                      {nodes[e.a].filename} ↔ {nodes[e.b].filename}
                    </span>
                    <span className="shrink-0 font-mono text-emerald-400">{e.score}% match</span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-inksoft">
                    Shared ({e.shared.length}): {e.shared.slice(0, 5).join(", ")}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
