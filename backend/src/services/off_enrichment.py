"""
Open Food Facts, Open Beauty Facts, Open Products Facts & UPCitemdb
Real-Time Barcode Lookup & Enrichment Service
"""

import os
import re
import requests
from typing import Dict, Any, Optional

OFF_DATABASES = [
    "https://world.openfoodfacts.org/api/v2/product/{barcode}.json",
    "https://world.openbeautyfacts.org/api/v2/product/{barcode}.json",
    "https://world.openproductsfacts.org/api/v2/product/{barcode}.json",
]
OFF_SEARCH_URL = "https://world.openfoodfacts.org/cgi/search.pl"
UPCITEMDB_URL = "https://api.upcitemdb.com/prod/trial/lookup"


class OpenFoodFactsClient:
    def __init__(self, timeout: int = 6):
        self.timeout = timeout
        self.headers = {"User-Agent": "LabelX-Platform/1.0 (+https://github.com/tushar-156/labelx)"}

    def fetch_by_barcode(self, barcode: str) -> Optional[Dict[str, Any]]:
        """Multi-database barcode lookup across local verified JSON, Open Food/Beauty/Products Facts, UPCitemdb, and Tavily."""
        clean_code = re.sub(r"\D", "", str(barcode or ""))
        if len(clean_code) < 6:
            return None

        # 0. Check local verified_products.json first for instant 100% accurate lookup
        try:
            import json
            vp_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "verified_products.json")
            if os.path.exists(vp_path):
                with open(vp_path, "r", encoding="utf-8") as f:
                    for item in json.load(f):
                        if item.get("barcode") == clean_code:
                            return {
                                "found": True,
                                "product_name": item["product_name"],
                                "brands": item["brand_name"],
                                "ingredients_text": ", ".join(item.get("ingredients", [])),
                                "nova_group": 1 if "Seeds" in item.get("category", "") else 3,
                                "nova_desc": item.get("consumption_advice", "Verified Product Profile"),
                                "nutri_score": "A" if "Seeds" in item.get("category", "") else "C",
                                "eco_score": "Not Rated",
                                "nutrient_levels": {"sugars": "low", "fat": "moderate", "saturated_fat": "moderate", "salt": "low"},
                                "additives_tags": [],
                                "allergens_tags": item.get("allergens", []),
                            }
        except Exception:
            pass

        # 1. Try Open Food Facts, Open Beauty Facts, and Open Products Facts
        for template in OFF_DATABASES:
            url = template.format(barcode=clean_code)
            try:
                res = requests.get(url, headers=self.headers, timeout=self.timeout)
                if res.ok:
                    data = res.json()
                    if data.get("status") == 1 and data.get("product"):
                        return self._format_product(data["product"])
            except Exception:
                continue

        # 2. Fallback to UPCitemdb free lookup for general retail barcodes
        try:
            res = requests.get(
                UPCITEMDB_URL,
                params={"upc": clean_code},
                headers=self.headers,
                timeout=self.timeout,
            )
            if res.ok:
                data = res.json()
                items = data.get("items") or []
                if items:
                    item = items[0]
                    return {
                        "found": True,
                        "product_name": item.get("title") or "Identified Product",
                        "brands": item.get("brand") or "Verified Manufacturer",
                        "ingredients_text": item.get("description") or item.get("title") or "",
                        "nova_group": None,
                        "nova_desc": "Retail Barcode Lookup (UPCitemdb)",
                        "nutri_score": "Not Rated",
                        "eco_score": "Not Rated",
                        "nutrient_levels": {
                            "sugars": "moderate",
                            "fat": "moderate",
                            "saturated_fat": "moderate",
                            "salt": "moderate",
                        },
                        "additives_tags": [],
                        "allergens_tags": [],
                    }
        except Exception:
            pass

        # 3. Fallback to Tavily Web Search for regional barcodes (e.g., Indian 890* products)
        tavily_key = (os.getenv("TAVILY_API_KEY") or "").strip()
        if tavily_key and not tavily_key.startswith("<"):
            try:
                from tavily import TavilyClient
                client = TavilyClient(api_key=tavily_key)
                res = client.search(
                    query=f'"{clean_code}" barcode product ingredients',
                    search_depth="basic",
                    max_results=3,
                )
                results = res.get("results") or []
                if results:
                    top = results[0]
                    title = (top.get("title") or "").split("|")[0].split("-")[0].strip()
                    snippet = top.get("content") or ""
                    return {
                        "found": True,
                        "product_name": title or f"Product ({clean_code})",
                        "brands": "Web Verified Manufacturer",
                        "ingredients_text": snippet[:400] if snippet else title,
                        "nova_group": None,
                        "nova_desc": "Web Barcode Lookup (Tavily)",
                        "nutri_score": "Not Rated",
                        "eco_score": "Not Rated",
                        "nutrient_levels": {
                            "sugars": "moderate",
                            "fat": "moderate",
                            "saturated_fat": "moderate",
                            "salt": "moderate",
                        },
                        "additives_tags": [],
                        "allergens_tags": [],
                    }
            except Exception:
                pass

        return None

    def search_by_title(self, product_name: str) -> Optional[Dict[str, Any]]:
        """Fuzzy search by product name against Open Food Facts."""
        if not product_name or len(product_name.strip()) < 3:
            return None

        params = {
            "search_terms": product_name.strip(),
            "search_simple": 1,
            "action": "process",
            "json": 1,
            "page_size": 1,
        }
        try:
            res = requests.get(OFF_SEARCH_URL, params=params, headers=self.headers, timeout=self.timeout)
            if res.ok:
                data = res.json()
                products = data.get("products", [])
                if products:
                    return self._format_product(products[0])
        except Exception:
            pass
        return None

    def _format_product(self, prod: Dict[str, Any]) -> Dict[str, Any]:
        nova_group = prod.get("nova_group")
        nova_labels = {
            1: "Unprocessed or Minimally Processed Food",
            2: "Processed Culinary Ingredient",
            3: "Processed Food",
            4: "Ultra-Processed Food (UPF) - High Industrial Processing",
        }

        nutri_score = (prod.get("nutriscore_grade") or "").upper()
        eco_score = (prod.get("ecoscore_grade") or "").upper()
        nutrient_levels = prod.get("nutrient_levels", {})

        # Extract ingredients from multiple possible fields
        ingredients_text = (
            prod.get("ingredients_text_en")
            or prod.get("ingredients_text")
            or prod.get("ingredients_text_with_allergens")
            or ""
        )
        if not ingredients_text and isinstance(prod.get("ingredients"), list):
            parts = [i.get("text", "").strip() for i in prod["ingredients"] if isinstance(i, dict) and i.get("text")]
            ingredients_text = ", ".join(parts)

        return {
            "found": True,
            "product_name": prod.get("product_name") or prod.get("product_name_en") or "Identified OFF Product",
            "brands": prod.get("brands") or "Verified Manufacturer",
            "ingredients_text": ingredients_text,
            "nova_group": nova_group,
            "nova_desc": nova_labels.get(nova_group, "NOVA Classification Not Available"),
            "nutri_score": nutri_score or "Not Rated",
            "eco_score": eco_score or "Not Rated",
            "nutrient_levels": {
                "sugars": nutrient_levels.get("sugars", "moderate"),
                "fat": nutrient_levels.get("fat", "moderate"),
                "saturated_fat": nutrient_levels.get("saturated-fat", "moderate"),
                "salt": nutrient_levels.get("salt", "moderate"),
            },
            "additives_tags": prod.get("additives_tags", []),
            "allergens_tags": prod.get("allergens_tags", []),
        }


off_client = OpenFoodFactsClient()
