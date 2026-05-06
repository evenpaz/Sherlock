import json
from typing import Any

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from utils.ai_agent import stream_chat_response
from utils.project_manager import build_all_projects_context, build_file_context, get_project

router = APIRouter(tags=["Chat"])


class ChatRequest(BaseModel):
    project_id: str | None = None   # None → global mode (search across all projects)
    message: str
    conversation_history: list[dict[str, Any]] = []


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest):
    global_mode = not request.project_id

    if global_mode:
        file_context, completeness_report = build_all_projects_context()
        project_name = "כל הפרויקטים"
    else:
        project = get_project(request.project_id)
        if not project:
            raise HTTPException(status_code=404, detail=f"Project '{request.project_id}' not found.")
        file_context, completeness_report = build_file_context(request.project_id)
        project_name = project["name"]

    async def event_generator():
        try:
            async for chunk in stream_chat_response(
                project_name=project_name,
                file_context=file_context,
                completeness_report=completeness_report,
                message=request.message,
                conversation_history=request.conversation_history,
                global_mode=global_mode,
            ):
                yield f"data: {json.dumps({'type': 'text', 'content': chunk})}\n\n"
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
