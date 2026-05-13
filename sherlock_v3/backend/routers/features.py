import csv
import io
import json
import os
import subprocess
import tempfile
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

from utils.ai_agent import call_claude
from utils.file_reader import read_file
from utils.project_manager import (
    PROCEDURES_DIR,
    PROJECTS_DIR,
    TABLES_DIR,
    _read_json,
    build_file_context,
    get_mini_project,
)

router = APIRouter(tags=["Features"])

_BACKEND_DIR = Path(__file__).parent.parent
_BUILDER_JS  = _BACKEND_DIR / "presentation_builder" / "builder.js"


class ContextRequest(BaseModel):
    context_id: str              # "Payment_System/checkout"
    context_type: str = "mini_project"


class PresentationRequest(BaseModel):
    context_id:   str            # "Payment_System/checkout"
    style:        str = "technical"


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
def get_swagger_view(request: ContextRequest):
    if "/" not in request.context_id:
        raise HTTPException(status_code=422, detail="context_id must be 'project/mini_project'.")
    proj_id, mini_id = request.context_id.split("/", 1)
    mp = get_mini_project(proj_id, mini_id)
    if not mp:
        raise HTTPException(status_code=404, detail=f"Mini-project '{request.context_id}' not found.")

    mini_path = PROJECTS_DIR / proj_id / mini_id
    postman_file = next(
        (f for f in mini_path.iterdir() if f.is_file() and "postman" in f.name.lower()),
        None,
    )
    if not postman_file:
        raise HTTPException(
            status_code=404,
            detail="לא נמצא קובץ Postman בתיקיית המיני-פרויקט.",
        )

    try:
        collection = json.loads(read_file(str(postman_file)))
    except json.JSONDecodeError:
        raise HTTPException(status_code=422, detail="קובץ ה-JSON של Postman אינו תקין.")

    endpoints = _parse_postman_collection(collection)
    return {
        "context_id": request.context_id,
        "collection_name": (collection.get("info") or {}).get("name", mini_id),
        "endpoints": endpoints,
    }


# ---------------------------------------------------------------------------
# Test cases
# ---------------------------------------------------------------------------

_TC_SYSTEM = "אתה מהנדס QA בכיר. צור תרחישי בדיקה ממסמכי מפרט. החזר JSON array תקין בלבד."


@router.post("/features/test-cases")
def generate_test_cases(request: ContextRequest):
    if "/" not in request.context_id:
        raise HTTPException(status_code=422, detail="context_id must be 'project/mini_project'.")
    proj_id, mini_id = request.context_id.split("/", 1)
    mp = get_mini_project(proj_id, mini_id)
    if not mp:
        raise HTTPException(status_code=404, detail=f"Mini-project '{request.context_id}' not found.")

    file_context, completeness_report = build_file_context("mini_project", request.context_id)

    prompt = f"""בצע תרחישי בדיקה מקיפים מתיעוד הפרויקט הבא.
החזר JSON array תקין בלבד (ללא markdown) במבנה:
[{{"id":"TC-001","scenario":"...","input":"...","expectedOutput":"...","priority":"גבוהה"}}]
ערכי עדיפות: "גבוהה", "בינונית", "נמוכה".
צור לפחות 12 תרחישים. כתוב בעברית.

תיעוד:
{file_context}

{completeness_report}"""

    raw = call_claude(_TC_SYSTEM, prompt)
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

    return {"context_id": request.context_id, "test_cases": test_cases}


# ---------------------------------------------------------------------------
# Presentation (Node.js pptxgenjs builder)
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
            detail=f"Node.js builder not found at {_BUILDER_JS}.",
        )
    if "/" not in request.context_id:
        raise HTTPException(status_code=422, detail="context_id must be 'project/mini_project'.")

    proj_id, mini_id = request.context_id.split("/", 1)
    mp = get_mini_project(proj_id, mini_id)
    if not mp:
        raise HTTPException(status_code=404, detail=f"Mini-project '{request.context_id}' not found.")

    file_context, _ = build_file_context("mini_project", request.context_id)

    user_message = (
        f"Extract structured presentation data from these project files and return JSON only.\n\n"
        f"Mini-project: {request.context_id}\n\n"
        f"FILES:\n{file_context}"
    )
    raw_response = call_claude(_EXTRACTION_SYSTEM, user_message, temperature=0)

    try:
        cleaned = raw_response.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
        content_data = json.loads(cleaned.strip())
    except (json.JSONDecodeError, IndexError) as exc:
        raise HTTPException(status_code=500, detail=f"Claude JSON parse error: {exc}")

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
        raise HTTPException(
            status_code=500,
            detail=f"Builder produced no output file. stderr: {result.stderr[:300]}",
        )

    background_tasks.add_task(_cleanup, output_path)
    safe_name = request.context_id.replace("/", "_")
    return FileResponse(
        output_path,
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        filename=f"sherlock_{safe_name}_{request.style}.pptx",
    )


