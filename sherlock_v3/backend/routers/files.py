from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from utils.project_manager import PROJECTS_DIR, get_project

router = APIRouter(tags=["Files"])

_ALLOWED_EXTENSIONS = {".txt", ".pdf", ".json", ".docx", ".doc", ".md"}
_MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/files/upload")
async def upload_file(
    project_id: str = Form(...),
    file: UploadFile = File(...),
):
    ext = Path(file.filename).suffix.lower()
    if ext not in _ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=422,
            detail=f"File type '{ext}' not supported. Allowed: {', '.join(sorted(_ALLOWED_EXTENSIONS))}",
        )

    content = await file.read()
    if len(content) > _MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds the 10 MB size limit.")

    project_path = PROJECTS_DIR / project_id
    project_path.mkdir(parents=True, exist_ok=True)

    dest = project_path / file.filename
    dest.write_bytes(content)

    project = get_project(project_id)
    return {
        "message": f"'{file.filename}' uploaded successfully.",
        "project_id": project_id,
        "file_name": file.filename,
        "project_status": project["status"],
        "missing": project["missing"],
    }
