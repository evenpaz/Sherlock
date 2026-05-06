import json
import os
import subprocess
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

from utils.ai_agent import call_claude
from utils.file_reader import read_file
from utils.project_manager import build_file_context, get_project

router = APIRouter(tags=["Features"])

_BACKEND_DIR = Path(__file__).parent.parent
_BUILDER_JS  = _BACKEND_DIR / "presentation_builder" / "builder.js"


class ProjectRequest(BaseModel):
    project_id: str


class PresentationRequest(BaseModel):
    project_id: str
    style: str = "technical"   # "technical" | "styled"


# ---------------------------------------------------------------------------
# Cleanup helper
# ---------------------------------------------------------------------------

def _cleanup(path: str):
    try:
        os.unlink(path)
    except OSError:
        pass


# ---------------------------------------------------------------------------
# Swagger / Postman view
# ---------------------------------------------------------------------------

def _parse_postman_collection(collection: dict) -> list[dict]:
    endpoints: list[dict] = []

    def _walk(items: list):
        for item in items:
            if "item" in item:
                _walk(item["item"])
            elif "request" in item:
                req = item["request"]
                method = req.get("method", "GET").upper()
                url = req.get("url", {})
                if isinstance(url, str):
                    path = url
                else:
                    segments = url.get("path", [])
                    path = "/" + "/".join(str(s) for s in segments) if segments else url.get("raw", "")

                body = None
                raw_body = (req.get("body") or {}).get("raw")
                if raw_body:
                    try:
                        body = json.loads(raw_body)
                    except (json.JSONDecodeError, TypeError):
                        body = raw_body

                response_example = None
                responses = item.get("response") or []
                if responses:
                    resp_body = (responses[0] or {}).get("body")
                    if resp_body:
                        try:
                            response_example = json.loads(resp_body)
                        except (json.JSONDecodeError, TypeError):
                            response_example = resp_body

                endpoints.append({
                    "method": method,
                    "path": path,
                    "description": item.get("name", ""),
                    "requestBody": body,
                    "responseExample": response_example,
                    "headers": req.get("header", []),
                })

    if "item" in collection:
        _walk(collection["item"])

    return endpoints


@router.post("/features/swagger")
def get_swagger_view(request: ProjectRequest):
    project = get_project(request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail=f"Project '{request.project_id}' not found.")

    api_file = next((f for f in project["files"] if f["type"] == "api_collection"), None)
    if not api_file:
        raise HTTPException(
            status_code=404,
            detail="לא נמצא אוסף API בפרויקט זה. העלה קובץ Postman JSON כדי להשתמש בפיצ'ר זה.",
        )

    raw = read_file(api_file["path"])
    try:
        collection = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(status_code=422, detail="קובץ ה-JSON של אוסף ה-API אינו תקין.")

    endpoints = _parse_postman_collection(collection)
    return {
        "project_id": request.project_id,
        "collection_name": (collection.get("info") or {}).get("name", request.project_id),
        "endpoints": endpoints,
    }


# ---------------------------------------------------------------------------
# Presentation  (Node.js pptxgenjs builder)
# ---------------------------------------------------------------------------

_EXTRACTION_SYSTEM = """\
You are a data extraction assistant. Your ONLY job is to extract \
information from the project files provided in this message and \
return it as JSON.

STRICT RULES:
1. Base ALL content ONLY on the files provided below — nothing else.
2. Do NOT use any information from previous conversations or context.
3. Do NOT invent, assume, or add content that is not in the files.
4. Return ONLY valid JSON — no markdown fences, no explanation, no preamble.
5. All string values must be in Hebrew.
6. If a field cannot be found in the files, write "לא צוין במסמכים" for that field.

Return JSON matching this exact schema:
{
  "projectName": "string",
  "tagline": "one Hebrew sentence describing what this project does",
  "problem": [
    { "title": "string", "body": "string" },
    { "title": "string", "body": "string" },
    { "title": "string", "body": "string" }
  ],
  "solution": [
    { "title": "string", "body": "string" },
    { "title": "string", "body": "string" },
    { "title": "string", "body": "string" },
    { "title": "string", "body": "string" }
  ],
  "architecture": {
    "frontend": ["string", "string", "string"],
    "backend":  ["string", "string", "string"],
    "ai":       ["string", "string", "string"]
  },
  "endpoints": [
    { "method": "GET|POST|PUT|DELETE", "path": "/path", "description": "string" }
  ],
  "nextSteps": ["string", "string", "string"]
}\
"""


