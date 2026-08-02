# FasalGuard - Enterprise Edition (v1.0)

AI-powered satellite intelligence platform for crop monitoring, damage assessment, and agricultural insurance decision support.

## Project Overview
FasalGuard is a parametric crop insurance and satellite-driven irrigation advisory platform designed to help mitigate climate risk and manage crop moisture health using Earth observation telemetry. It features an integrated dashboard for Executive Overview, District Intelligence, Map Intelligence, Batch Assessments, Analytics, and comprehensive User Management.

## Features
- **Map Intelligence**: Visualize plot boundaries, NDVI layers, and risk overlays using Leaflet maps.
- **Analytics & Dashboards**: View historical payouts, risk exposure, and moisture tracking via interactive Recharts.
- **Batch Assessment Pipeline**: Run multi-plot parallel remote sensing analysis for payouts.
- **Enterprise Admin & RBAC**: Role-based access control supporting `SUPER_ADMIN`, `INSURANCE_ANALYST`, etc.

## Tech Stack
- **Backend**: Python 3.12, FastAPI, SQLAlchemy (Async), GeoAlchemy2
- **Frontend**: React 18, Vite, Recharts, Framer Motion, Leaflet
- **Database**: SQLite (local) / PostgreSQL (production fallback)

## Folder Structure
- `api/`: FastAPI Backend REST Routes
- `fasal_guard/`: Core Models and Config
- `pipeline/`: Geospatial and NDVI/NDWI calculation engine
- `frontend/`: React + Vite web application
- `alembic/`: Database Migrations
- `tests/`: Pytest suite

## Installation & Run Instructions

### 1. Backend Setup
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn api.main:app --reload
```
The backend API and Swagger docs will be available at: http://127.0.0.1:8000/docs

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The frontend UI will be available at: http://127.0.0.1:5173

## Demo Credentials
- **Email**: `admin@fasalguard.com`
- **Password**: `FasalGuard123!`
(Or use the 'Demo Accounts' toggle on the login page)
