# Engineering Development Log (Hinglish)

Yeh log hamare project ke development journey, technical decisions, aur major milestones ko chronologically record karta hai. BTP viva me examiners aksar poochte hain ki *"Aapne yeh project step-by-step kaise banaya aur kya-kya challenges aaye?"*—iska poora answer is file me hai.

---

## Phase 1: Baseline Architecture & Biophysics Engine (August - September)

### What Was Built:
1. **Gemini Vision Multimodal OCR**:
   - High-resolution mobile photos ko process karne ke liye spatial heuristic OCR pipeline set ki gayi.
2. **LangGraph 4-Agent Framework**:
   - Supervisor, Research, Analysis, aur Critic Agents ka cyclic DAG state machine banaya gaya.
3. **In Silico Transdermal Biophysics**:
   - Potts-Guy Dermal Permeability formula ($\log K_p$) aur Fickian Diffusion Kinetics implement kiye gaye taaki chemical absorption mathematically calculate ho sake.
4. **Benchmark Suite**:
   - 20 gold-standard formulations par automated tests likhe gaye jo sub-millisecond me run hote hain.

---

## Phase 2: Stanford Diet-Lens Multi-Condition Integration (October)

### Motivation:
- Skincare ke aage badh kar consumer food items aur chronic health patients ke liye safety verify karni thi.

### What Was Built:
1. **`diet_lens_engine.py`**:
   - Stanford University ke Diet-Lens framework ko adapt karke 5 chronic medical conditions ke strict gatekeepers banaye:
     - Diabetic: Hidden sucrose, corn syrups, aur high glycemic starches ko block karna.
     - Hypertension: Low-sodium rule ($< 140\text{ mg}$ per serving) aur hidden MSG detection.
     - Chronic Kidney Disease: Potassium sorbate, phosphates, aur sodium benzoate filter.
     - Celiac Disease: Hidden gluten (*Triticum*, *Secale*, *Hordeum*) unmasker.
     - Vegetarian/Vegan: Carmine, tallow, aur animal gelatins ko intercept karna.
2. **Frontend Card**:
   - `diet-lens-verdict.tsx` banaya gaya jo 1-click me user ko green certified ya red contraindication dikhata hai.

---

## Phase 3: FCI 4-Stage Optical Enhancer & Stamp Verifier (October - November)

### Motivation:
- Real world me log camera se jo photo lete hain woh aksar blurry hoti hai, shadow hoti hai, ya glare hota hai, jiski wajah se OCR fail ho sakta hai.

### What Was Built:
1. **`image_enhancer.py`**:
   - 4-Stage optical pipeline:
     - Stage 1: Contrast equalization aur dynamic range stretching.
     - Stage 2: Laplacian variance sharpness score calculation.
     - Stage 3: Illumination uniformity normalization.
     - Stage 4: Geometric circularity calculation ($C = \frac{4\pi \cdot \text{Area}}{\text{Perimeter}^2}$) for FSSAI green vegetarian dots.
2. **Robust Fallback**:
   - Pure Pillow (PIL), NumPy, aur Scipy se build kiya gaya taaki server par bina OpenCV ke bhi 100% reliable chale.
3. **Frontend Modal**:
   - `image-enhancer-modal.tsx` banaya gaya jahan user original vs enhanced image aur sharpness metrics visually dekh sakta hai.

---

## Phase 4: Food-Label-Analyzer Modules (November)

### Motivation:
- European multi-language products, front-of-pack traffic lights, aur whole-food recipe swaps ko support karna.

### What Was Built:

1. **UK FSA / WHO Traffic Lights (`traffic_light_engine.py`)**:
   - Fat, saturated fat, sugar, aur salt ko official thresholds ke hisaab se Green, Amber, aur Red rating dena with Reference Intake % ($\text{RI}\%$).
2. **Multilingual European Allergen Resolver (`botanical_alias_resolver.py`)**:
   - French (*arachides*, *blé*, *lait*), German (*Weizen*, *Milch*, *Soja*), aur Spanish synonyms ko standard allergen index me map kiya.
3. **Clean Kitchen Recipe Swaps (`diy_recipe_generator.py`)**:
   - Processed food ki jagah ghar me 10-minute me banne wale clean whole-food kitchen options generate karna.
4. **Barcode API & Intake History**:
   - Open Food Facts barcode direct lookup endpoint (`/barcode/{code}`) aur daily food diary tracking drawer.

---

## Phase 5: IngreScan-AI Integration (November)

### Motivation:
- #LabelPadhegaIndia consumer literacy movement, descending order quantity buster, aur maltodextrin greenwashing debunker ko embed karna.

### What Was Built:
1. **`label_padhega_engine.py`**:
   - **FSSAI Descending Hierarchy**: Top 3 ingredients ko check karke unmask karna ki product ka 70% volume refined flour, palm oil, ya sugar toh nahi.
   - **Greenwashing Debunker**: Side-by-side strikes: Claimed *Sugar-Free* $\to$ Actual *Maltodextrin (GI 185)*.
   - **Southampton Six Pediatric Warning**: Artificial azo dyes (*Tartrazine E102, Sunset Yellow E110*) par child hyperactivity alert.
   - **Temporal Tripartite Health Matrix**: Har ingredient ko Short-Term (0-24h), Long-Term (Chronic), aur Side Effects me categorize karna with direct PubMed IDs aur WHO citations.
2. **In-Line Conversational Chatbot (`inline-product-chat.tsx`)**:
   - Results page par hi embedded chatbot jahan user prompt chips click karke ya type karke product ke bare me questions pooch sakta hai (`/chat/product-qa`).

---

## Phase 6: Codebase Hardening, Cleanups & Documentation (Current)

### What Was Done:
1. Obsolete cosmetic selfie scan endpoints aur temporary day-test scripts ko clean kiya gaya.
2. Centralized `.gitignore` implement kiya gaya.
3. Next.js 16 build cache refresh kiya gaya (`tsc --noEmit` exit code 0).
4. Academic and team documentation (README, Hinglish architecture, formulas, agent guides) finalize kiya gaya.
