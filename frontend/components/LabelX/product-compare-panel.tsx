"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeftRight, CheckCircle2, AlertTriangle, Upload, Loader2, Trophy } from "lucide-react";

interface ProductComparePanelProps {
  currentProductName?: string;
  currentIngredientsText?: string;
}

export function ProductComparePanel({
  currentProductName = "Product A (Current Scan)",
  currentIngredientsText = "",
}: ProductComparePanelProps) {
  const [nameA, setNameA] = useState(currentProductName);
  const [ingA, setIngA] = useState(currentIngredientsText);
  const [nameB, setNameB] = useState("Product B (Alternative)");
  const [ingB, setIngB] = useState(
    "Whole Rolled Oats, Almonds, Honey, Cinnamon"
  );
  const [busyOcrB, setBusyOcrB] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [compareResult, setCompareResult] = useState<{ a: any; b: any } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentIngredientsText) {
      const cleaned = currentIngredientsText
        .replace(/^[\s\S]*?Ingredients:\s*/i, "")
        .trim();
      setIngA(cleaned);
    }
    if (currentProductName) {
      setNameA(currentProductName);
    }
  }, [currentIngredientsText, currentProductName]);

  const handleUploadB = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyOcrB(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const directBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
      const ocrUrl = directBackend ? `${directBackend.replace(/\/$/, "")}/extract-label` : "/api/ocr";
      const res = await fetch(ocrUrl, { method: "POST", body: fd });
      const raw = await res.text();
      const data = JSON.parse(raw);
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "OCR extraction failed");
      }
      if (data.data?.product_name) setNameB(data.data.product_name);
      if (Array.isArray(data.data?.ingredients)) {
        setIngB(data.data.ingredients.join(", "));
      }
    } catch (err: any) {
      setError(err?.message || "Failed to extract Product B label");
    } finally {
      setBusyOcrB(false);
    }
  };

  const runComparison = async () => {
    const listA = ingA.split(",").map((s) => s.trim()).filter(Boolean);
    const listB = ingB.split(",").map((s) => s.trim()).filter(Boolean);
    if (listA.length === 0 || listB.length === 0) {
      setError("Enter ingredients for both Product A and Product B to compare.");
      return;
    }

    setComparing(true);
    setError(null);
    try {
      const directBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
      const batchUrl = directBackend ? `${directBackend.replace(/\/$/, "")}/batch-analyze` : "/api/batch";
      const res = await fetch(batchUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([
          { message: nameA, ingredients: listA, skin_type: "normal", expertise_level: "beginner" },
          { message: nameB, ingredients: listB, skin_type: "normal", expertise_level: "beginner" },
        ]),
      });
      const raw = await res.text();
      const data = JSON.parse(raw);
      if (!res.ok || !data.batch_results || data.batch_results.length < 2) {
        throw new Error(data.error || "Comparison failed");
      }
      setCompareResult({ a: data.batch_results[0], b: data.batch_results[1] });
    } catch (err: any) {
      setError(err?.message || "Comparison failed");
    } finally {
      setComparing(false);
    }
  };

  const winner =
    compareResult &&
    (compareResult.a.safety_score > compareResult.b.safety_score
      ? nameA
      : compareResult.b.safety_score > compareResult.a.safety_score
      ? nameB
      : "Tie (Both Equal Safety Score)");

  return (
    <div className="mt-5 rounded-[6px] border border-line bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-ink" />
          <div>
            <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink">
              Side-by-Side Product Comparison
            </h4>
            <p className="text-[11px] text-inksoft">
              Compare two similar products (or old vs. new formulation) to see which one is safer
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {/* Product A */}
        <div className="rounded-[6px] border border-line bg-paper2/40 p-3.5 space-y-2">
          <input
            type="text"
            value={nameA}
            onChange={(e) => setNameA(e.target.value)}
            className="w-full rounded-[4px] border border-line bg-paper px-2.5 py-1.5 text-[12px] font-semibold text-ink focus:border-ink focus:outline-none"
            placeholder="Product A Name"
          />
          <textarea
            value={ingA}
            onChange={(e) => setIngA(e.target.value)}
            rows={3}
            className="w-full rounded-[4px] border border-line bg-paper p-2 font-mono text-[11px] text-ink focus:border-ink focus:outline-none"
            placeholder="Paste Product A ingredients (comma separated)..."
          />
        </div>

        {/* Product B */}
        <div className="rounded-[6px] border border-line bg-paper2/40 p-3.5 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nameB}
              onChange={(e) => setNameB(e.target.value)}
              className="flex-1 rounded-[4px] border border-line bg-paper px-2.5 py-1.5 text-[12px] font-semibold text-ink focus:border-ink focus:outline-none"
              placeholder="Product B Name"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-line bg-paper px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-ink">
              {busyOcrB ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
              <span>{busyOcrB ? "Scanning..." : "Scan Photo"}</span>
              <input type="file" accept="image/*" onChange={handleUploadB} className="hidden" />
            </label>
          </div>
          <textarea
            value={ingB}
            onChange={(e) => setIngB(e.target.value)}
            rows={3}
            className="w-full rounded-[4px] border border-line bg-paper p-2 font-mono text-[11px] text-ink focus:border-ink focus:outline-none"
            placeholder="Paste Product B ingredients or scan its label photo..."
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={runComparison}
          disabled={comparing}
          className="inline-flex items-center gap-1.5 rounded-[5px] bg-ink px-4 py-1.5 text-[12px] font-semibold text-paper hover:opacity-90 disabled:opacity-50"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          {comparing ? "Comparing Formulations..." : "Compare Products"}
        </button>
        {winner && (
          <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-400">
            <Trophy className="h-3.5 w-3.5" /> Better Choice: {winner}
          </span>
        )}
      </div>

      {error && <p className="mt-2 text-[12px] text-red-400">{error}</p>}

      {compareResult && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[
            { label: nameA, data: compareResult.a },
            { label: nameB, data: compareResult.b },
          ].map((col, idx) => {
            const compliant = col.data.rules_report?.is_compliant;
            const violations = col.data.rules_report?.regulatory_violations || [];
            const conflicts = col.data.rules_report?.ingredient_conflicts || [];
            return (
              <div key={idx} className="rounded-[6px] border border-line bg-paper p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-ink">{col.label}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[10px] font-bold ${
                      compliant
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        : "border-red-500/30 bg-red-500/10 text-red-400"
                    }`}
                  >
                    {compliant ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                    {compliant ? "COMPLIANT" : "FLAGGED"}
                  </span>
                </div>
                <div className="flex justify-between text-[12px] text-inksoft">
                  <span>Safety Score</span>
                  <span className="font-mono font-bold text-ink">{col.data.safety_score}%</span>
                </div>
                <div className="flex justify-between text-[12px] text-inksoft">
                  <span>Total Ingredients</span>
                  <span className="font-mono text-ink">{(col.data.ingredients || []).length}</span>
                </div>
                <div className="flex justify-between text-[12px] text-inksoft">
                  <span>Violations / Conflicts</span>
                  <span className="font-mono text-ink">{violations.length + conflicts.length}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
