# AgentKit & Tool Calling Guide (Hinglish)

Yeh document hamare project ke Agent Framework, FastMCP Tools, aur Gemini Multimodal Vision ke tool execution ko simple Hinglish me explain karta hai taaki team ke members viva aur development me easily samajh sakein.

---

## 1. AgentKit Aur Tools Ka Concept Kya Hai?

Jab hum normally kisi AI model (jaise Gemini ya GPT) se baat karte hain, toh woh sirf text generate karta hai. Lekin hamare LabelX project me AI ko sirf bolna nahi hai, balki real tools run karne hain:
- Real PubChem database se chemical property fetch karna.
- Image ka sharpness aur contrast calculate karna.
- Barcode ko Open Food Facts API se verify karna.
- Ingredient ka risk score calculate karna.

Is concept ko **Tool Calling** ya **Function Calling** kehte hain. AI model user ka label dekhta hai, decide karta hai ki kaunsa tool call karna chahiye, aur hamara backend us tool ko execute karke real data wapas model ko deta hai.

---

## 2. Codebase Me Tools Kahan Defined Hain?

Hamare backend me tools ka main logic yahan hai:
- **File**: `backend/src/tools/mcp_tools.py`
- **Graph Connection**: `backend/src/graph/workflow.py`

### Main Tools Jo Agents Use Karte Hain:

1. **`domain_ingredient_lookup`**:
   - Kaam: Kisi bhi ingredient ka safety status check karta hai.
   - Flow: Pehle local FAISS vector store aur hazard dataset me dhoondhta hai. Agar confidence 70% se kam ho, toh dynamic fallback query run karta hai.

2. **`predict_cheminformatics`**:
   - Kaam: Ingredient ka PubChem CID, canonical SMILES string, molecular weight, aur lipophilicity ($\log P$) nikaalta hai.

3. **`allergen_matcher`**:
   - Kaam: Multilingual European aur Indian allergens ko unmask karta hai (jaise French *arachides* ko Peanut me map karna).

4. **`tavily_search` / `web_fallback`**:
   - Kaam: Agar koi naya chemical additive ya regional ingredient local database me na mile, toh internet par scientific search karke monograph lata hai.

---

## 3. Tool Execution Flow Kaise Kaam Karta Hai?

Jab user image upload karta hai ya text bhejta hai:

1. **Step 1: Input Analysis**: Supervisor Agent input ko inspect karta hai.
2. **Step 2: Tool Selection**: Supervisor decide karta hai ki research karne ke liye kaunse tools chahiye.
3. **Step 3: Execution**: Backend function run hota hai (Python code execute hota hai, database query hoti hai).
4. **Step 4: Output Injection**: Tool ka result JSON ban kar agent ke state me inject ho jata hai.
5. **Step 5: Deliberation**: Analysis Agent aur Critic Agent is verified data ke basis par final report banate hain.

---

## 4. Examiner Ke Common Viva Questions & Hinglish Answers

### Q1: "Aapke agents external APIs se connect kaise karte hain?"
* **Answer**: "Sir, hamara system FastMCP aur structured Python tool wrappers use karta hai (`mcp_tools.py`). Jab agent ko kisi molecule ki physical property ya PubChem record chahiye hota hai, toh woh function calling ke through tool request bhejta hai, aur backend PUG-REST API ya local vector database se structured JSON return karta hai."

### Q2: "Agar internet down ho ya external API fail ho jaye tab kya hota hai?"
* **Answer**: "Sir, hamare paas local SQLite cache aur 348 curated hazard monographs ka offline FAISS index hai. Agar external API fail hoti hai, toh system gracefully local offline fallback par switch kar leta hai, isliye zero crash hota hai."