@router.post("/features/presentation")
def generate_presentation(request: PresentationRequest, background_tasks: BackgroundTasks):
    if not _BUILDER_JS.exists():
        raise HTTPException(
            status_code=500,
            detail=f"Node.js builder not found at {_BUILDER_JS}. Run: cd presentation_builder && npm install",
        )

    project = get_project(request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail=f"Project '{request.project_id}' not found.")

    file_context, _ = build_file_context(request.project_id)

    # 1. Ask Claude to extract structured JSON — temperature=0 for deterministic extraction
    user_message = (
        f"Extract structured data from these project files and return JSON only.\n\n"
        f"Project name: {request.project_id}\n\n"
        f"FILES:\n{file_context}"
    )
    raw_response = call_claude(_EXTRACTION_SYSTEM, user_message, temperature=0)

    # 2. Strip any accidental markdown fences and parse
    try:
        cleaned = raw_response.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
        content_data = json.loads(cleaned.strip())
    except (json.JSONDecodeError, IndexError) as exc:
        raise HTTPException(status_code=500, detail=f"Claude JSON parse error: {exc}")

    # 3. Run Node.js builder via subprocess
    payload = json.dumps({"content": content_data, "style": request.style}, ensure_ascii=False)

    result = subprocess.run(
        ["node", str(_BUILDER_JS)],
        input=payload,
        capture_output=True,
        text=True,
        encoding="utf-8",
        cwd=str(_BACKEND_DIR),
    )

    if result.returncode != 0:
        raise HTTPException(
            status_code=500,
            detail=f"Presentation builder failed (exit {result.returncode}): {result.stderr[:600]}",
        )

    output_path = result.stdout.strip()

    if not output_path or not os.path.exists(output_path):
        detail = f"Builder produced no output file. stderr: {result.stderr[:300]}"
        raise HTTPException(status_code=500, detail=detail)

    background_tasks.add_task(_cleanup, output_path)

    return FileResponse(
        output_path,
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        filename=f"sherlock_{request.project_id}_{request.style}.pptx",
    )


# ---------------------------------------------------------------------------
# Test cases
# ---------------------------------------------------------------------------

@router.post("/features/test-cases")
def generate_test_cases(request: ProjectRequest):
    project = get_project(request.project_id)
    if not project:
        raise HTTPException(status_code=404, detail=f"Project '{request.project_id}' not found.")

    file_context, completeness_report = build_file_context(request.project_id)

    prompt = f"""בצע תרחישי בדיקה מקיפים מתיעוד הפרויקט הבא.
החזר JSON array תקין בלבד (ללא markdown) במבנה:
[
  {{
    "id": "TC-001",
    "scenario": "תיאור התרחיש",
    "input": "נתוני קלט או פעולת משתמש",
    "expectedOutput": "תוצאה צפויה",
    "priority": "גבוהה"
  }}
]
ערכי עדיפות: "גבוהה", "בינונית", "נמוכה".
צור לפחות 12 תרחישים: מסלולים מוצלחים, גבולות, שגיאות, אימות, ואבטחה. כתוב בעברית.

תיעוד הפרויקט:
{file_context}

{completeness_report}"""

    system = "אתה מהנדס QA בכיר. צור תרחישי בדיקה ממסמכי מפרט. החזר JSON array תקין בלבד."
    raw = call_claude(system, prompt)

    try:
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
        test_cases = json.loads(cleaned.strip())
        if not isinstance(test_cases, list):
            raise ValueError("Expected JSON array")
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(status_code=500, detail=f"שגיאה בפענוח תרחישי הבדיקה: {e}")

    return {"project_id": request.project_id, "test_cases": test_cases}
