from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fasal_guard.database import create_all_tables
from api.routes import plots, assessments, irrigation, auth_router, activity

@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_all_tables()
    yield

app = FastAPI(title="FasalGuard API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.include_router(auth_router.router, prefix="/api/auth", tags=["auth"])
app.include_router(plots.router, prefix="/api/plots", tags=["plots"])
app.include_router(assessments.router, prefix="/api/assessments", tags=["assessments"])
app.include_router(irrigation.router, prefix="/api/irrigation", tags=["irrigation"])
app.include_router(activity.router, prefix="/api/activity", tags=["activity"])


@app.get("/")
async def health():
    return {"status": "ok", "service": "FasalGuard", "version": "1.0.0"}
