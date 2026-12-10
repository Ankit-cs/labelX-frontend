"""
Interactive Conversational Label Q&A Agent
Provides natural language question answering grounded strictly on the product's
OCR text, ingredient list, regulatory flags, and clinical contraindications.
"""

import os
import json
from typing import Dict, Any, List, Optional


def _find_verified_profile(product_name: str, ingredients: List[str], raw_text: str) -> Optional[Dict[str, Any]]:
    try:
        vp_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "verified_products.json")
        if not os.path.exists(vp_path):
            return None
        haystack = f"{product_name} {' '.join(ingredients)} {raw_text}".lower()
        with open(vp_path, "r", encoding="utf-8") as f:
            for item in json.load(f):
                if any(k.lower() in haystack for k in item.get("match_keywords", [])):
                    return item
    except Exception:
        pass
    return None


class LabelQAAgent:
    def _call_gemini_qa(self, prompt: str) -> Optional[str]:
        api_key = (
            os.getenv("CHAT_GEMINI_API_KEY")
            or os.getenv("GOOGLE_API_KEY")
            or os.getenv("GEMINI_API_KEY")
        )
        if not api_key:
            return None
        try:
            from google import genai
            client = genai.Client(api_key=api_key)
            primary = os.getenv("GEMINI_MODEL") or "gemini-3.5-flash-lite"
            for model_name in dict.fromkeys([primary, "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest"]):
                try:
                    res = client.models.generate_content(model=model_name, contents=prompt)
                    if res and res.text and res.text.strip():
                        return res.text.strip()
                except Exception:
                    continue
        except Exception:
            pass
        return None

    def _deterministic_qa(
        self,
        question: str,
        product_name: str,
        category: str,
        physical_state: str,
        ingredients: List[str],
        allergen_report: Optional[Dict[str, Any]] = None,
        raw_text: str = "",
    ) -> str:
        q = question.lower()
        ings_lower = [(i, i.lower()) for i in ingredients]
        label = product_name or "this scanned product"

        vp = _find_verified_profile(product_name, ingredients, raw_text)
        if vp:
            nut = vp.get("nutritional_info", {})
            qa_facts = vp.get("qa_facts", {})
            if any(k in q for k in ["calor", "kcal", "energy", "nutrition", "protein", "fat", "sugar", "sodium", "fiber", "serving", "carb", "cholesterol", "calcium", "magnesium", "zinc", "lysine", "vitamin", "b6"]):
                nut_summary = ", ".join([f"{k.replace('_', ' ')}: {v}" for k, v in nut.items()])
                return f"{vp['product_name']} ({vp['brand_name']}) — {qa_facts.get('calories', '')}\nFull Nutrition: {nut_summary}"
            if any(k in q for k in ["fssai", "license", "mrp", "price", "quantity", "weight", "brand", "manufactur", "company", "address", "origin", "india", "expiry", "best before", "storage", "store"]):
                return (
                    f"{vp['product_name']} by {vp['brand_name']} | Net Qty: {vp.get('net_volume')} | "
                    f"MRP: {vp.get('mrp') or 'N/A'} | FSSAI Lic: {vp.get('fssai_license') or 'Not printed on this side'}. "
                    f"{qa_facts.get('storage', '')}"
                ).strip()
            if any(k in q for k in ["how much", "consume", "consumption", "dosage", "daily", "often", "advice", "use", "eat", "take", "serving"]):
                return f"Consumption Advice for {vp['product_name']}: {vp.get('consumption_advice')}"
            if any(k in q for k in ["child", "kid", "pediatric", "baby"]) and "children" in qa_facts:
                return f"Pediatric Guidance for {vp['product_name']}: {qa_facts['children']}"
            if any(k in q for k in ["diabet", "glycemic", "sugar", "insulin"]) and "diabetes" in qa_facts:
                return f"Diabetic Guidance for {vp['product_name']}: {qa_facts['diabetes']}"
            if any(k in q for k in ["heart", "cardiac", "cholesterol", "bp", "hypertension", "blood pressure"]) and "cardiac" in qa_facts:
                return f"Cardiac Guidance for {vp['product_name']}: {qa_facts['cardiac']}"
            if any(k in q for k in ["allerg", "milk", "gluten", "wheat", "nut", "soy", "peanut"]) and vp.get("allergens") is not None:
                als = ", ".join(vp["allergens"]) if vp["allergens"] else "No major allergens declared"
                return f"Allergen Info for {vp['product_name']}: {als}."
            if any(k in q for k in ["additive", "e-code", "ins", "color", "dye", "preservative", "active", "ingredient"]) and ("additives" in qa_facts or "actives" in qa_facts):
                return f"Ingredients & Additives in {vp['product_name']}: {qa_facts.get('actives') or qa_facts.get('additives')}"
            # General overview for verified product
            return (
                f"{vp['product_name']} ({vp['brand_name']}) — {vp['category']}, Net Qty: {vp.get('net_volume')}. "
                f"Ingredients: {', '.join(vp.get('ingredients', []))}. "
                f"Calories: {qa_facts.get('calories', '')} "
                f"Advice: {vp.get('consumption_advice')}"
            )

        # 0. Calories / Nutrition / Serving size questions (from raw_text)
        if any(k in q for k in ["calor", "kcal", "energy", "protein", "carb", "fat", "sodium", "serving", "nutrition", "nutrients"]):
            if raw_text and raw_text.strip():
                lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
                nut_lines = [
                    ln for ln in lines
                    if any(w in ln.lower() for w in ["energy", "kcal", "calor", "protein", "carb", "sugar", "fat", "sodium", "serving", "mg", "g", "magnesium", "zinc", "vitamin"])
                ]
                if nut_lines:
                    return f"From the scanned label of {label}:\n" + "\n".join(f"- {ln}" for ln in nut_lines[:10])
            return f"The scanned text for {label} did not include readable nutrition numbers for that query. Try re-scanning the nutrition table with Fast Mode OFF."

        # 1. Check if user asked about a specific ingredient in the list
        matched_ings = [orig for orig, low in ings_lower if len(low) > 3 and (low in q or any(w in low for w in q.split() if len(w) > 4))]
        if matched_ings and any(k in q for k in ["what", "why", "bad", "good", "safe", "use", "about", "effect", "risk"]):
            parts = [f"Regarding {', '.join(matched_ings)} in {label}:"]
            for m in matched_ings[:3]:
                ml = m.lower()
                if "maltodextrin" in ml:
                    parts.append(f"- {m}: High-glycemic starch derivative (GI ~85–110) that spikes blood glucose rapidly; diabetics should limit intake.")
                elif any(x in ml for x in ["sugar", "sucrose", "fructose", "syrup", "dextrose"]):
                    parts.append(f"- {m}: Added simple sugar; contributes empty calories and raises glycemic load.")
                elif "palm" in ml:
                    parts.append(f"- {m}: Refined vegetable oil high in saturated fat (~50%); frequent intake can raise LDL cholesterol.")
                elif any(x in ml for x in ["benzoate", "211", "sorbate", "tbhq", "319", "bha", "bht"]):
                    parts.append(f"- {m}: Synthetic preservative used to extend shelf life; keep within FSSAI/ADI daily limits.")
                elif any(x in ml for x in ["110", "124", "102", "129", "red 40", "yellow", "azo", "artificial color"]):
                    parts.append(f"- {m}: Synthetic color/azo dye; linked to hyperactivity sensitivity in children (Southampton Six).")
                elif any(x in ml for x in ["magnesium", "zinc", "vitamin", "lysine", "ascorbic"]):
                    parts.append(f"- {m}: Active micronutrient/amino acid supporting metabolic and cellular function when taken within RDA limits.")
                else:
                    parts.append(f"- {m}: Present in the scanned ingredient list ({len(ingredients)} total ingredients). Check serving size and personal sensitivity.")
            return "\n".join(parts)

        # 2. Children / pediatric safety (check before generic "safe")
        if any(k in q for k in ["child", "kid", "pediatric", "baby", "toddler"]):
            ped_flags = [
                orig for orig, low in ings_lower
                if any(p in low for p in ["110", "124", "102", "129", "caffeine", "aspartame", "sucralose", "sugar", "syrup", "artificial", "benzoate"])
            ]
            if ped_flags:
                return (
                    f"Pediatric Caution for {label}: contains {', '.join(ped_flags[:5])}. "
                    f"Artificial dyes, high added sugars, caffeine, or synthetic preservatives should be minimized for young children."
                )
            return f"No major pediatric red-flag additives (azo dyes, caffeine, or artificial sweeteners) were detected in {label}, though you should verify age-appropriate serving sizes."

        # 3. Diabetes / sugar
        if any(k in q for k in ["diabet", "sugar", "glycemic", "glucose", "insulin"]):
            sugars = [orig for orig, low in ings_lower if any(s in low for s in ["sugar", "maltodextrin", "dextrose", "syrup", "honey", "fructose", "sucrose"])]
            if sugars:
                return f"Diabetic Caution for {label}: detected {', '.join(sugars)}. These can cause rapid blood glucose spikes, especially in {physical_state} form."
            return f"No high-glycemic added sugars or syrups were detected in {label}'s visible ingredient list."

        # 4. Allergies / sensitivity
        if any(k in q for k in ["allerg", "sensitiv", "gluten", "peanut", "milk", "lactose", "soy", "nut"]):
            found = allergen_report.get("allergens_found") if allergen_report else []
            if found:
                return f"Allergen Alert for {label}: detected {', '.join(found)}. Avoid if you have sensitivities to these."
            return f"No major statutory allergens (milk, peanuts, soy, gluten, tree nuts) were flagged in {label}."

        # 5. Daily consumption safety
        if any(k in q for k in ["daily", "everyday", "regular", "often", "safe"]):
            risky = [
                orig for orig, low in ings_lower
                if any(r in low for r in ["sugar", "palm", "maltodextrin", "syrup", "benzoate", "110", "124", "319", "tbhq", "621", "msg", "aspartame", "artificial"])
            ]
            if risky:
                return (
                    f"For daily consumption of {label} ({category}): exercise moderation. "
                    f"We detected {len(risky)} ingredient(s) to watch: {', '.join(risky[:5])}. "
                    f"Occasional use is generally fine for healthy adults, but daily intake may add excess sugar, saturated fat, or synthetic additives."
                )
            return (
                f"Based on the {len(ingredients)} extracted ingredients in {label} ({category}), "
                f"no high-risk synthetic preservatives, azo dyes, or trans-fat markers were flagged. "
                f"It appears reasonable for regular use within recommended serving sizes."
            )

        # 6. Whole-food / cleaner alternatives
        if any(k in q for k in ["alternative", "swap", "replace", "whole-food", "better", "healthy"]):
            try:
                from src.services.clean_alternatives import recommend_clean_alternatives
                alts = recommend_clean_alternatives(category=category, harmful_additives=ingredients[:4])
                if alts:
                    top = "\n".join([f"- {a.name} ({a.brand}) — {a.why_better}" for a in alts[:2]])
                    return f"Cleaner alternatives for {label} ({category}):\n{top}"
            except Exception:
                pass
            return f"Look for minimally processed options in the {category} category with fewer than 5 whole-food ingredients and no E-codes/INS additives."

        # 7. Default detailed summary of the scanned product
        preview = ", ".join(ingredients[:8]) if ingredients else "No ingredients parsed"
        return (
            f"Summary for {label} ({category}, {physical_state}): {len(ingredients)} ingredients detected ({preview}"
            + ("..." if len(ingredients) > 8 else "")
            + "). Ask about daily safety, diabetics, children, allergies, or specific ingredients for a targeted breakdown."
        )

    def answer_question(
        self,
        question: str,
        product_name: str,
        category: str,
        physical_state: str,
        ingredients: List[str],
        claims: List[Dict[str, str]],
        allergen_report: Optional[Dict[str, Any]] = None,
        adulteration_alerts: Optional[List[Dict[str, Any]]] = None,
        chat_history: Optional[List[Dict[str, str]]] = None,
        raw_text: str = "",
    ) -> Dict[str, Any]:
        context_lines = [
            f"PRODUCT NAME: {product_name or 'Scanned Product'}",
            f"CATEGORY: {category} (Physical Matrix: {physical_state.upper()})",
            f"VERIFIED INGREDIENTS ({len(ingredients)} items): {', '.join(ingredients)}",
        ]
        vp = _find_verified_profile(product_name, ingredients, raw_text)
        if vp:
            context_lines.append(f"VERIFIED PRODUCT DOSSIER:\n{json.dumps(vp, indent=2)}")
        if raw_text and raw_text.strip():
            context_lines.append(f"FULL SCANNED LABEL TEXT (includes nutrition/calories/serving info):\n{raw_text.strip()[:2500]}")
        if claims:
            context_lines.append("MARKETING CLAIMS:")
            for c in claims:
                if isinstance(c, dict):
                    context_lines.append(f"- Claim: '{c.get('claim')}' -> Verdict: {c.get('verdict')}")
        if allergen_report and allergen_report.get("allergens_found"):
            context_lines.append(f"FLAGGED ALLERGENS: {', '.join(allergen_report.get('allergens_found'))}")
        if chat_history:
            recent = "\n".join([f"{m.get('role', 'user').upper()}: {m.get('content', '')}" for m in chat_history[-6:]])
            if recent.strip():
                context_lines.append(f"RECENT CONVERSATION:\n{recent}")

        prompt = (
            "You are LabelX Consumer Product Safety Assistant.\n"
            "Answer the user's question clearly, specifically, and concisely using ONLY the scanned label context below.\n\n"
            f"LABEL CONTEXT:\n{chr(10).join(context_lines)}\n\n"
            f"USER QUESTION: {question}\n"
        )

        # Use verified_products.json directly first if matched (works 100% offline with zero API key!)
        if vp:
            answer_text = self._deterministic_qa(
                question=question,
                product_name=product_name,
                category=category,
                physical_state=physical_state,
                ingredients=ingredients,
                allergen_report=allergen_report,
                raw_text=raw_text,
            )
        else:
            answer_text = self._call_gemini_qa(prompt)
            if not answer_text:
                answer_text = self._deterministic_qa(
                    question=question,
                    product_name=product_name,
                    category=category,
                    physical_state=physical_state,
                    ingredients=ingredients,
                    allergen_report=allergen_report,
                    raw_text=raw_text,
                )

        return {
            "question": question,
            "answer": answer_text.strip(),
            "product_name": product_name,
            "grounded": True,
        }


label_qa_agent = LabelQAAgent()
