# Complete Project Execution & Docker Setup Guide (command.md)

Yeh document **LabelX Platform** (Consumer Health & Product Safety Analyzer) ko start-to-finish execute karne ke liye sabhi zaroori commands, environment variables setup, Docker containerization, aur troubleshooting steps provide karta hai. Is guide ko follow karke koi bhi team member project ko local machine par ya Docker ke through instantly run kar sakta hai.

---

## 1. System Requirements & Prerequisites

Project ko smoothly run karne ke liye system mein niche diye gaye tools install hone chahiye:

1. **Python**: Version `3.10` ya `3.11` (Backend FastAPI aur Multi-Agent Engine ke liye)
2. **Node.js**: Version `18.x` ya `20.x` LTS (Next.js frontend ke liye)
3. **npm**: Version `9.x` ya latest
4. **Git**: Version control ke liye
5. **Docker Desktop** (Optional): Agar containerized environment mein run karna ho

Version verify karne ke commands:
```powershell
python --version
node -v
npm -v
docker --version
```

---

## 2. Environment Variables Setup (.env)

Application ko start karne se pehle API keys aur configuration variables set karna zaroori hai.

### A. Backend Environment Setup (`backend/.env`)
Backend folder ke andar ek `.env` file create karein ya verify karein:

```env
# Gemini API Key for Vision OCR & Multi-Agent reasoning
GEMINI_API_KEY=your_actual_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash

# (Optional) Secondary keys to distribute rate limits
CHAT_GEMINI_API_KEY=
OCR_GEMINI_API_KEY=

# Vector Database Path (FAISS Local Index)
FAISS_INDEX_PATH=./data/faiss_index

# Web Search Verification (Tavily Search Engine)
TAVILY_API_KEY=your_actual_tavily_api_key_here

# Redis Cache (Optional for local, used in production)
REDIS_URL=redis://localhost:6379

# LangChain Tracing (Optional for debugging)
LANGCHAIN_TRACING_V2=false
LANGCHAIN_API_KEY=
LANGCHAIN_PROJECT=Label_Backend_Project

# CORS Settings for Frontend Connection
CORS_ORIGINS=http://localhost:3000

# OpenRouter Fallback (Agar Google Gemini overload ho)
OPENROUTER_API_KEY=
OPENROUTER_MODEL=google/gemini-2.0-flash-001
USE_OPENROUTER=false

# Local Database
DATABASE_URL=sqlite:///./local_records.db
```

### B. Frontend Environment Setup (`frontend/.env.local`)
Frontend folder ke root par `.env.local` file create karein:

```env
# Backend API Base URL
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 3. Local Machine Execution (Native Setup)

Development aur debugging ke liye local setup sabse fast aur flexible tareeqa hai.

### Step 1: Backend Server Setup (Terminal 1)

1. Backend directory mein navigate karein:
```powershell
cd C:\ClientBTP\Label\backend
```

2. Python virtual environment create karein (agar pehle se nahi bana hai):
```powershell
python -m venv venv
```

3. Virtual environment ko activate karein:
- **Windows PowerShell:**
```powershell
.\venv\Scripts\Activate.ps1
```
*(Agar execution policy restriction aaye, toh command run karein: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`)*

- **Linux / macOS:**
```bash
source venv/bin/activate
```

4. Dependencies install karein:
```powershell
pip install --upgrade pip
pip install -r requirements.txt
```

5. Backend FastAPI server start karein:
```powershell
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Server live hone par check karein:
- API Root: `http://localhost:8000/`
- Interactive Swagger Docs: `http://localhost:8000/docs`
- Redoc Documentation: `http://localhost:8000/redoc`

---

### Step 2: Frontend Client Setup (Terminal 2)

1. Naya terminal open karke frontend directory mein jayein:
```powershell
cd C:\ClientBTP\Label\frontend
```

2. Node packages install karein:
```powershell
npm install
```

3. Development server run karein:
```powershell
npm run dev
```

4. Web browser mein open karein:
- **URL**: `http://localhost:3000`