# ---------------------------------------------------------------------------
# Export: Tables → Excel
# ---------------------------------------------------------------------------

@router.post("/features/export-tables")
def export_tables(background_tasks: BackgroundTasks):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
    except ImportError:
        raise HTTPException(status_code=500, detail="openpyxl is not installed.")

    tables_cfg = _read_json(TABLES_DIR / "config.json").get("tables", {})

    wb = openpyxl.Workbook()
    wb.remove(wb.active)                          # remove default sheet

    HEADER_FILL  = PatternFill("solid", fgColor="21262D")
    HEADER_FONT  = Font(bold=True, color="7C6AF7")
    CENTER       = Alignment(horizontal="center")

    def _style_header(row):
        for cell in row:
            cell.fill = HEADER_FILL
            cell.font = HEADER_FONT
            cell.alignment = CENTER

    # ── Summary sheet ──
    ws_sum = wb.create_sheet("סיכום")
    ws_sum.append(["שם טבלה", "תיאור", "עמודות", "בשימוש ב"])
    _style_header(ws_sum[1])
    for tname, tdata in tables_cfg.items():
        ws_sum.append([
            tname,
            tdata.get("description", ""),
            ", ".join(tdata.get("columns", [])),
            ", ".join(tdata.get("used_by", [])),
        ])
    ws_sum.column_dimensions["A"].width = 22
    ws_sum.column_dimensions["B"].width = 40
    ws_sum.column_dimensions["C"].width = 50
    ws_sum.column_dimensions["D"].width = 35

    # ── One sheet per table (read CSV for full column data) ──
    for tname, tdata in tables_cfg.items():
        sheet_name = tname[:31]
        ws = wb.create_sheet(sheet_name)

        # Try to read the CSV file
        csv_rows: list[list[str]] = []
        for ext in (".csv", ".xlsx"):
            tpath = TABLES_DIR / (tname + ext)
            if tpath.exists() and ext == ".csv":
                content = tpath.read_text(encoding="utf-8", errors="replace")
                reader = csv.reader(io.StringIO(content))
                csv_rows = list(reader)
                break

        if csv_rows:
            for i, row in enumerate(csv_rows):
                ws.append(row)
                if i == 0:
                    _style_header(ws[1])
        else:
            ws.append(["עמודה"])
            _style_header(ws[1])
            for col in tdata.get("columns", []):
                ws.append([col])

        for col_letter in ["A", "B", "C", "D", "E"]:
            ws.column_dimensions[col_letter].width = 28

    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".xlsx")
    wb.save(tmp.name)
    tmp.close()
    background_tasks.add_task(_cleanup, tmp.name)
    return FileResponse(
        tmp.name,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename="sherlock_tables.xlsx",
    )


# ---------------------------------------------------------------------------
# Export: Procedures → Word
# ---------------------------------------------------------------------------

@router.post("/features/export-procedures")
def export_procedures(background_tasks: BackgroundTasks):
    try:
        from docx import Document
        from docx.shared import Pt, RGBColor
    except ImportError:
        raise HTTPException(status_code=500, detail="python-docx is not installed.")

    procs_cfg = _read_json(PROCEDURES_DIR / "config.json").get("procedures", {})

    doc = Document()

    # Title
    title = doc.add_heading("מסמך פרוצדורות — Sherlock v3", level=0)
    title.alignment = 1  # center

    for pname, pdata in procs_cfg.items():
        doc.add_heading(pname, level=1)

        desc = pdata.get("description", "")
        if desc:
            doc.add_paragraph(desc)

        # Metadata table
        tbl = doc.add_table(rows=2, cols=2)
        tbl.style = "Table Grid"
        tbl.rows[0].cells[0].text = "טבלאות קשורות"
        tbl.rows[0].cells[1].text = "בשימוש ב"
        tbl.rows[1].cells[0].text = ", ".join(pdata.get("related_tables", [])) or "—"
        tbl.rows[1].cells[1].text = ", ".join(pdata.get("used_by", [])) or "—"
        doc.add_paragraph()

        # SQL content
        ppath = PROCEDURES_DIR / f"{pname}.sql"
        if ppath.exists():
            sql = ppath.read_text(encoding="utf-8")
            p = doc.add_paragraph()
            run = p.add_run(sql)
            run.font.name = "Courier New"
            run.font.size = Pt(9)

        doc.add_paragraph()

    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".docx")
    doc.save(tmp.name)
    tmp.close()
    background_tasks.add_task(_cleanup, tmp.name)
    return FileResponse(
        tmp.name,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        filename="sherlock_procedures.docx",
    )
