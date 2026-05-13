from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from utils.project_manager import (
    PROCEDURES_DIR,
    PROJECTS_DIR,
    TABLES_DIR,
    _build_mini_project,
    _read_json,
    _write_json,
    create_mini_project,
    create_project,
    get_mini_project,
    scan_tables,
    scan_procedures,
    update_table_config,
    update_procedure_config,
)

router = APIRouter(tags=["Files"])

_ALLOWED_EXTS = {".txt", ".pdf", ".json", ".docx", ".doc", ".md", ".csv", ".xlsx", ".sql"}
_MAX_BYTES    = 10 * 1024 * 1024  # 10 MB


# ── Project creation ──────────────────────────────────────────────────────────

class CreateProjectBody(BaseModel):
    project_name: str


@router.post("/projects/create")
def create_project_endpoint(body: CreateProjectBody):
    name = body.project_name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="project_name cannot be empty.")
    dest = PROJECTS_DIR / name
    if dest.exists():
        raise HTTPException(status_code=409, detail=f"Project '{name}' already exists.")
    return create_project(name)


# ── Mini-project creation ─────────────────────────────────────────────────────

class CreateMiniProjectBody(BaseModel):
    name: str
    description: str | None = None


@router.post("/projects/{project_id}/mini-projects/create")
def create_mini_project_endpoint(project_id: str, body: CreateMiniProjectBody):
    proj_path = PROJECTS_DIR / project_id
    if not proj_path.is_dir():
        raise HTTPException(status_code=404, detail=f"Project '{project_id}' not found.")
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="name cannot be empty.")
    if (proj_path / name).exists():
        raise HTTPException(status_code=409, detail=f"Mini-project '{name}' already exists in '{project_id}'.")
    return create_mini_project(project_id, name, body.description)


# ── File upload ───────────────────────────────────────────────────────────────

@router.post("/files/upload")
async def upload_file(
    context_type: str = Form(...),   # "mini_project" | "table" | "procedure"
    context_id:   str = Form(...),   # "Payment_System/checkout" | table name | proc name
    file: UploadFile = File(...),
):
    ext = Path(file.filename).suffix.lower()
    if ext not in _ALLOWED_EXTS:
        raise HTTPException(
            status_code=422,
            detail=f"Extension '{ext}' not allowed. Accepted: {', '.join(sorted(_ALLOWED_EXTS))}",
        )

    content = await file.read()
    if len(content) > _MAX_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds the 10 MB limit.")

    if context_type == "mini_project":
        if "/" not in context_id:
            raise HTTPException(status_code=422, detail="context_id must be 'project/mini_project'.")
        proj_id, mini_id = context_id.split("/", 1)
        dest_dir = PROJECTS_DIR / proj_id / mini_id
        if not dest_dir.is_dir():
            raise HTTPException(status_code=404, detail=f"Mini-project '{context_id}' not found.")

        (dest_dir / file.filename).write_bytes(content)

        # Update config.json files list
        cfg_path = dest_dir / "config.json"
        cfg = _read_json(cfg_path)
        files_list: list = cfg.get("files", [])
        if file.filename not in files_list:
            files_list.append(file.filename)
        cfg["files"] = files_list
        _write_json(cfg_path, cfg)

        return get_mini_project(proj_id, mini_id)

    elif context_type == "table":
        TABLES_DIR.mkdir(parents=True, exist_ok=True)
        (TABLES_DIR / file.filename).write_bytes(content)
        return scan_tables()

    elif context_type == "procedure":
        PROCEDURES_DIR.mkdir(parents=True, exist_ok=True)
        (PROCEDURES_DIR / file.filename).write_bytes(content)
        return scan_procedures()

    else:
        raise HTTPException(
            status_code=422,
            detail="context_type must be 'mini_project', 'table', or 'procedure'.",
        )


# ── Table creation ────────────────────────────────────────────────────────────

class CreateTableBody(BaseModel):
    table_name:  str
    description: str
    columns:     list[str] = []


@router.post("/tables/create")
def create_table(body: CreateTableBody):
    name = body.table_name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="table_name cannot be empty.")
    entry = {
        "description": body.description,
        "columns": body.columns,
        "used_by": [],
    }
    TABLES_DIR.mkdir(parents=True, exist_ok=True)
    update_table_config(name, entry)
    return scan_tables()


# ── Procedure creation ────────────────────────────────────────────────────────

class CreateProcedureBody(BaseModel):
    proc_name:       str
    description:     str
    related_tables:  list[str] = []
    content:         str | None = None  # SQL body (optional)


@router.post("/procedures/create")
def create_procedure(body: CreateProcedureBody):
    name = body.proc_name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="proc_name cannot be empty.")
    entry = {
        "description": body.description,
        "related_tables": body.related_tables,
        "used_by": [],
    }
    PROCEDURES_DIR.mkdir(parents=True, exist_ok=True)
    update_procedure_config(name, entry)

    if body.content:
        (PROCEDURES_DIR / f"{name}.sql").write_text(body.content, encoding="utf-8")

    return scan_procedures()
