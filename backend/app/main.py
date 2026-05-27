from fastapi import FastAPI
from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router

app = FastAPI(title="Trading Journal API")

app.include_router(health_router)
app.include_router(auth_router)

@app.get("/")
def root():
    return {"message": "Trading Journal API is running"}