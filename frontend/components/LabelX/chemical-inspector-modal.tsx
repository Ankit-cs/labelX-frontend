"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, FlaskConical, ExternalLink, Loader2, Box, Image as ImageIcon, CheckCircle2, AlertTriangle, Info, Plus, Minus, Maximize2, Minimize2, RotateCcw } from "lucide-react";

interface ChemicalInspectorModalProps {
  chemicalName: string | null;
  onClose: () => void;
}

interface PubChemProps {
  MolecularFormula?: string;
  MolecularWeight?: string;
  IUPACName?: string;
  CanonicalSMILES?: string;
  CID?: number;
}

interface ChemicalBrief {
  uses: string;
  advantages: string[];
  disadvantages: string[];
}

const KNOWN_CHEMICAL_BRIEFS: Record<string, ChemicalBrief> = {
  "sodium benzoate": {
    uses: "Synthetic preservative (E211) used in acidic foods, sodas, pickles, and personal care products to prevent mold, yeast, and bacterial growth.",
    advantages: ["Extends shelf life", "Prevents spoilage & foodborne microbes"],
    disadvantages: ["Can form trace benzene when combined with Vitamin C (ascorbic acid) under heat/light", "May trigger hyperactivity or allergic sensitivity in sensitive individuals"],
  },
  "citric acid": {
    uses: "Weak organic acid (E330) naturally found in citrus fruits; used as an acidulant, flavoring agent, pH adjuster, and antioxidant.",
    advantages: ["Naturally occurring and generally recognized as safe (GRAS)", "Boosts antioxidant stability and preserves freshness"],
    disadvantages: ["High concentrations can erode tooth enamel", "May cause mild skin/eye irritation in concentrated topical use"],
  },
  "caffeine": {
    uses: "Central nervous system stimulant used in beverages, energy drinks, and pain-relief formulations.",
    advantages: ["Increases alertness and reduces fatigue", "Enhances physical endurance and focus"],
    disadvantages: ["Excess intake causes jitteriness, insomnia, and elevated heart rate", "Not recommended for children or pregnant individuals in high doses"],
  },
  "ascorbic acid": {
    uses: "Vitamin C (E300); used as an essential nutrient, antioxidant preservative in food, and brightening active in skincare.",
    advantages: ["Strong antioxidant that supports immune & collagen health", "Prevents oxidation and browning in packaged foods"],
    disadvantages: ["Unstable in light/air", "Can react with benzoate preservatives under high heat"],
  },
  "sugar": {
    uses: "Sucrose sweetener used for taste, texture, bulk, and preservation in foods and syrups.",
    advantages: ["Provides quick energy", "Acts as a natural humectant and preservative in jams"],
    disadvantages: ["High glycemic impact; spikes blood glucose", "Excess intake linked to obesity, dental caries, and metabolic risk"],
  },
  "sucrose": {
    uses: "Table sugar; used as a primary sweetener and bulking agent.",
    advantages: ["Quick energy source and clean flavor profile"],
    disadvantages: ["High glycemic load; unsuitable in excess for diabetics"],
  },
  "maltodextrin": {
    uses: "Polysaccharide food additive derived from starch; used as a thickener, filler, and carrier for flavors.",
    advantages: ["Improves texture and dissolves easily", "Provides fast-absorbing carbohydrates for athletes"],
    disadvantages: ["Very high glycemic index (GI ~85–110), causing rapid blood sugar spikes", "May alter gut microbiota in high amounts"],
  },
  "monosodium glutamate": {
    uses: "Flavor enhancer (E621 / MSG) that provides savory umami taste in snacks, noodles, and soups.",
    advantages: ["Enhances savory flavor while allowing lower sodium/salt levels"],
    disadvantages: ["May trigger headaches, flushing, or sensitivity in MSG-sensitive people", "Often associated with ultra-processed foods"],
  },
  "palm oil": {
    uses: "Edible vegetable oil used for crispiness, stability, and shelf life in snacks, biscuits, and spreads.",
    advantages: ["Heat-stable and semi-solid at room temperature without trans-fat hydrogenation"],
    disadvantages: ["High in saturated fat (~50%), which can raise LDL cholesterol", "Environmental deforestation concerns"],
  },
  "aspartame": {
    uses: "Artificial non-nutritive sweetener (E951) used in diet sodas and sugar-free products.",
    advantages: ["~200x sweeter than sugar with negligible calories", "Does not spike blood sugar"],
    disadvantages: ["Unsafe for people with phenylketonuria (PKU)", "WHO/IARC classified as Group 2B (possibly carcinogenic) at high intake"],
  },
};

declare global {
  interface Window {
    $3Dmol?: any;
  }
}

