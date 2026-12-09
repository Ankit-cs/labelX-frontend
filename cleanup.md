# Codebase Cleanup & Repository Hygiene Guide (Hinglish)

Yeh document explain karta hai ki humne codebase ko clean aur production-ready banane ke liye kaunsi files remove ki hain, `.gitignore` kaise setup kiya hai, aur team ko local setup me repository kaise clean rakhni hai.

---

## 1. Kaunsi Files Remove Ki Gayi Hain Aur Kyun?

Project ke early development phases me kuch temporary test aur scaffolding scripts banayi gayi thi jo ab obsolete ho chuki thi:

1. **Purane Day-Test Scripts**:
   - `backend/scripts/run_day1.py`
   - `backend/scripts/run_day2_test.py`
   - `backend/scripts/run_day3_test.py`
   - `backend/scripts/run_day4_test.py`
   - `backend/scripts/setup_project.py`
   - **Kyun Hataya?**: Yeh sirf initial development sprints me testing ke liye use hui thi. Inka core FastAPI routes aur LangGraph workflow me koi connection nahi tha. Inhe hata kar codebase lightweight banaya gaya.

2. **Empty Test Files**:
   - `backend/tests/test_scrapers.py` (0 bytes empty file thi, isliye safely delete ki gayi).

3. **Obsolete Cosmetic AI Selfie Scan Route**:
   - `frontend/app/api/skin/route.ts`
   - `backend/main.py` me `@app.post("/analyze-skin")`
   - **Kyun Hataya?**: Project ka focus ab consumer food safety, clinical dietary gatekeeping, aur household product intelligence par shift ho gaya hai. Cosmetic selfie scanner unnecessary clutter tha, isliye ise complete frontend aur backend se clean kar diya gaya.

---

## 2. `.gitignore` Configuration

Root directory me ek production-grade `.gitignore` file add ki gayi hai taaki team ke members galti se heavy ya sensitive files GitHub par push na karein:

* **Dependencies**: `node_modules/`, `backend/venv/`, `venv/` (kabhi bhi git me commit nahi hoti).
* **Sensitive Keys**: `.env`, `.env.local` (API keys leak hone se bachane ke liye).
* **Build Artifacts**: `.next/`, `build/`, `dist/` (Next.js automatically build time par generate karta hai).
* **Python Cache**: `__pycache__/`, `*.pyc`, `local_records.db` (local SQLite testing database).

---

## 3. Team Ke Liye Local Cleanup Commands

Agar kisi team member ke system par build ya cache issue aaye, toh yeh simple commands run karein:

### Frontend Cache Reset:
```powershell
cd C:\ClientBTP\Label\frontend
Remove-Item -Path .next -Recurse -Force
npm run dev
```

### Python Cache Reset:
```powershell
cd C:\ClientBTP\Label\backend
Get-ChildItem -Path . -Filter __pycache__ -Recurse | Remove-Item -Recurse -Force
```

---

## 4. Examiner Ke Common Viva Questions & Hinglish Answers

### Q1: "Aapke repository me redundant files ya credentials kaise handle kiye gaye hain?"
* **Answer**: "Sir, humne centralized `.gitignore` implement kiya hai jo environment files (`.env`), Python virtual environments (`venv/`), aur Node build folders (`.next/`, `node_modules/`) ko exclude karta hai. Saath hi saare temporary dev-scripts aur empty test files ko remove karke repository ko clean aur modular banaya gaya hai."
