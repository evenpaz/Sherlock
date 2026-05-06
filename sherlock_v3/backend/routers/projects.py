from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from utils.project_manager import (
    create_project,
    get_project,
    scan_projects,
)

router = APIRouter(tags=["Projects"])


@router.get("/projects")
def list_projects():
    projects = scan_projects()
    return {"projects": projects}


@router.get("/projects/{project_id}/files")
def get_project_files(project_id: str):
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail=f"Project '{project_id}' not found.")
    return {
        "project_id": project_id,
        "name": project["name"],
        "files": [
            {"name": f["name"], "type": f["type"], "version": f["version"]}
            for f in project["files"]
        ],
        "status": project["status"],
        "missing": project["missing"],
    }


class CreateProjectRequest(BaseModel):
    name: str


@router.post("/projects/create")
def create_project_endpoint(request: CreateProjectRequest):
    try:
        return create_project(request.name)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
