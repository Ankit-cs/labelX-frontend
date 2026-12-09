# Deployment & Local Execution Guide (Hinglish)

Yeh document hamare poore project ko local system par run karne, Dockerize karne, aur environment variables setup karne ka complete guide hai.

---

## 1. System Prerequisites (System Requirements)

System par yeh softwares installed hone chahiye:
* **Python**: 3.11 ya usse upar
* **Node.js**: 18.0 ya usse upar
* **Google Gemini API Key**: Vision OCR aur agent reasoning ke liye

---

## 2. Sabse Aasan Tareeqa: 1-Click Batch Launchers

Team members bina kisi command line complexity ke seedha double-click karke project chala sakte hain:

1. **Dono Services Ek Saath Chalana (Recommended)**:
   - Root folder me [`run_all.bat`](file:///C:/ClientBTP/Label/run_all.bat) par double-click karein.
   - Yeh do separate terminal windows kholega:
     - Window 1: FastAPI Backend (`http://localhost:8000`)
     - Window 2: Next.js Frontend (`http://localhost:3000`)

2. **Sirf Backend Chalana**:
   - [`run_backend.bat`](file:///C:/ClientBTP/Label/run_backend.bat) par double-click karein (ya PowerShell me `.\run_backend.ps1` run karein).
   - Automatically virtual environment activate karega aur uvicorn hot-reload ke saath start kar dega.

---

## 3. Manual Terminal Execution (Command Line Se Kaise Chalayein)

### Step 1: Backend Start Karna
```powershell
cd C:\ClientBTP\Label\backend
.\venv\Scripts\Activate.ps1
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
* Backend live hone ke baad [http://localhost:8000/docs](http://localhost:8000/docs) par interactive Swagger UI khul jayegi jahan 36 endpoints test kar sakte hain.

### Step 2: Frontend Start Karna
```powershell
cd C:\ClientBTP\Label\frontend
npm run dev
```
* Browser me [http://localhost:3000](http://localhost:3000) kholein.

---

## 4. Environment Variables (`.env`) Checklist

Backend directory (`backend/.env`) me yeh variables hone chahiye:

| Variable | Description | Zaroori Hai? |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Google AI Studio se mili API key | Haan (OCR aur LLM ke liye) |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Haan |
| `FAISS_INDEX_PATH` | `./data/faiss_index` | Haan (local vector search) |
| `TAVILY_API_KEY` | Tavily Web Search API key | Optional (web fallback ke liye) |
| `REDIS_URL` | Redis server URL | Optional (in-memory fallback active hai) |

---

## 5. Docker Deployment

Backend ko containerize karne ke liye `backend/Dockerfile` ready hai:

```powershell
cd C:\ClientBTP\Label\backend

# Docker image build karein
docker build -t labelx-backend .

# Docker container run karein
docker run -p 8000:8000 --env-file .env labelx-backend
```

---

## 6. Live Service URLs Reference

| Service | Port / URL | Kaam |
| :--- | :--- | :--- |
| **Frontend Web App** | `http://localhost:3000` | User inspection workstation & scanner |
| **Backend REST API** | `http://localhost:8000` | FastAPI core logic & agent engine |
| **Swagger UI Docs** | `http://localhost:8000/docs` | 36 endpoints testing console |
| **ReDoc API Spec** | `http://localhost:8000/redoc` | Clean technical documentation |
| **Health Check** | `http://localhost:8000/health` | Server uptime & status check |
| **Food Diary History** | `http://localhost:8000/intake/history` | Stored daily food records JSON |
