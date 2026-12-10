"use client";

import React, { useState } from "react";
import { ShieldAlert, ShieldCheck, Activity, Layers, UploadCloud, Play, CheckCircle2, AlertTriangle } from "lucide-react";

interface ComplianceRiskDashboardProps {
  structuredData: any;
  extractedText: string;
  onInspectChemical?: (name: string) => void;
}

const SAMPLE_BATCH_TEXT = `Choco Crunch Biscuits | Wheat Flour, Sugar, Refined Palm Oil, Invert Syrup, INS 503, Artificial Flavour
Energy Cola Drink | Carbonated Water, High Fructose Corn Syrup, Caramel Color E150d, Phosphoric Acid E338, Caffeine, Sodium Benzoate E211
Whole Rolled Oats | 100% Wholegrain Rolled Oats
Instant Noodles | Refined Wheat Flour (Maida), Palm Oil, Salt, Monosodium Glutamate (E621), Guar Gum, TBHQ (E319)
Vitamin C Serum | Aqua, Ascorbic Acid, Propanediol, Tocopherol, Ferulic Acid`;

export function ComplianceRiskDashboard({ structuredData, extractedText, onInspectChemical }: ComplianceRiskDashboardProps) {
  const [batchInput, setBatchInput] = useState(SAMPLE_BATCH_TEXT);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchResults, setBatchResults] = useState<any[] | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [customChemSearch, setCustomChemSearch] = useState("");

  const complianceScore = Number(
    structuredData?.compliance?.risk_score?.overall_score ??
      structuredData?.overall_score ??
      85
  );
  const riskScore = Math.max(0, Math.min(100, 100 - complianceScore));
  const flaggedList = structuredData?.flagged_ingredients || [];
  const extractedIngredientsList: string[] =
    structuredData?.compliance?.label_data?.ingredients ||
    (extractedText
      ? extractedText
          .replace(/^[\s\S]*?Ingredients:\s*/i, "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : []);
  const totalIngredients = extractedIngredientsList.length || flaggedList.length;

  const violations = structuredData?.compliance?.regulatory_violations || [];
  const conflicts = structuredData?.compliance?.ingredient_conflicts || [];
  const alertCount = flaggedList.length + violations.length + conflicts.length;

  const safeCount = Math.max(0, totalIngredients - flaggedList.length);
  const avoidCount = flaggedList.filter((i: any) => i.recommendation === "AVOID").length;
  const cautionCount = Math.max(0, flaggedList.length - avoidCount);

  const safePct = totalIngredients > 0 ? Math.round((safeCount / totalIngredients) * 100) : 100;
  const cautionPct = totalIngredients > 0 ? Math.round((cautionCount / totalIngredients) * 100) : 0;
  const avoidPct = totalIngredients > 0 ? Math.round((avoidCount / totalIngredients) * 100) : 0;

  const runBatchScan = async () => {
    const lines = batchInput
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setBatchLoading(true);
    setBatchError(null);
    try {
      const payload = lines.map((line) => {
        const [namePart, ingPart] = line.includes("|") ? line.split("|", 2) : ["Batch Product", line];
        const ingredients = ingPart
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        return {
          message: namePart.trim(),
          ingredients,
          skin_type: "normal",
          expertise_level: "beginner",
        };
      });

      const directBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
      const batchUrl = directBackend ? `${directBackend.replace(/\/$/, "")}/batch-analyze` : "/api/batch";
      const res = await fetch(batchUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const raw = await res.text();
      const data = JSON.parse(raw);
      if (!res.ok || data.ok === false) {
        throw new Error(data.error || `Batch analysis failed (${res.status})`);
      }
      setBatchResults(data.batch_results || []);
    } catch (err: any) {
      setBatchError(err?.message || "Failed to run batch analysis");
    } finally {
      setBatchLoading(false);
    }
  };

  const handleBatchFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    setBatchInput(text);
  };

  const batchCompliantCount = batchResults
    ? batchResults.filter((r) => r.rules_report?.is_compliant).length
    : 0;

  return (
    <div className="mt-5 space-y-5">
      {/* Executive Compliance & Risk Dashboard */}
      <div className="rounded-[6px] border border-line bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-ink" />
            <div>
              <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink">
                Compliance &amp; Risk Dashboard
              </h4>
              <p className="text-[11px] text-inksoft">
                Real-time formulation risk telemetry, watchlist matches &amp; regulatory compliance
              </p>
            </div>
          </div>
          <span className="rounded-[4px] border border-line bg-paper2 px-2 py-0.5 font-mono text-[10px] font-semibold text-inksoft">
            LIVE TELEMETRY
          </span>
        </div>

        {/* 4 KPI Cards */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-[6px] border border-red-500/30 bg-red-500/10 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-inksoft">
              <span>Overall Risk Score</span>
              <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-red-400">{riskScore}%</div>
            <div className="mt-1 text-[10px] font-medium text-red-300/90">
              {riskScore >= 40 ? "High Attention Needed" : riskScore >= 15 ? "Moderate Risk" : "Low Risk Profile"}
            </div>
          </div>

          <div className="rounded-[6px] border border-amber-500/30 bg-amber-500/10 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-inksoft">
              <span>Pending Alerts</span>
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-amber-400">{alertCount}</div>
            <div className="mt-1 text-[10px] font-medium text-amber-300/90">
              {flaggedList.length} flagged, {violations.length} violations
            </div>
          </div>

          <div className="rounded-[6px] border border-line bg-paper2/60 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-inksoft">
              <span>Compounds Audited</span>
              <Layers className="h-3.5 w-3.5 text-ink" />
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-ink">{totalIngredients}</div>
            <div className="mt-1 text-[10px] font-medium text-inksoft">
              Extracted &amp; cross-checked
            </div>
          </div>

          <div className="rounded-[6px] border border-emerald-500/30 bg-emerald-500/10 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-inksoft">
              <span>Compliance Score</span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-400">{complianceScore}%</div>
            <div className="mt-1 text-[10px] font-medium text-emerald-300/90">
              {complianceScore >= 75 ? "Within Safe Threshold" : "Requires Reformulation"}
            </div>
          </div>
        </div>

        {/* Recommended Consumption & Serving Advice */}
        <div
          className={`mt-3 rounded-[6px] border p-3.5 ${
            riskScore >= 40 || avoidCount > 0
              ? "border-red-500/30 bg-red-500/10"
              : riskScore >= 15 || cautionCount > 0
              ? "border-amber-500/30 bg-amber-500/10"
              : "border-emerald-500/30 bg-emerald-500/10"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-ink">
              Recommended Consumption &amp; Frequency Advice
            </span>
            <span className="rounded-[4px] border border-line bg-paper px-2 py-0.5 font-mono text-[10px] font-bold text-ink">
              {riskScore >= 40 || avoidCount > 0
                ? "MAX 1x / WEEK (OR AVOID)"
                : riskScore >= 15 || cautionCount > 0
                ? "2–3x / WEEK (MODERATION)"
                : "SAFE FOR DAILY USE (1–2 SERVINGS/DAY)"}
            </span>
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-inksoft">
            {riskScore >= 40 || avoidCount > 0
              ? `Caution: ${avoidCount} high-risk or restricted ingredient(s) detected. Avoid daily consumption, especially for children or sensitive groups—consider switching to a cleaner alternative below.`
              : riskScore >= 15 || cautionCount > 0
              ? `Moderate profile: Stick to 1 standard serving up to 2–3 times per week. Keep daily added sugar under 25g and sodium under 2,000mg (WHO guidelines).`
              : `Clean formulation: Suitable for regular daily consumption within the recommended label serving size.`}
          </p>
        </div>

        {/* Visual Distribution & Regulatory Watchlist */}
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="rounded-[6px] border border-line bg-paper2/50 p-3.5">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-inksoft">
              Quick Statistics (Ingredient Breakdown)
            </div>
            <div className="mt-3 space-y-2.5 text-[11px]">
              <div>
                <div className="flex justify-between font-medium text-ink">
                  <span>Safe / Cleared ({safeCount})</span>
                  <span className="font-mono">{safePct}%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-line/40">
                  <div className="h-full bg-emerald-500" style={{ width: `${safePct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium text-ink">
                  <span>Caution / Moderate ({cautionCount})</span>
                  <span className="font-mono">{cautionPct}%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-line/40">
                  <div className="h-full bg-amber-500" style={{ width: `${cautionPct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium text-ink">
                  <span>High Risk / Avoid ({avoidCount})</span>
                  <span className="font-mono">{avoidPct}%</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-line/40">
                  <div className="h-full bg-red-500" style={{ width: `${avoidPct}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[6px] border border-line bg-paper2/50 p-3.5">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-inksoft">
              Regulatory Watchlist Checks
            </div>
            <div className="mt-2.5 space-y-2 text-[12px]">
              <div className="flex items-center justify-between rounded-[4px] border border-line/60 bg-card px-3 py-1.5">
                <span className="font-medium text-ink">FSSAI Additive Limits</span>
                <span className="font-mono text-[11px] font-bold text-ink">{violations.length} flags</span>
              </div>
              <div className="flex items-center justify-between rounded-[4px] border border-line/60 bg-card px-3 py-1.5">
                <span className="font-medium text-ink">EFSA / EU Watchlist</span>
                <span className="font-mono text-[11px] font-bold text-ink">{avoidCount} restricted</span>
              </div>
              <div className="flex items-center justify-between rounded-[4px] border border-line/60 bg-card px-3 py-1.5">
                <span className="font-medium text-ink">FDA / Chemical Conflicts</span>
                <span className="font-mono text-[11px] font-bold text-ink">{conflicts.length} conflicts</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chemical Structure Visualizer (All Extracted Compounds + Search) */}
      {onInspectChemical && (
        <div className="rounded-[6px] border border-line bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div>
              <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink">
                2D Chemical Structure Visualizer
              </h4>
              <p className="text-[11px] text-inksoft">
                Click any extracted ingredient below or enter a chemical name to inspect its 2D molecular structure &amp; PubChem properties
              </p>
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={customChemSearch}
              onChange={(e) => setCustomChemSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && customChemSearch.trim()) {
                  onInspectChemical(customChemSearch.trim());
                }
              }}
              placeholder="Type any chemical (e.g. Citric Acid, Sodium Benzoate, Caffeine, Sugar)..."
              className="flex-1 rounded-[5px] border border-line bg-paper px-3 py-1.5 text-[12px] text-ink placeholder:text-inksoft focus:border-ink focus:outline-none"
            />
            <button
              type="button"
              onClick={() => customChemSearch.trim() && onInspectChemical(customChemSearch.trim())}
              className="rounded-[5px] bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-paper hover:opacity-90"
            >
              Visualize
            </button>
          </div>

          {extractedIngredientsList.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {extractedIngredientsList.map((ing, i) => (
                <button
                  key={`${ing}-${i}`}
                  type="button"
                  onClick={() => onInspectChemical(ing)}
                  className="rounded-[4px] border border-line bg-paper2 px-2.5 py-1 text-[11px] font-medium text-ink hover:border-ink hover:bg-ink hover:text-paper transition-colors"
                >
                  {ing}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Enterprise Batch Intelligence */}
      <div className="rounded-[6px] border border-line bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink">
              Enterprise Batch Intelligence (/batch-analyze)
            </h4>
            <p className="text-[11px] text-inksoft">
              Audit multiple product formulations in one click (Format: Product Name | Ingredient 1, Ingredient 2, ...)
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-line bg-paper2 px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-ink/60">
            <UploadCloud className="h-3.5 w-3.5" />
            Upload .CSV/.TXT
            <input type="file" accept=".txt,.csv" onChange={handleBatchFileUpload} className="hidden" />
          </label>
        </div>

        <textarea
          value={batchInput}
          onChange={(e) => setBatchInput(e.target.value)}
          rows={4}
          className="mt-3 w-full rounded-[6px] border border-line bg-paper p-2.5 font-mono text-[11px] text-ink placeholder:text-inksoft focus:border-ink focus:outline-none"
          placeholder="Product Name | Ingredient 1, Ingredient 2..."
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={runBatchScan}
            disabled={batchLoading}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-paper hover:opacity-90 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {batchLoading ? "Running Batch Audit..." : "Run Batch Compliance Scan"}
          </button>
          {batchResults && (
            <span className="font-mono text-[11px] font-semibold text-inksoft">
              Batch Summary: {batchCompliantCount}/{batchResults.length} Compliant
            </span>
          )}
        </div>

        {batchError && (
          <p className="mt-2 text-[12px] font-medium text-red-400">{batchError}</p>
        )}

        {batchResults && batchResults.length > 0 && (
          <div className="mt-3 overflow-x-auto rounded-[6px] border border-line bg-paper">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-line bg-paper2 text-[10.5px] font-mono uppercase text-inksoft">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2">Ingredients</th>
                  <th className="px-3 py-2">Score</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {batchResults.map((item, idx) => {
                  const ok = item.rules_report?.is_compliant;
                  return (
                    <tr key={item.sessionId || idx}>
                      <td className="px-3 py-2 font-semibold text-ink">{item.product}</td>
                      <td className="px-3 py-2 text-inksoft">{(item.ingredients || []).length} items</td>
                      <td className="px-3 py-2 font-mono font-bold text-ink">{item.safety_score}%</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[10px] font-bold ${
                            ok
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                              : "border-red-500/30 bg-red-500/10 text-red-400"
                          }`}
                        >
                          {ok ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                          {ok ? "COMPLIANT" : "NON-COMPLIANT"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
