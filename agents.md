# Multi-Agent Architecture Guide (Hinglish)

Yeh document hamare LangGraph Multi-Agent System ko pure Hinglish me explain karta hai. Har team member ko yeh clearly pata hona chahiye ki kaunsa agent kya karta hai aur Critic Agent ka self-correction loop kaise chalta hai.

---

## 1. Single-Prompt LLM vs Multi-Agent Me Kya Difference Hai?

- **Normal Single-Prompt App**: Ek bada prompt likh kar model ko de diya jata hai. Model aksar beech ke ingredients bhool jata hai, chemical rules me hallucinate karta hai, aur unverified output de deta hai.
- **Hamara Multi-Agent Approach (LangGraph)**: Humne poore kaam ko 4 specialized agents me baanta hai. Har agent ka apna specific role hai, aur koi bhi final report tab tak user ko nahi milti jab tak **Critic Agent** usko pass na kare.

---

## 2. Hamare 4 Agents Ka Role & Responsibilities

### 1. Supervisor Agent (The Project Manager)
- **Role**: Workflow ka head.
- **Kaam**:
  - User ka product input aur raw OCR text receive karta hai.
  - Ingredients aur marketing claims ki list banata hai.
  - Decide karta hai ki pehle Research Agent chalega ya seedha analysis hoga.
  - Retry counter maintain karta hai (agar Critic reject kare toh kitni baar dubara attempt karna hai).

### 2. Research Agent (The Fact Finder)
- **Role**: Chemical aur regulatory investigator.
- **Kaam**:
  - Har extracted ingredient ko hamare 348 curated hazard monographs aur FAISS vector store me search karta hai.
  - PubChem aur EU Annex II prohibited database se matching karta hai.
  - FSSAI Schedule I limits aur food additives (INS numbers) ki safety limit nikaalta hai.
  - Agar compound rare ho, toh Tavily search tool se scientific paper ya clinical monograph retrieve karta hai.

### 3. Analysis Agent (The Biochemical & Clinical Synthesizer)
- **Role**: Personalized health evaluator.
- **Kaam**:
  - Research data ko user ki profile ke saath combine karta hai (jaise Diabetic patient, High Blood Pressure, Gluten Allergy, ya Pediatric context).
  - Har ingredient ko 3 categories me divide karta hai: `SAFE`, `CAUTION`, ya `AVOID`.
  - 5-column scientific markdown table banata hai: Component, Scientific Category, Concentration/Hierarchy, Verdict, aur Detailed Justification.

### 4. Critic Agent (The Quality & Safety Gatekeeper)
- **Role**: Strict auditor (yeh agent report ko user tak jaane se pehle rokta hai agar koi galti ho).
- **Kaam**:
  - Report ko **5 Quality Validation Gates** par test karta hai:
    1. **Completeness Gate**: Kya label ke 100% ingredients check hue? Agar ek bhi chhoot gaya toh REJECT.
    2. **Format Gate**: Kya standard 5-column table bani hai with explicit SAFE/CAUTION/AVOID tags?
    3. **Allergen & Medical Gate**: Kya user ke allergens ya medical conditions (jaise diabetes) ka strict dhyan rakha gaya?
    4. **Score Consistency Gate**: Kya numeric score aur textual verdict match karte hain?
    5. **Disclaimer Gate**: Kya non-prescriptive medical disclaimer present hai?
  - Agar report fail hoti hai, toh Critic reason ke saath draft wapas Supervisor ko bhejta hai aur self-correction trigger hota hai.

---

## 3. Visual State Graph (LangGraph Topology)

```
[START: Raw Label Text]
          │
          ▼
   [Supervisor Agent]
          │
          ▼
   [Research Agent] <───> (PubChem Tools, Vector DB, Web Fallback)
          │
          ▼
   [Analysis Agent] <───> (Personalized Clinical Rules)
          │
          ▼
    [Critic Agent]
     /          \
    /            \
[PASS]          [REJECT]
  │                │
  ▼                ▼
[User UI]   (Auto-Correction Loop back to Supervisor, max 2 retries)
```

---

## 4. Examiner Ke Common Viva Questions & Hinglish Answers

### Q1: "Aapke project me LangGraph use karne ka kya fayda hua?"
* **Answer**: "Sir, LangGraph cyclic state machine support karta hai. Normal LangChain me linear chain hoti hai (Step 1 -> Step 2 -> Output). Lekin hamare project me agar Critic Agent ko lagta hai ki analysis adhoori hai ya hallucination hua hai, toh graph wapas cycle karke self-correct karta hai. Isko hum autonomous feedback loop kehte hain."

### Q2: "Critic Agent hallucination kaise rokta hai?"
* **Answer**: "Sir, Critic Agent deterministic verification gates run karta hai. Woh check karta hai ki Analysis Agent ne jo claims kiye hain, kya unke piche scientific citations ya research monograph mapped hai ya nahi. Agar koi unverified claim milti hai, toh Critic report ko user tak deliver hone hi nahi deta."
