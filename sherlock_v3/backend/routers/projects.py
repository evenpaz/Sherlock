from fastapi import APIRouter, HTTPException

from utils.project_manager import (
    PROJECTS_DIR,
    build_file_context,
    get_mini_project,
    scan_procedures,
    scan_projects,
    scan_tables,
)

router = APIRouter(tags=["Projects"])


@router.get("/projects")
def list_projects():
    return {"projects": scan_projects()}


@router.get("/tables")
def list_tables():
    return scan_tables()


@router.get("/procedures")
def list_procedures():
    return scan_procedures()


@router.get("/context/{context_type}/{context_id:path}")
def get_context(context_type: str, context_id: str):
    allowed = {"mini_project", "project", "tables", "procedures"}
    if context_type not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"context_type must be one of: {', '.join(sorted(allowed))}",
        )

    if context_type == "tables":
        return {"context_type": "tables", **scan_tables()}

    if context_type == "procedures":
        return {"context_type": "procedures", **scan_procedures()}

    if context_type == "mini_project":
        if "/" not in context_id:
            raise HTTPException(
                status_code=422,
                detail="context_id for mini_project must be 'project_name/mini_project_name'",
            )
        proj_id, mini_id = context_id.split("/", 1)
        mp = get_mini_project(proj_id, mini_id)
        if not mp:
            raise HTTPException(status_code=404, detail=f"Mini-project '{context_id}' not found.")
        file_context, completeness = build_file_context("mini_project", context_id)
        return {
            "context_type": "mini_project",
            "context_id": context_id,
            "mini_project": mp,
            "file_context": file_context,
            "completeness_report": completeness,
        }

    # project
    if not (PROJECTS_DIR / context_id).is_dir():
        raise HTTPException(status_code=404, detail=f"Project '{context_id}' not found.")
    file_context, completeness = build_file_context("project", context_id)
    return {
        "context_type": "project",
        "context_id": context_id,
        "file_context": file_context,
        "completeness_report": completeness,
    }
