# FasalGuard Project Context

FasalGuard is a parametric crop insurance and satellite-driven irrigation advisory platform designed to help smallholder farmers mitigate climate risk and manage crop moisture health using Earth observation telemetry.

---

## 🛠️ Technology Stack

### Backend
* **Core Framework**: Python 3.12 + [FastAPI](https://fastapi.tiangolo.com/) (Asynchronous REST API)
* **ORM & Database**: [SQLAlchemy 2.0 (Async)](https://www.sqlalchemy.org/) + [GeoAlchemy2](https://geoalchemy2.readthedocs.io/en/latest/) (Spatial data mapping)
* **Databases Supported**: 
  * **PostgreSQL + PostGIS** (Production/Docker deployment with native spatial indexes)
  * **SQLite + aiosqlite** (Local development & test suites fallback compiling geometries to `TEXT` WKT)
* **Earth Engine Integration**: [Google Earth Engine API](https://developers.google.com/earth-engine/guides/python_install) (`earthengine-api`)
* **Calculations**: NumPy, Shapely, GeoPandas

### Frontend
* **Core Framework**: React 18 + Vite (Javascript / ES modules)
* **Mapping**: [Leaflet](https://leafletjs.com/) (Web maps & polygon coordinate rendering)
* **Data Visualization**: [Recharts](https://recharts.org/) (Claims payouts distributions, historical moisture, and water deficit charts)
* **Animations**: [Framer Motion](https://www.framer.com/motion/) (Transitions, staggers, and micro-animations)
* **Icons**: [Lucide React](https://lucide.dev/) (Strict UI guideline: Zero raw emojis allowed in the codebase)

---

## 📂 Folder Structure

```
fasalguard/
├── alembic/                # DB migration versions and configurations
├── alembic.ini             # Alembic system configuration
├── api/                    # REST API layer
│   ├── main.py             # FastAPI entrypoint and router bindings
│   └── routes/             # API routes
│       ├── plots.py        # Farm boundary CRUD operations
│       ├── assessments.py  # Satellite NDVI insurance evaluations
│       └── irrigation.py   # Crop moisture advisory & contact registry
├── fasal_guard/            # Core system models & config settings
│   ├── config.py           # Pydantic Settings management
│   ├── database.py         # SQLAlchemy engine & async session generator
│   └── models.py           # Database schema entities (Plots, Payouts, etc.)
├── frontend/               # React client
│   ├── src/
│   │   ├── components/     # UI components (AssessmentPanel, MoistureGauge, PhenologyBar, etc.)
│   │   ├── charts/         # Recharts components (NDVI, Moisture, Water Deficit, Donut charts)
│   │   ├── App.jsx         # App shell & primary tabs routing
│   │   ├── animation.js    # Framer Motion central animations variants
│   │   └── api.js          # Axios API endpoints bindings
│   └── package.json
├── pipeline/               # Satellite telemetry processing pipeline
│   ├── advisory_engine.py  # Irrigation advisory logic orchestrator
│   ├── change_detect.py    # NDVI crop loss calculation
│   ├── crop_classifier.py  # Rule-based crop classifier from telemetry indices
│   ├── gee_client.py       # Google Earth Engine client & simulated mocks
│   ├── moisture.py         # S1 SAR backscatter-to-moisture algorithms
│   ├── ndvi.py             # NDVI indices and math helpers
│   ├── payout_engine.py    # Parametric payout calculator
│   └── sms_bot.py          # Twilio SMS / WhatsApp notifications
├── tests/                  # Pytest backend test suite
├── Dockerfile              # Backend container build script
└── docker-compose.yml      # Orchestrates Postgres/PostGIS database & backend app
```

---

## 🛰️ Architecture & System Flow

```mermaid
graph TD
    A[React Frontend] -->|Enroll Plot / Boundary| B(FastAPI Router: Plots)
    A -->|Trigger Evaluation| C(FastAPI Router: Assessments)
    A -->|Get/Run Advisory| D(FastAPI Router: Irrigation)
    
    B -->|Save Boundary| E[(Database: SQLite / Postgres)]
    C -->|Fetch Telemetry composite| F[GEE API / MockGEEClient]
    F -->|NDVI Before/After| G[Change Detector]
    G -->|Loss Percent| H[Payout Engine]
    H -->|Save Payout| E
    
    D -->|Get S1/S2 Backscatter| F
    F -->|VV/VH & NDWI| I[Moisture Algorithm & Crop Classifier]
    I -->|Water Deficit & Stage| J[Advisory Engine]
    J -->|Trigger WhatsApp/SMS| K[Twilio AlertBot / Console]
    J -->|Save Advisory| E
```

### 1. Parametric Insurance Logic
When an assessment is requested for an enrolled plot:
1. The backend fetches NDVI imagery composites before and after the crop damage date range via GEE.
2. The `ChangeDetector` computes crop loss percentage:
   $$\text{Loss \%} = \frac{\text{NDVI}_{\text{before}} - \text{NDVI}_{\text{after}}}{\text{NDVI}_{\text{before}}}$$
3. If $\text{Loss \%} \geq 30\%$ (default trigger threshold), a payout is calculated as:
   $$\text{Payout} = \text{Loss \%} \times \text{Plot Area (ha)} \times \text{Sum Insured per Hectare}$$
4. Payout status is recorded as `pending` for approval.

### 2. Moisture & Advisory Pipeline
When an advisory query is requested:
1. Sentinel-1 SAR backscatter ($VV/VH$) and Sentinel-2 optical data are fetched.
2. Soil moisture percentage is estimated empirically from $VV$ backscatter:
   $$\text{Moisture \%} = \text{Clip}\left(\frac{VV_{\text{db}} + 25}{20} \times 100, 0, 100\right)$$
3. Rule-based analysis detects the crop type (Rice, Wheat, Cotton, Sugarcane, Soybean, Maize) and growth stage (Sowing, Vegetative, Flowering, Maturity, Harvest).
4. Water deficit is evaluated by comparing soil moisture with stage requirements:
   $$\text{Deficit (mm)} = \text{Stage Water Requirement} \times \frac{65.0 - \text{Soil Moisture \%}}{65.0} \times 3 \text{ days}$$
5. An alert level is graded (`none`, `low`, `medium`, `high`, `critical`) and bilingual English/Hindi advisories are generated and dispatched to the farmer via Twilio.

---

## ⚡ Current Feature Status

| Module / Feature | Status | Tech / Files |
| :--- | :--- | :--- |
| Enrolled Plots Map | **Completed** | `PlotMap.jsx` using Leaflet |
| Plot Enrollment Modal | **Completed** | `App.jsx` + `api/routes/plots.py` |
| Parametric Insurance Engine | **Completed** | `pipeline/payout_engine.py` |
| Sentinel Telemetry Integrations | **Completed** | `pipeline/gee_client.py` |
| Soil Moisture Analysis | **Completed** | `pipeline/moisture.py` |
| Bilingual Advisory Engine | **Completed** | `pipeline/advisory_engine.py` |
| WhatsApp & SMS Alert Dispatches | **Completed** | `pipeline/sms_bot.py` via Twilio |
| Portfolio Metrics Summary | **Completed** | `SummaryPanel.jsx` + Recharts Pie |
| Trend Visualizations | **Completed** | Recharts (NDVI Area, Moisture, Deficit charts) |
| Fluid Animations | **Completed** | Framer Motion variables + count-ups |

---

## ⚠️ Known Weak Areas & Mocks
* **Simulated Telemetry Mocks**: In development (`GEE_MOCK=True` in `.env`), GEE satellite composites retrieve simulated results:
  * Before-damage window NDVI defaults to `0.72`.
  * After-damage window NDVI defaults to `0.31`.
  * Sentinel-1 backscatter defaults to $VV = -16.5 \text{ dB}$, $VH = -22.0 \text{ dB}$.
* **Twilio Sandbox**: Sandbox alerts will print to terminal console fallback if `TWILIO_ACCOUNT_SID` is not set.
* **SQLite Fallback Geometries**: WKT boundary strings are stored inside normal text fields in SQLite mode, bypassing native spatial search options (like bounding box overlaps).

---

## 🚀 How to Run the Project

### Prerequisites
* Python 3.12+
* Node.js 18+

### 1. Set Up the Backend
1. Go to the project root directory and create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```
2. Configure settings inside `.env` (or copy `.env.example` if it doesn't exist).
3. Start the Uvicorn web server:
   ```bash
   uvicorn api.main:app --reload --port 8000
   ```
4. Access the Swagger documentation at [http://localhost:8000/docs](http://localhost:8000/docs).

### 2. Set Up the Frontend
1. Move to the frontend directory:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Open the web interface at [http://localhost:5173/](http://localhost:5173/).

### 3. Run Backend Test Suite
```bash
pytest
```

---

## 🗺️ Future Roadmap
1. **Dynamic Dates Selector**: Enable custom season and damage date queries directly from the UI instead of default static dates.
2. **Spatialite SQLite integration**: Enable native spatial searches in local SQLite development.
3. **Security**: Add JWT Authentication to the REST APIs and lock farmer contact changes behind individual logins.