function load3DmolScript(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject("No window");
  if (window.$3Dmol) return Promise.resolve(window.$3Dmol);
  return new Promise((resolve, reject) => {
    const existing = document.getElementById("script-3dmol");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.$3Dmol));
      existing.addEventListener("error", reject);
      return;
    }
    const script = document.createElement("script");
    script.id = "script-3dmol";
    script.src = "https://3dmol.org/build/3Dmol-min.js";
    script.async = true;
    script.onload = () => resolve(window.$3Dmol);
    script.onerror = () => reject(new Error("Failed to load 3Dmol.js"));
    document.head.appendChild(script);
  });
}

export function ChemicalInspectorModal({ chemicalName, onClose }: ChemicalInspectorModalProps) {
  const [loading, setLoading] = useState(false);
  const [props, setProps] = useState<PubChemProps | null>(null);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [sdfData, setSdfData] = useState<string | null>(null);
  const [wikiSummary, setWikiSummary] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);
  const glViewerRef = useRef<any>(null);

  const cleanName = chemicalName
    ? chemicalName
        .replace(/\([^)]*\)/g, "")
        .replace(/\b(?:INS|E)\s*\d+[a-z]?\b/gi, "")
        .trim() || chemicalName.trim()
    : "";

  const knownBrief = cleanName
    ? KNOWN_CHEMICAL_BRIEFS[cleanName.toLowerCase()] ||
      Object.entries(KNOWN_CHEMICAL_BRIEFS).find(([k]) =>
        cleanName.toLowerCase().includes(k)
      )?.[1] ||
      null
    : null;

  useEffect(() => {
    if (!cleanName) return;
    let cancelled = false;
    setLoading(true);
    setProps(null);
    setSdfData(null);
    setWikiSummary(null);
    setImgError(false);
    setErrorMsg(null);
    setViewMode("3d");

    const encoded = encodeURIComponent(cleanName);
    const propUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encoded}/property/MolecularFormula,MolecularWeight,IUPACName,CanonicalSMILES/JSON`;
    const sdf3dUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encoded}/SDF?record_type=3d`;
    const sdf2dUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encoded}/SDF`;
    const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`;

    Promise.allSettled([
      fetch(propUrl).then((r) => (r.ok ? r.json() : Promise.reject())),
      fetch(sdf3dUrl)
        .then((r) => (r.ok ? r.text() : Promise.reject()))
        .catch(() => fetch(sdf2dUrl).then((r) => (r.ok ? r.text() : Promise.reject()))),
      fetch(wikiUrl).then((r) => (r.ok ? r.json() : Promise.reject())),
    ])
      .then(([propRes, sdfRes, wikiRes]) => {
        if (cancelled) return;
        if (propRes.status === "fulfilled") {
          const item = propRes.value?.PropertyTable?.Properties?.[0];
          if (item) setProps(item);
        }
        if (wikiRes.status === "fulfilled" && wikiRes.value?.extract) {
          setWikiSummary(wikiRes.value.extract);
        }
        if (sdfRes.status === "fulfilled" && sdfRes.value) {
          setSdfData(sdfRes.value);
        } else {
          setViewMode("2d");
          if (propRes.status === "rejected") {
            setErrorMsg(
              "No exact single-molecule match in PubChem (this ingredient may be a whole-food extract or mixture)."
            );
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cleanName]);

  useEffect(() => {
    if (viewMode !== "3d" || !sdfData || !viewerRef.current) return;
    let disposed = false;

    load3DmolScript()
      .then(($3Dmol) => {
        if (disposed || !viewerRef.current || !$3Dmol) return;
        viewerRef.current.innerHTML = "";
        const viewer = $3Dmol.createViewer(viewerRef.current, {
          backgroundColor: "#0f1115",
        });
        glViewerRef.current = viewer;
        viewer.addModel(sdfData, "sdf");
        viewer.setStyle({}, { stick: { radius: 0.16, colorscheme: "Jmol" }, sphere: { scale: 0.28, colorscheme: "Jmol" } });
        viewer.zoomTo();
        viewer.render();
        viewer.spin("y", 0.6);
      })
      .catch(() => {
        if (!disposed) setViewMode("2d");
      });

    return () => {
      disposed = true;
      glViewerRef.current = null;
    };
  }, [viewMode, sdfData, expanded]);

  const handleZoom = (factor: number) => {
    if (glViewerRef.current) {
      glViewerRef.current.zoom(factor);
      glViewerRef.current.render();
    }
  };

  const handleResetView = () => {
    if (glViewerRef.current) {
      glViewerRef.current.zoomTo();
      glViewerRef.current.render();
    }
  };

  if (!chemicalName) return null;

  const pngUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(
    cleanName
  )}/PNG?image_size=320x320`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className={`relative max-h-[92vh] w-full overflow-y-auto rounded-[8px] border border-line bg-card p-5 shadow-2xl transition-all ${expanded ? "max-w-4xl" : "max-w-xl"}`}>
        <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-ink" />
            <div>
              <h3 className="text-[15px] font-bold text-ink">{chemicalName}</h3>
              <p className="text-[11px] text-inksoft">
                3D Molecular Structure, Uses, Advantages &amp; Disadvantages
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chemical inspector"
            className="rounded-[4px] p-1 text-inksoft hover:bg-paper2 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3D / 2D Toggle */}
        <div className="mt-3 flex items-center justify-between">
          <div className="inline-flex rounded-[5px] border border-line bg-paper p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              disabled={!sdfData}
              className={`inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 font-semibold transition-colors ${
                viewMode === "3d" ? "bg-ink text-paper" : "text-inksoft hover:text-ink disabled:opacity-40"
              }`}
            >
              <Box className="h-3 w-3" /> 3D Interactive
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 font-semibold transition-colors ${
                viewMode === "2d" ? "bg-ink text-paper" : "text-inksoft hover:text-ink"
              }`}
            >
              <ImageIcon className="h-3 w-3" /> 2D Structure
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            {viewMode === "3d" && sdfData && (
              <>
                <button
                  type="button"
                  onClick={() => handleZoom(1.25)}
                  title="Zoom In (+)"
                  className="rounded-[4px] border border-line bg-paper px-2 py-1 text-[11px] font-bold text-ink hover:bg-ink hover:text-paper"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoom(0.8)}
                  title="Zoom Out (-)"
                  className="rounded-[4px] border border-line bg-paper px-2 py-1 text-[11px] font-bold text-ink hover:bg-ink hover:text-paper"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset View"
                  className="rounded-[4px] border border-line bg-paper px-2 py-1 text-[11px] font-bold text-ink hover:bg-ink hover:text-paper"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              title={expanded ? "Collapse" : "Expand"}
              className="rounded-[4px] border border-line bg-paper px-2 py-1 text-[11px] font-bold text-ink hover:bg-ink hover:text-paper"
            >
              {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-col items-center">
          {loading ? (
            <div className="flex h-56 w-full items-center justify-center rounded-[6px] border border-line bg-paper2/50">
              <Loader2 className="h-6 w-6 animate-spin text-inksoft" />
            </div>
          ) : viewMode === "3d" && sdfData ? (
            <div
              ref={viewerRef}
              className={`relative w-full overflow-hidden rounded-[6px] border border-line bg-[#0f1115] ${expanded ? "h-96" : "h-60"}`}
            />
          ) : !imgError ? (
            <div className="flex h-52 w-full items-center justify-center rounded-[6px] border border-line bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pngUrl}
                alt={`2D chemical structure of ${cleanName}`}
                className="max-h-44 object-contain"
                onError={() => setImgError(true)}
              />
            </div>
          ) : (
            <div className="flex h-36 w-full items-center justify-center rounded-[6px] border border-dashed border-line bg-paper2/40 p-4 text-center text-[12px] text-inksoft">
              {errorMsg || "Molecular structure unavailable for this ingredient."}
            </div>
          )}

          {/* Uses, Advantages & Disadvantages */}
          {(knownBrief || wikiSummary) && (
            <div className="mt-4 w-full space-y-3 rounded-[6px] border border-line bg-paper2/40 p-3.5 text-[12px]">
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <Info className="h-3.5 w-3.5 text-inksoft" />
                  <span>Uses &amp; Role in Products</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-inksoft">
                  {knownBrief?.uses || wikiSummary}
                </p>
              </div>

              {knownBrief && (
                <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-line/60">
                  <div>
                    <div className="flex items-center gap-1 font-semibold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Advantages</span>
                    </div>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-[11px] text-inksoft">
                      {knownBrief.advantages.map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 font-semibold text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Disadvantages / Risks</span>
                    </div>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-[11px] text-inksoft">
                      {knownBrief.disadvantages.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Molecular Properties */}
          {props && (
            <div className="mt-3 w-full space-y-2 rounded-[6px] border border-line bg-paper2/40 p-3 text-[12px]">
              {props.MolecularFormula && (
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-inksoft">Formula</span>
                  <span className="font-mono font-bold text-ink">{props.MolecularFormula}</span>
                </div>
              )}
              {props.MolecularWeight && (
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-inksoft">Molecular Weight</span>
                  <span className="font-mono text-ink">{props.MolecularWeight} g/mol</span>
                </div>
              )}
              {props.IUPACName && (
                <div className="flex flex-col gap-0.5 border-t border-line/60 pt-1">
                  <span className="font-semibold text-inksoft">IUPAC Name</span>
                  <span className="break-words text-[11px] text-ink">{props.IUPACName}</span>
                </div>
              )}
              {props.CanonicalSMILES && (
                <div className="flex flex-col gap-0.5 border-t border-line/60 pt-1">
                  <span className="font-semibold text-inksoft">SMILES</span>
                  <span className="break-all font-mono text-[10px] text-inksoft">{props.CanonicalSMILES}</span>
                </div>
              )}
              {props.CID && (
                <a
                  href={`https://pubchem.ncbi.nlm.nih.gov/compound/${props.CID}#section=3D-Conformer`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-ink underline hover:text-inksoft"
                >
                  Open 3D Conformer on PubChem <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
