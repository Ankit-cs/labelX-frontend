# Exhaustive BTP Viva FAQ & Minute-Detail Question Bank (Hinglish)

Yeh document hamare LabelX project ke viva ke liye ek complete, minute-by-minute question bank hai. External examiners ya guide jo bhi chota ya bada technical, medical, ya architectural question pooch sakte hain, unka exact Hinglish answer yahan diya gaya hai.

---

## Category 1: Architecture & Multi-Agent Questions

### Q1: "Aapka project ek normal single-shot ChatGPT prompt se alag kaise hai?"
* **Answer**: "Sir, normal ChatGPT prompt ek black box hota hai jo medical limits aur chemical rules me hallucinate karta hai. Hamara project ek **Neuro-Symbolic Hybrid** architecture hai:
  1. Multimodal OCR ke liye hum Gemini Vision use karte hain.
  2. Critical medical safety, salt/sugar limits, toxic gas reactions, aur FSSAI rules **pure Python deterministic code** se calculate hote hain jo kabhi hallucinate nahi kar sakta.
  3. Hum LangGraph par 4-agent state machine chalate hain jahan **Critic Agent** report ko user tak jaane se pehle 5 validation gates par audit karta hai."

### Q2: "Critic Agent report ko kab reject karta hai?"
* **Answer**: "Sir, Critic Agent 5 conditions me reject karta hai:
  1. Agar label ke 100% ingredients check nahi hue (Completeness Gate).
  2. Agar markdown table ka standard format violate hua (Format Gate).
  3. Agar user diabetic hai aur report me Maltodextrin ya high sugar ko SAFE bol diya gaya (Medical Gate).
  4. Agar numeric risk score aur text verdict aapas me contradict karein (Consistency Gate).
  5. Agar OTC medicine analysis me medical disclaimer missing ho (Disclaimer Gate)."

### Q3: "Agar Critic Agent reject kare toh system infinite loop me phas sakta hai kya?"
* **Answer**: "Nahi sir. Supervisor Agent ke andar humne ek strict `retry_count` parameter set kiya hai (max 2 retries). Agar 2 cycles ke baad bhi perfection nahi hoti, toh system user ko best-effort verified output with a caution flag deliver karta hai. Isliye infinite loop impossible hai."

---

## Category 2: Computer Vision, OCR & Image Processing

### Q4: "Agar photo blurry ho, low-light me li gayi ho, ya bottle curved ho, tab OCR kaise kaam karta hai?"
* **Answer**: "Sir, iske liye humne Layer 4 me 4-stage optical pre-processor (`image_enhancer.py`) implement kiya hai:
  1. Pehle contrast equalization aur dynamic range stretching hota hai taaki low-light text ubhar kar aaye.
  2. Laplacian operator ke variance se **Sharpness Score** calculate hota hai. Agar score 100 se kam ho, toh automatic unsharp masking apply hoti hai.
  3. Gemini 3.8 Flash multimodal reasoning curved bottles aur distorted text ko packaging context ke saath read kar leta hai."

### Q5: "Aapne FSSAI ka Green Vegetarian Dot kaise detect kiya bina deep learning model ke?"
* **Answer**: "Sir, humne pure computational geometry contour analysis use kiya hai:
  $$C = \frac{4\pi \cdot \text{Area}}{\text{Perimeter}^2}$$
  Ideal circle ke liye circularity $C = 1.0$ hoti hai. Agar contour ki circularity $0.75 \le C \le 1.25$ ke beech aati hai aur color masking green color confirm karti hai, toh yeh certified vegetarian circle confirm karta hai."

---

## Category 3: Nutrition, Medical & Clinical Ground Truth

