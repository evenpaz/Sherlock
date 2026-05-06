from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from routers import projects, chat, features, files

app = FastAPI(
    title="Sherlock v3 API",
    description="Centralized Specification Intelligence Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(features.router, prefix="/api")
app.include_router(files.router, prefix="/api")


@app.get("/health")
def health_check():
    return {"status": "ok", "version": "3.0.0"}
