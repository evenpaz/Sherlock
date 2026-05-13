import json
from typing import Any

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from utils.ai_agent import stream_chat_response
from utils.project_manager import (
    PROJECTS_DIR,
    get_mini_project,
    get_structured_context,
)

router = APIRouter(tags=["Chat"])


class ChatRequest(BaseModel):
    # context_id examples:
    #   "Payment_System/checkout" → mini_project
    #   "Payment_System"          → project
    #   "tables"                  → tables
    #   "procedures"              → procedures
    #   null                      → global mode
    context_id:           str | None = None
    message:              str
    conversation_history: list[dict[str, Any]] = []


def _resolve(context_id: str | None) -> tuple[str, str, dict, str]:
    """Returns (context_type, context_id, context_data, completeness_report)."""

    if not context_id:
        return "global", "", get_structured_context("global", ""), ""

    if context_id == "tables":
        return "tables", "tables", get_structured_context("tables", ""), ""

    if context_id == "procedures":
        return "procedures", "procedures", get_structured_context("procedures", ""), ""

    if "/" in context_id:
        proj_id, mini_id = context_id.split("/", 1)
        mp = get_mini_project(proj_id, mini_id)
        if not mp:
            raise HTTPException(status_code=404, detail=f"Mini-project '{context_id}' not found.")
        ctx = get_structured_context("mini_project", context_id)
        status  = ctx.get("status", "unknown")
        missing = ctx.get("missing", [])
        report  = (
            "Status: COMPLETE"
            if status == "complete"
            else f"Status: INCOMPLETE. Missing: {', '.join(missing)}"
        )
        return "mini_project", context_id, ctx, report

    # project
    if not (PROJECTS_DIR / context_id).is_dir():
        raise HTTPException(status_code=404, detail=f"Project '{context_id}' not found.")
    return "project", context_id, get_structured_context("project", context_id), ""


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest):
    context_type, context_id, context_data, completeness_report = _resolve(request.context_id)

    async def event_generator():
        try:
            async for chunk in stream_chat_response(
                context_type=context_type,
                context_data=context_data,
                completeness_report=completeness_report,
                message=request.message,
                conversation_history=request.conversation_history,
                context_id=context_id,
            ):
                yield f"data: {json.dumps({'type': 'text', 'content': chunk})}\n\n"
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'type': 'error', 'content': str(exc)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
