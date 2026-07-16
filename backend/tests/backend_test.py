"""Backend API tests for PC Assistant."""
import os
import uuid
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or "https://pc-config-wizard-3.preview.emergentagent.com"
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def sid():
    return f"TEST_{uuid.uuid4()}"


# ── Root ─────────────────────────────────────────────
def test_root():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("status") == "online"


# ── Chat streaming ───────────────────────────────────
def test_chat_stream(sid):
    r = requests.post(f"{API}/chat", json={"session_id": sid, "message": "Say only the word: PONG"}, stream=True, timeout=60)
    assert r.status_code == 200
    chunks = []
    for chunk in r.iter_content(chunk_size=None, decode_unicode=True):
        if chunk:
            chunks.append(chunk)
    text = "".join(chunks)
    assert len(text) > 0
    assert "AI error" not in text, f"AI error in stream: {text}"
    print("Chat response:", text[:200])


def test_chat_history(sid):
    r = requests.get(f"{API}/chat/history/{sid}")
    assert r.status_code == 200
    docs = r.json()
    assert isinstance(docs, list)
    assert len(docs) >= 2  # user + assistant
    roles = [d["role"] for d in docs]
    assert "user" in roles and "assistant" in roles


def test_chat_history_delete(sid):
    r = requests.delete(f"{API}/chat/history/{sid}")
    assert r.status_code == 200
    assert r.json()["deleted"] >= 2
    r2 = requests.get(f"{API}/chat/history/{sid}")
    assert r2.json() == []


# ── Contacts CRUD ────────────────────────────────────
def test_contacts_crud():
    # Create
    payload = {"name": "TEST_John", "phone": "+15550001", "email": "j@t.com", "note": "n"}
    r = requests.post(f"{API}/contacts", json=payload)
    assert r.status_code == 200
    c = r.json()
    assert c["name"] == "TEST_John" and "id" in c
    cid = c["id"]

    # List
    r = requests.get(f"{API}/contacts")
    assert r.status_code == 200
    assert any(x["id"] == cid for x in r.json())

    # Update
    r = requests.put(f"{API}/contacts/{cid}", json={**payload, "note": "updated"})
    assert r.status_code == 200

    r = requests.get(f"{API}/contacts")
    found = next(x for x in r.json() if x["id"] == cid)
    assert found["note"] == "updated"

    # Delete
    r = requests.delete(f"{API}/contacts/{cid}")
    assert r.status_code == 200

    r = requests.delete(f"{API}/contacts/{cid}")
    assert r.status_code == 404


# ── Scripts CRUD ─────────────────────────────────────
def test_scripts_crud():
    payload = {"title": "TEST_Script", "language": "powershell", "code": "Write-Host hi", "tags": ["t"], "description": "d"}
    r = requests.post(f"{API}/scripts", json=payload)
    assert r.status_code == 200
    s = r.json()
    sid_ = s["id"]

    r = requests.get(f"{API}/scripts")
    assert any(x["id"] == sid_ for x in r.json())

    r = requests.delete(f"{API}/scripts/{sid_}")
    assert r.status_code == 200

    r = requests.delete(f"{API}/scripts/{sid_}")
    assert r.status_code == 404


# ── Bridge download ──────────────────────────────────
def test_bridge_download():
    r = requests.get(f"{API}/bridge/download")
    assert r.status_code == 200
    assert len(r.text) > 100
