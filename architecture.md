# System Architecture & Layered Design (Hinglish)

Yeh document hamare LabelX platform ke 5-Layer Architectural Design ko Hinglish me detailed way me explain karta hai.

---

## 1. High-Level 5-Layer Platform Overview

Hamara system ek monolithic ya loose script nahi hai. Yeh 5 decoupled computational layers me divided hai:

```
+-------------------------------------------------------------------------+
| LAYER 1: PRESENTATION WORKSTATION (Next.js 16 + React 19)              |
| - Camera scan & barcode input                                           |
| - Traffic light cards, Stanford Diet verdict, Label Padhega India card |
| - 2D/3D molecular structure visualizer                                  |
| - In-line product Q&A chatbot                                           |
+------------------------------------+------------------------------------+
                                     |  HTTP REST / JSON
+------------------------------------v------------------------------------+
| LAYER 2: MULTI-AGENT STATE MACHINE (LangGraph + Gemini)                 |
| - Cyclic orchestration (Supervisor -> Research -> Analysis -> Critic)  |
| - 5-stage quality validation gates & self-correction                    |
+------------------------------------+------------------------------------+
                                     |  Service Dispatch
+------------------------------------v------------------------------------+
| LAYER 3: DETERMINISTIC RULES & CLINICAL SAFETY ENGINES                  |
| - Stanford Diet-Lens Multi-Condition Gatekeeper                         |
| - #LabelPadhegaIndia Descending Hierarchy & Greenwashing Debunker      |
| - UK FSA / WHO Front-of-Pack Traffic Lights                             |
| - Clean Whole-Food DIY Recipe Swaps Generator                           |
| - European Multilingual Allergen Unmasker (FR, DE, ES)                  |
+------------------------------------+------------------------------------+
                                     |  Image Bytes & Mathematical Matrix
+------------------------------------v------------------------------------+
| LAYER 4: COMPUTER VISION & OPTICAL ARTIFACT PIPELINE                    |
| - 4-stage optical enhancement (Contrast normalization, unsharp masking) |
| - Laplacian edge sharpness diagnostics (Variance calculation)          |
| - Circularity verification for statutory seals (Green dot circularity)  |
+------------------------------------+------------------------------------+
                                     |  SQL Queries & Vector Cosine Distance
+------------------------------------v------------------------------------+
| LAYER 5: DATA PERSISTENCE & HYBRID RETRIEVAL STORAGE                    |
| - SQLite / PostgreSQL (User history, scan sessions, cumulative intake) |
| - Redis (Fast profile caching & session state)                         |
| - FAISS Dense Vector Store (348 curated chemical monographs)           |
+-------------------------------------------------------------------------+
```

---

## 2. Har Layer Ka Detail Kaam

### Layer 1: Frontend Presentation Workstation
- **Tech Stack**: Next.js 16 (App Router), React 19, Tailwind CSS, Lucide icons, Zustand state store.
- **Kaam**: User ko clean, responsive paper/ink dark-mode interface deta hai. Image drag-and-drop, camera live capture, traffic light badges, aur in-line conversational chatbot sab is layer par chalte hain.

### Layer 2: Multi-Agent State Machine
- **Tech Stack**: LangGraph, Gemini 3.8 Flash, Python Pydantic.
- **Kaam**: State graph maintain karta hai. Har scan ka raw text parse karke research, clinical analysis, aur critic verification me distribute karta hai.

### Layer 3: Deterministic Rules & Clinical Engines
- **Tech Stack**: Pure Python mathematical and lookup algorithms.
- **Kyun Zaroori Hai?**: Health, regulatory limits aur chemical mixing me LLM par 100% bharosa nahi kiya ja sakta (LLM hallucinate kar sakta hai). Isliye FSSAI limits, salt threshold, maltodextrin greenwashing, aur descending order hierarchy pure Python code se deterministically evaluate hoti hai.

### Layer 4: Computer Vision & Optical Pre-Processing
- **Tech Stack**: PIL (Pillow), NumPy, Scipy, OpenCV fallback.
- **Kaam**: User ke camera se aayi low-light ya blurry photo ko OCR me bhejne se pehle uski contrast badhata hai, sharpness score calculate karta hai, aur FSSAI green vegetarian dot ke circular contours verify karta hai.

### Layer 5: Data & Hybrid Retrieval Storage
- **Tech Stack**: SQLite relational DB, FAISS vector search, PubChem cache.
- **Kaam**: User ke past scans, daily sodium/sugar intake records, aur 348 toxic chemicals ke monographs ko store karta hai.

---

## 3. Examiner Ke Common Viva Questions & Hinglish Answers

### Q1: "Aapke architecture me 'Neuro-Symbolic' ka kya matlab hai?"
* **Answer**: "Sir, Neuro-Symbolic ka matlab hai do systems ka combination:
  1. **Neural (AI/LLM)**: Jo visual image padhne, natural language samajhne, aur conversational Q&A me fast aur flexible hai.
  2. **Symbolic (Deterministic Rules)**: Jo strict medical thresholds, mathematical traffic lights, aur banned chemicals ko 100% accurate zero-hallucination code se evaluate karta hai.
  Dono ko combine karne se hamara system smart bhi banta hai aur medically reliable bhi."

### Q2: "System ki latency kitni hai?"
* **Answer**: "Sir, deterministic rules evaluation 0.25 milliseconds ke andar execute ho jata hai. Multi-agent deliberation me local vector hit ke saath total latency 1.5 se 2.5 seconds ke beech rehti hai."
