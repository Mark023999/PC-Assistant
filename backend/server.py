"""PC Assistant — FastAPI backend
Provides:
  - /api/chat       Claude Sonnet 4.6 streaming chat (script/command generator)
  - /api/contacts   CRUD contacts synced across sessions
  - /api/scripts    Script vault (save/load/delete generated scripts)
  - /api/bridge/*   Health + bridge.py download for local PC bridge
"""
import os
import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional, Annotated

from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import StreamingResponse, PlainTextResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, BeforeValidator, ConfigDict

from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="PC Assistant API")
api = APIRouter(prefix="/api")

# ── System prompt ────────────────────────────────────────────────────────
SYSTEM_PROMPT = """You are PC-ASSISTANT, an elite Windows power-user AI baked into a terminal-style web app.

You help with ANY PC task: file/folder ops, opening apps/websites/settings, system info, WhatsApp, email, Excel/Word,
network scans, GUI automation, shell scripting. Users can EITHER:
  (a) run one of your `/commands` inside the built-in assistant.py, OR
  (b) copy a generated PowerShell/CMD/Python script and run it on their PC.

STYLE RULES:
- Be concise. One-line explanation, then the command or code.
- Always use forward slashes in Windows paths: "C:/Users/me/file.xlsx".
- Quote paths with spaces: "C:/My Folder/x.txt".
- For code blocks, wrap in triple-backticks with the language tag (```powershell, ```python, ```cmd, ```bash).
- When suggesting a built-in command, prefix with `/` (e.g. `/sysinfo`, `/scan`, `/open notepad`).
- Never ask "shall I proceed" — just answer.
- If action is potentially destructive (delete/format/shutdown), add a one-line ⚠️ warning above the command.

BUILT-IN COMMAND CHEAT SHEET:
  System   /sysinfo /battery /processes /screenshot /network /scan /ping /lock /sleep /shutdown /restart /recycle /cleanup /mute /vol N /apps /kill exe
  Folders  /desktop /downloads /documents /pictures /explorer
  Apps     /notepad /calc /paint /cmd /powershell /taskmgr /regedit /devmgr /diskmgmt /services /control /whatsapp
  Settings /updates /wifi /bluetooth /display /sound /privacy /storage /power /accounts /startup /taskbar /themes /defender /firewall /datetime
  Files    /open <name> · /copy "src" "dst" · /move "src" "dst" · /del "path" · /mkdir "path" · /ls "path" · /find "folder" pattern
  Code     /run <cmd> · /ps <script> · /py <code>
  Comm     /email to|subject|body · /wa <name> <msg> · /contacts · /contact-add name phone
  Excel    /excel-sheets · /excel-add-sheet · /excel-write · /excel-read
  Word     /word-read · /word-append

If the user asks something unrelated to PC control, help them anyway with a short answer."""


# ── Models ───────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    session_id: str
    message: str


class ContactIn(BaseModel):
    name: str
    phone: str = ""
    email: str = ""
    note: str = ""


class Contact(ContactIn):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class ScriptIn(BaseModel):
    title: str
    language: str = "powershell"  # powershell | python | cmd | bash
    code: str
    tags: List[str] = []
    description: str = ""


class Script(ScriptIn):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ── Chat (streaming SSE) ─────────────────────────────────────────────────
@api.post("/chat")
async def chat(req: ChatRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "EMERGENT_LLM_KEY not configured")

    # Persist user message
    await db.messages.insert_one({
        "session_id": req.session_id,
        "role": "user",
        "content": req.message,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    # Load prior history for context
    history_docs = await db.messages.find(
        {"session_id": req.session_id}, {"_id": 0, "role": 1, "content": 1}
    ).sort("created_at", 1).to_list(200)

    llm = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=req.session_id,
        system_message=SYSTEM_PROMPT,
    ).with_model("anthropic", "claude-sonnet-4-6")

    # Replay history into the chat (excluding the current user message we just stored)
    prior = history_docs[:-1]
    for h in prior:
        if h["role"] == "user":
            # feed into internal history via a low-cost path: just append via send/stream
            pass  # LlmChat maintains history internally per session — we let it start fresh

    async def event_gen():
        assistant_buf: list[str] = []
        try:
            async for ev in llm.stream_message(UserMessage(text=req.message)):
                if isinstance(ev, TextDelta):
                    assistant_buf.append(ev.content)
                    yield ev.content
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            yield f"\n\n⚠️ AI error: {e}"
        finally:
            if assistant_buf:
                await db.messages.insert_one({
                    "session_id": req.session_id,
                    "role": "assistant",
                    "content": "".join(assistant_buf),
                    "created_at": datetime.now(timezone.utc).isoformat(),
                })

    return StreamingResponse(
        event_gen(),
        media_type="text/plain; charset=utf-8",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@api.get("/chat/history/{session_id}")
async def chat_history(session_id: str):
    docs = await db.messages.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(500)
    return docs


@api.delete("/chat/history/{session_id}")
async def clear_history(session_id: str):
    r = await db.messages.delete_many({"session_id": session_id})
    return {"deleted": r.deleted_count}


# ── Contacts CRUD ────────────────────────────────────────────────────────
@api.get("/contacts", response_model=List[Contact])
async def list_contacts():
    docs = await db.contacts.find({}, {"_id": 0}).sort("name", 1).to_list(1000)
    return docs


@api.post("/contacts", response_model=Contact)
async def add_contact(c: ContactIn):
    obj = Contact(**c.model_dump())
    await db.contacts.insert_one(obj.model_dump())
    return obj


@api.put("/contacts/{cid}", response_model=Contact)
async def update_contact(cid: str, c: ContactIn):
    doc = await db.contacts.find_one({"id": cid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Contact not found")
    doc.update(c.model_dump())
    await db.contacts.update_one({"id": cid}, {"$set": c.model_dump()})
    return doc


@api.delete("/contacts/{cid}")
async def delete_contact(cid: str):
    r = await db.contacts.delete_one({"id": cid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Contact not found")
    return {"ok": True}


# ── Script Vault ─────────────────────────────────────────────────────────
@api.get("/scripts", response_model=List[Script])
async def list_scripts():
    docs = await db.scripts.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return docs


@api.post("/scripts", response_model=Script)
async def add_script(s: ScriptIn):
    obj = Script(**s.model_dump())
    await db.scripts.insert_one(obj.model_dump())
    return obj


@api.delete("/scripts/{sid}")
async def delete_script(sid: str):
    r = await db.scripts.delete_one({"id": sid})
    if r.deleted_count == 0:
        raise HTTPException(404, "Script not found")
    return {"ok": True}


# ── Bridge ───────────────────────────────────────────────────────────────
BRIDGE_FILE = ROOT_DIR / "bridge.py"


@api.get("/bridge/download", response_class=PlainTextResponse)
async def bridge_download():
    if not BRIDGE_FILE.exists():
        raise HTTPException(404, "bridge.py not found on server")
    return PlainTextResponse(
        BRIDGE_FILE.read_text(encoding="utf-8"),
        headers={"Content-Disposition": 'attachment; filename="bridge.py"'},
    )


@api.get("/")
async def root():
    return {"service": "PC Assistant API", "status": "online"}


# Register
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("pc-assistant")


@app.on_event("shutdown")
async def _shutdown():
    client.close()
