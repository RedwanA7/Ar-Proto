from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone

from emergentintegrations.llm.openai import OpenAITextToSpeech

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')


# ---------- Models ----------
class TTSRequest(BaseModel):
    text: str
    voice: str = "nova"


class ProgressCreate(BaseModel):
    user_id: str
    shape_id: str
    mode: str = "elementary"


class ProgressEntry(BaseModel):
    user_id: str
    shape_id: str
    mode: str
    timestamp: str


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "GeoAR API running"}


@api_router.post("/tts")
async def text_to_speech(req: TTSRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="TTS key not configured")
    text = req.text[:4096]
    try:
        tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
        audio_base64 = await tts.generate_speech_base64(
            text=text, model="tts-1", voice=req.voice
        )
        return {"audio": audio_base64, "format": "mp3"}
    except Exception as e:
        logging.error(f"TTS failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate speech")


@api_router.post("/progress")
async def record_progress(req: ProgressCreate):
    doc = {
        "user_id": req.user_id,
        "shape_id": req.shape_id,
        "mode": req.mode,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.progress.update_one(
        {"user_id": req.user_id, "shape_id": req.shape_id, "mode": req.mode},
        {"$set": doc},
        upsert=True,
    )
    return {"status": "ok"}


@api_router.get("/progress/{user_id}")
async def get_progress(user_id: str):
    entries = await db.progress.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    explored = sorted({e["shape_id"] for e in entries})
    return {
        "user_id": user_id,
        "explored_shapes": explored,
        "total_explored": len(explored),
        "entries": entries,
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
