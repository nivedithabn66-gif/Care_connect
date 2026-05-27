# 🚀 Hospital Tracker - Commands to Run Frontend & Backend

## Terminal Setup

You'll need **2 terminal windows/tabs** (or 1 terminal with background processes).

---

## ⚙️ Option 1: Two Separate Terminal Windows (RECOMMENDED)

### **Terminal 1: Backend (Flask)**

```powershell
# Navigate to project root
cd "C:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker"

# Run Flask backend
python app.py
```

**Expected output:**
```
 * Serving Flask app 'app'
 * Debug mode: on
 * Running on http://127.0.0.1:5000
```

✅ Backend runs on: `http://localhost:5000`

---

### **Terminal 2: Frontend (Vite)**

```powershell
# Navigate to frontend directory
cd "C:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker\frontend\frontend"

# Install dependencies (only first time)
npm install

# Start development server
npm run dev
```

**Expected output:**
```
  VITE v7.3.1  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

✅ Frontend runs on: `http://localhost:5173`

---

## 🌐 Access the Application

Once both servers are running:

1. **Open browser**: `http://localhost:5173`
2. **Hospital Map feature**: `http://localhost:5173/nearby-hospitals`
3. **Allow location permission** when prompted

---

## 📋 Command Copy-Paste Reference

### **Backend Command (Copy & Paste)**
```
cd "C:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker" && python app.py
```

### **Frontend Command (Copy & Paste)**
```
cd "C:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker\frontend\frontend" && npm install && npm run dev
```

---

## ⚡ Option 2: Single Terminal with Background Process

If you only have one terminal, you can run backend in background:

```powershell
# Terminal 1: Start backend in background
cd "C:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker"
Start-Process python -ArgumentList "app.py"

# Wait 2 seconds
Start-Sleep -Seconds 2

# Then start frontend
cd "frontend\frontend"
npm install
npm run dev
```

---

## 🔧 Database Setup (Run Once)

Before starting the servers, ensure database is migrated:

```powershell
# PowerShell command
mysql -u root -p hospital_tracker < "C:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker\sql\migration_add_location_fields.sql"

# Enter password when prompted
```

**Or use MySQL Workbench**:
1. Open MySQL Workbench
2. Run migration file: `sql/migration_add_location_fields.sql`

---

## ✅ Verification Checklist

After both servers are running:

- [ ] Backend shows: `Running on http://127.0.0.1:5000`
- [ ] Frontend shows: `Local: http://localhost:5173`
- [ ] Open `http://localhost:5173` in browser
- [ ] See Hospital Tracker login/dashboard
- [ ] Click "Nearby Hospitals" or go to `/nearby-hospitals`
- [ ] Blue marker appears on map (allow location)
- [ ] Hospital markers show on map
- [ ] Hospital cards show in right panel

---

## 🐛 Troubleshooting Commands

### **If Backend Won't Start**

```powershell
# Check if port 5000 is already in use
netstat -ano | findstr :5000

# If in use, kill the process
taskkill /PID <PID_NUMBER> /F

# Then run backend again
python app.py
```

### **If Frontend Won't Start**

```powershell
# Clear npm cache
npm cache clean --force

# Delete node_modules
rmdir /s /q node_modules

# Reinstall
npm install

# Start dev server
npm run dev
```

### **Check Python Version**

```powershell
python --version
# Should be 3.7+
```

### **Check Node Version**

```powershell
node --version
npm --version
# Should be Node 18+ and npm 9+
```

---

## 🎯 Complete Setup from Scratch

Run these commands in order:

```powershell
# 1. Navigate to project
cd "C:\Users\Niveditha B N\OneDrive\Documents\Niveditha B N\hospital_tracker"

# 2. Run database migration
mysql -u root -p hospital_tracker < sql/migration_add_location_fields.sql

# 3. In NEW PowerShell terminal, start backend
python app.py

# 4. In ANOTHER NEW PowerShell terminal, start frontend
cd frontend/frontend
npm install
npm run dev

# 5. Open browser
# http://localhost:5173
```

---

## 📊 Service Status

Once running, check status:

```powershell
# Backend is running if:
# - You see "Running on http://127.0.0.1:5000" message
# - Or: curl http://localhost:5000/api/hospitals

# Frontend is running if:
# - You see "Local: http://localhost:5173" message
# - Or: curl http://localhost:5173
```

---

## 🛑 Stopping the Servers

### **Stop Backend (Ctrl+C in backend terminal)**
```powershell
# In backend terminal window
Ctrl + C

# Confirm shutdown: Y
```

### **Stop Frontend (Ctrl+C in frontend terminal)**
```powershell
# In frontend terminal window
Ctrl + C

# Confirm shutdown: Y
```

---

## 🚀 Quick Command Reference

| Task | Command |
|------|---------|
| **Start Backend** | `python app.py` |
| **Start Frontend** | `npm run dev` (in frontend/frontend folder) |
| **Install Dependencies** | `npm install` (in frontend/frontend folder) |
| **Check Backend** | `curl http://localhost:5000/api/hospitals` |
| **Stop Backend** | `Ctrl + C` in backend terminal |
| **Stop Frontend** | `Ctrl + C` in frontend terminal |

---

## 💡 Pro Tips

1. **Use VS Code Terminal**: Open integrated terminal (Ctrl+`) for easy management
2. **Split Terminals**: Split terminal to see both backend and frontend logs
3. **Full Paths**: Use full paths to avoid navigation issues
4. **Clear Screen**: Use `cls` to clear terminal
5. **Check Ports**: If ports in use, change in config or kill processes

---

## 🔗 Useful URLs After Starting

| URL | Purpose |
|-----|---------|
| `http://localhost:5173` | Main application |
| `http://localhost:5173/nearby-hospitals` | Hospital map feature |
| `http://localhost:5000/api/hospitals` | Hospital list API |
| `http://localhost:5000/api/nearby-hospitals?lat=12.9716&lng=77.5946` | Nearby hospitals API |

---

## ⏱️ Expected Startup Times

- **Backend**: 2-5 seconds
- **Frontend**: 5-15 seconds
- **Total**: ~20 seconds

---

## 📝 Notes

- Both servers must be running for application to work
- Backend serves API on port 5000
- Frontend serves UI on port 5173
- Always allow location permission for full feature access
- Check browser console (F12) if experiencing issues

---

**Ready to go!** Copy the commands above and start coding! 🚀