### Q6: "Aap kis basis par keh rahe hain ki 'Sugar-Free' product bura ho sakta hai?"
* **Answer**: "Sir, food companies 'Sugar-Free' likh kar sucrose (table sugar) hata deti hain, lekin uski jagah **Maltodextrin** daal deti hain. Maltodextrin ka Glycemic Index 110 se 185 hota hai, jo pure glucose (GI 100) aur table sugar (GI 65) se bohot zyada hai. Diabetic consumer isko healthy samajh kar khata hai aur acute hyperglycemia face karta hai. Yeh proven medical fact hai (PubMed ID: 22778739)."

### Q7: "Aap top 3 ingredients ko itni importance kyun de rahe hain?"
* **Answer**: "Sir, statutory FSSAI aur FDA regulations ke according, ingredients descending order of weight me likhe hone chahiye ($w_1 \ge w_2 \ge w_3$). Empirical research ke according, packaged food ke pehle 3 ingredients hi pure product ka **70% se 85% physical volume** banate hain. Agar kisi health bar me pehle 3 ingredients Maida, Sugar, aur Palm oil hain, toh woh health food nahi balki processed confection hai."

### Q8: "Southampton Six kya hai aur bachon ke liye kyun dangerous hai?"
* **Answer**: "Sir, Southampton Six 6 synthetic azo coal-tar food dyes hain (jaise Tartrazine E102, Sunset Yellow E110, Carmoisine E122). University of Southampton ka The Lancet me published clinical trial (PubMed ID: 17825405) prove karta hai ki yeh colors bachon me Attention Deficit Hyperactivity Disorder (ADHD) aur restlessness trigger karte hain. European Union me in dyes wale products par statutory warning likhna mandatory hai."

---

## Category 4: Household Cleaners & Toxic Chemistry

### Q9: "Household cleaners me mixing alert kaise kaam karta hai?"
* **Answer**: "Sir, ghar me log fast cleaning ke liye Bleach aur acidic toilet cleaner mix kar dete hain. Hamara deterministic chemistry engine chemical equations evaluate karta hai:
  $$\text{NaClO} + 2\text{HCl} \longrightarrow \text{Cl}_2 \uparrow + \text{H}_2\text{O} + \text{NaCl}$$
  Yeh lethal **Chlorine gas** release karti hai. Isi tarah Bleach + Ammonia se **Chloramine vapors** bante hain. Hamara engine do products me in chemicals ko identify karke instant High-Alert warning display karta hai."

---

## Category 5: Database, Speed & Latency

### Q10: "System kitna fast hai? Latency kitni aati hai?"
* **Answer**: "Sir, hamara deterministic rules engine under **0.25 milliseconds** execute hota hai. Vector database FAISS me cosine distance search under **10 milliseconds** execute hoti hai. Full multimodal OCR aur LangGraph agent deliberation 1.5 se 2.5 seconds ke andar complete report deliver karta hai."

### Q11: "Agar internet na ho toh kya app bilkul band ho jayegi?"
* **Answer**: "Nahi sir. Hamare paas 348 chemicals ka offline SQLite database aur FAISS index local disk par stored hai. Deterministic rules, UK FSA traffic lights, FSSAI hierarchy buster, aur image enhancer 100% offline local server par chal sakte hain bina internet ke."

---

## Category 6: Ethics, Legal Liability & Real-World Use

### Q12: "Kya yeh app kisi doctor ya prescription ko replace kar sakti hai?"
* **Answer**: "Bilkul nahi sir. Hamara system explicitly non-prescriptive **Consumer Education & Informational Decision Support System** hai. Har report ke footer par statutory disclaimer display hota hai ki yeh software medical prescription nahi deta, balki packaging par chhipe hue facts ko decode karta hai taaki consumer informed choice le sake."

### Q13: "Aapke project ka practical impact kya hai?"
* **Answer**: "Sir, yeh information asymmetry ko khatam karta hai. Normal consumer ko E-numbers aur technical chemical jargon samajh nahi aate. LabelX unhe 2 second me batata hai ki kya yeh sach me healthy hai, isme kitna namak/cheeni hai, bachon ke liye safe hai ya nahi, aur ghar me iski jagah kya healthy banaya ja sakta hai."