---

## 4. Docker Container Setup (Production-Ready)

Agar aap kisi machine par bina Python ya Node dependencies manually install kiye pura project run karna chahte hain, toh Docker use karein.

### A. Backend ko Docker se Run Karna

1. Backend directory mein jayein:
```powershell
cd C:\ClientBTP\Label\backend
```

2. Docker image build karein:
```powershell
docker build -t label-backend:latest .
```

3. Container ko `.env` file ke saath run karein:
```powershell
docker run -d --name label-backend-container -p 8000:8000 --env-file .env label-backend:latest
```

4. Container logs monitor karein:
```powershell
docker logs -f label-backend-container
```

5. Container stop aur remove karne ke commands:
```powershell
# Stop container
docker stop label-backend-container

# Remove container
docker rm label-backend-container
```

---

### B. Full Stack Docker Compose Setup

Agar frontend, backend aur local redis sabhi ko ek single command se run karna ho:

1. Project root (`C:\ClientBTP\Label\docker-compose.yml`) par niche di gayi file use karein:

```yaml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    env_file:
      - ./backend/.env
    restart: always

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8000
    depends_on:
      - backend
    restart: always
```

2. Complete stack start karne ke commands:
```powershell
# Background mein build aur start karein
docker compose up --build -d

# Running services ka status check karein
docker compose ps

# Real-time consolidated logs dekhein
docker compose logs -f

# Sabhi services ko safely stop aur remove karein
docker compose down
```

3. Docker unused volumes aur images cleanup command:
```powershell
docker system prune -a --volumes
```

---

## 5. Verification, Testing & Benchmark Commands

System ki accuracy, latency aur code quality verify karne ke liye ye commands run karein:

### A. Backend Performance & Accuracy Benchmark
Backend processing speed aur agent latency measure karne ke liye:
```powershell
cd C:\ClientBTP\Label\backend
.\venv\Scripts\Activate.ps1
python benchmark.py
```
Yeh script latency numbers analyze karegi aur LaTeX summary table generate karegi.

### B. Frontend Linting aur Type Checking
Next.js TypeScript build integrity check karne ke liye:
```powershell
cd C:\ClientBTP\Label\frontend

# TypeScript type errors check karein bina build kiye
npx tsc --noEmit

# ESLint code standard check karein
npm run lint

# Production build test karein
npm run build
```

---

## 6. Git Operations & Code Push Commands

Repository ko clean aur sync rakhne ke commands:

1. Current modifications ka status check karein:
```powershell
git status
```

2. Specific file stage aur commit karein:
```powershell
git add filename
git commit -m "feat: description of the change"
```

3. Sabhi updated documentation aur code ko push karein:
```powershell
git add .
git commit -m "docs: add complete command and docker execution manual"
git push origin main
```

4. Temporary changes ko save aur restore karna (Stash):
```powershell
# Stash save
git stash

# Stash restore
git stash pop
```

---

## 7. Troubleshooting & Common Fixes

Agar execution ke dauran koi issue aaye, toh in quick fixes ka use karein:

### Problem 1: Port 8000 ya 3000 Already in Use
Agar server start karte waqt `address already in use` error aaye:
- **Windows PowerShell:**
```powershell
# Find process on port 8000
Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process -Force

# Find process on port 3000
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process -Force
```

### Problem 2: Next.js Cache Corruption
Agar frontend build fail ho ya stale routes dikhaye:
```powershell
cd C:\ClientBTP\Label\frontend
Remove-Item -Recurse -Force .next
npm run dev
```

### Problem 3: Python Module Not Found
Agar virtual environment activate hone ke baad bhi package miss ho:
```powershell
cd C:\ClientBTP\Label\backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt --force-reinstall
```

### Problem 4: Docker Permission / Daemon Not Running
Agar `Cannot connect to the Docker daemon` error aaye:
- Make sure **Docker Desktop** running hai (System tray mein icon verify karein).
- PowerShell ko Run as Administrator open karein.
