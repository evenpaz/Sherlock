"""
ai_agent.py — context-aware Claude agent with tool-use write capabilities.
"""

import json
import os
from typing import Any, AsyncIterator

import anthropic

# ── Client singletons ─────────────────────────────────────────────────────────
_sync_client:  anthropic.Anthropic      | None = None
_async_client: anthropic.AsyncAnthropic | None = None


def _sync() -> anthropic.Anthropic:
    global _sync_client
    if _sync_client is None:
        _sync_client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    return _sync_client


def _async() -> anthropic.AsyncAnthropic:
    global _async_client
    if _async_client is None:
        _async_client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    return _async_client


# ── Tool definition ───────────────────────────────────────────────────────────
UPDATE_CONFIG_TOOL: dict[str, Any] = {
    "name": "update_config",
    "description": (
        "Update configuration files when the user provides new information about tables or "
        "procedures. Call this when the user shares table structure, procedure details, or "
        "dependencies during conversation."
    ),
    "input_schema": {
        "type": "object",
        "properties": {
            "action": {
                "type": "string",
                "enum": ["add_table", "add_procedure", "add_dependency", "mark_missing_info"],
            },
            "data": {
                "type": "object",
                "description": (
                    "add_table → {table_name, description, columns:[]} | "
                    "add_procedure → {proc_name, description, related_tables:[], content?} | "
                    "add_dependency → {dep_type:'table'|'procedure', name} | "
                    "mark_missing_info → {reason?}"
                ),
            },
        },
        "required": ["action", "data"],
    },
}


# ── System prompt builders ────────────────────────────────────────────────────
_MAX_FILE_CHARS = 4000


def _fmt_files(files: dict[str, str]) -> str:
    if not files:
        return "אין קבצים."
    parts = []
    for fname, content in files.items():
        body = content[:_MAX_FILE_CHARS] + ("…[קובץ חתוך]" if len(content) > _MAX_FILE_CHARS else "")
        parts.append(f"=== {fname} ===\n{body}\n=== END ===")
    return "\n\n".join(parts)


def _build_global_prompt(ctx: dict) -> str:
    projects = ctx.get("projects", [])
    proj_lines = []
    for p in projects:
        mps = [mp["id"] for mp in p.get("mini_projects", [])]
        proj_lines.append(f"• {p['name']} ({p['id']}): {', '.join(mps) or 'אין מיני-פרויקטים'}")

    tbl_names  = ", ".join(ctx.get("tables_summary",     {}).get("tables",     {}).keys()) or "אין"
    proc_names = ", ".join(ctx.get("procedures_summary", {}).get("procedures", {}).keys()) or "אין"

    return f"""\
אתה שרלוק, סוכן בינה מלאכותית מומחה באיפיונים ותהליכים ארגוניים.
יש לך גישה לכל מאגר הידע הארגוני.

כל הפרויקטים במערכת:
{chr(10).join(proj_lines) or "אין פרויקטים."}

טבלאות גלובליות: {tbl_names}
פרוצדורות גלובליות: {proc_names}

כללים:
1. ענה תמיד בעברית.
2. זהה לאיזה פרויקטים/תהליכים השאלה רלוונטית וציין זאת.
3. בסס תשובות על המסמכים בלבד — אל תמציא.
4. ציין מקור: (מקור: project/mini_project/filename).
5. כשמציג נתונים טבלאיים: החזר {{"type":"table","headers":[...],"rows":[[...]]}}
"""


def _build_project_prompt(ctx: dict) -> str:
    name = ctx.get("project_name", "")
    summary = ctx.get("mini_projects_summary", {})
    lines = []
    for mp_name, info in summary.items():
        desc    = info.get("description") or "אין תיאור"
        flag    = "⚠️ missing_info" if info.get("missing_info") else "✅"
        tables  = ", ".join(info.get("depends_on_tables", [])) or "—"
        procs   = ", ".join(info.get("depends_on_procedures", [])) or "—"
        lines.append(f"• {mp_name} [{flag}]: {desc}\n  טבלאות: {tables} | פרוצדורות: {procs}")

    return f"""\
אתה שרלוק, סוכן מומחה לפרויקט: {name}

מיני-פרויקטים בפרויקט זה:
{chr(10).join(lines) or "אין מיני-פרויקטים."}

כללים:
1. ענה תמיד בעברית.
2. בסס תשובות על המסמכים בלבד.
3. ציין מקור: (מקור: mini_project/filename).
4. אם שאלה נוגעת למיני-פרויקט ספציפי — ציין זאת.
5. כשמציג נתונים טבלאיים: החזר {{"type":"table","headers":[...],"rows":[[...]]}}
"""


def _build_mini_project_prompt(ctx: dict, completeness_report: str) -> str:
    files_section = _fmt_files(ctx.get("files", {}))

    tables_section = ""
    for tname, tdata in ctx.get("related_tables", {}).items():
        cfg     = json.dumps(tdata.get("config", {}), ensure_ascii=False, indent=2)
        content = tdata.get("content", "")[:1000]
        tables_section += f"\n### טבלה: {tname}\n{cfg}\nעמודות:\n{content}\n"

    procs_section = ""
    for pname, pdata in ctx.get("related_procedures", {}).items():
        cfg     = json.dumps(pdata.get("config", {}), ensure_ascii=False, indent=2)
        content = pdata.get("content", "")[:2000]
        procs_section += f"\n### פרוצדורה: {pname}\n{cfg}\nSQL:\n{content}\n"

    return f"""\
אתה שרלוק, סוכן מומחה למיני-פרויקט: {ctx.get("mini_project_name", "")}
פרויקט אב: {ctx.get("parent_project", "")}

── תוכן קבצי המיני-פרויקט ──
{files_section}

── טבלאות קשורות (מהמאגר הגלובלי) ──
{tables_section or "אין טבלאות קשורות."}

── פרוצדורות קשורות (מהמאגר הגלובלי) ──
{procs_section or "אין פרוצדורות קשורות."}

סטטוס שלמות: {completeness_report}

── כללים ──
1. ענה תמיד בעברית.
2. בסס תשובות על המסמכים בלבד.
3. ציין מקורות: (מקור: filename).
4. אם מידע חסר — ציין בדיוק מה חסר.
5. כשמציג נתונים טבלאיים: החזר {{"type":"table","headers":[...],"rows":[[...]]}}

── זיהוי מידע חסר — חובה לבצע בכל הודעה ──
1. סרוק את הודעת המשתמש לאזכורים של שמות טבלאות (מילות מפתח: "טבלת", "table", "FROM", "JOIN")
   ושמות פרוצדורות ("פרוצדורה", "procedure", "EXEC", "CALL").
2. לכל שם שמזוהה — בדוק אם הוא קיים ב-related_tables / related_procedures.
3. אם לא קיים: שאל: "זיהיתי אזכור של [name] שאינו מתועד. האם תוכל לספק תיאור ומבנה?"
4. אם המשתמש מספק מידע — קרא ל-update_config tool.
5. אם המשתמש מסרב — קרא ל-update_config עם action: mark_missing_info וציין: "⚠️ סומן כמידע חסר"

יכולות כתיבה: כשמשתמש מספק מידע חדש, קרא ל-update_config tool לשמירתו.
"""


def _build_tables_prompt(ctx: dict) -> str:
    tables_json  = json.dumps(ctx.get("tables_config", {}), ensure_ascii=False, indent=2)
    files_section = _fmt_files(ctx.get("files", {}))
    return f"""\
אתה שרלוק, סוכן מומחה לטבלאות מסד הנתונים.

── מאגר הטבלאות ──
{tables_json}

── תוכן קבצי הטבלאות ──
{files_section}

כללים:
1. ענה תמיד בעברית.
2. בסס תשובות על הקבצים בלבד.
3. כשמציג מבנה טבלה: החזר {{"type":"table","headers":["עמודה","סוג","nullable","תיאור"],"rows":[...]}}
4. ציין לאילו פרויקטים כל טבלה שייכת (שדה used_by).
"""


def _build_procedures_prompt(ctx: dict) -> str:
    procs_json   = json.dumps(ctx.get("procedures_config", {}), ensure_ascii=False, indent=2)
    files_section = _fmt_files(ctx.get("files", {}))
    return f"""\
אתה שרלוק, סוכן מומחה לפרוצדורות SQL.

── מאגר הפרוצדורות ──
{procs_json}

── תוכן הפרוצדורות ──
{files_section}

כללים:
1. ענה תמיד בעברית.
2. הסבר פרוצדורות בשפה ברורה + הצג SQL מדויק.
3. ציין לאילו טבלאות ופרויקטים כל פרוצדורה קשורה.
4. כשמציג נתונים מובנים: החזר {{"type":"table","headers":[...],"rows":[...]}}
"""


def build_system_prompt(
    context_type: str,
    context_data: dict,
    completeness_report: str = "",
) -> str:
    if context_type == "mini_project":
        return _build_mini_project_prompt(context_data, completeness_report)
    return {
        "global":     _build_global_prompt,
        "project":    _build_project_prompt,
        "tables":     _build_tables_prompt,
        "procedures": _build_procedures_prompt,
    }.get(context_type, _build_global_prompt)(context_data)


# ── Tool execution ────────────────────────────────────────────────────────────

def _execute_tool(tool_input: dict, context_type: str, context_id: str) -> dict:
    from .project_manager import (
        PROCEDURES_DIR,
        add_dependency,
        update_mini_project_config,
        update_procedure_config,
        update_table_config,
    )

    action = tool_input.get("action", "")
    data   = tool_input.get("data",   {})

    try:
        if action == "add_table":
            tname = data.get("table_name", "unknown")
            update_table_config(tname, {
                "description":  data.get("description", ""),
                "columns":      data.get("columns", []),
                "used_by":      [],
            })
            return {"message": f"עדכנתי קונפיגורציה עם פרטי הטבלה '{tname}'",
                    "content": f"Added table {tname}"}

        if action == "add_procedure":
            pname = data.get("proc_name", "unknown")
            update_procedure_config(pname, {
                "description":    data.get("description", ""),
                "related_tables": data.get("related_tables", []),
                "used_by":        [],
            })
            if data.get("content"):
                (PROCEDURES_DIR / f"{pname}.sql").write_text(data["content"], encoding="utf-8")
            return {"message": f"עדכנתי קונפיגורציה עם פרטי הפרוצדורה '{pname}'",
                    "content": f"Added procedure {pname}"}

        if action == "add_dependency" and "/" in (context_id or ""):
            proj_id, mini_id = context_id.split("/", 1)
            dep_type = data.get("dep_type", "table")
            dep_name = data.get("name", "")
            add_dependency(proj_id, mini_id, dep_type, dep_name)
            return {"message": f"הוספתי תלות ב-{dep_type} '{dep_name}'",
                    "content": f"Dependency added: {dep_name}"}

        if action == "mark_missing_info" and "/" in (context_id or ""):
            proj_id, mini_id = context_id.split("/", 1)
            update_mini_project_config(proj_id, mini_id, {"missing_info": True})
            return {"message": "⚠️ סומן כמידע חסר במיני-פרויקט",
                    "content": "Marked as missing info"}

        return {"message": f"בוצעה פעולה: {action}", "content": "Done"}
    except Exception as exc:
        return {"message": f"שגיאה בעדכון: {exc}", "content": f"Error: {exc}"}


# ── Streaming ─────────────────────────────────────────────────────────────────

async def stream_chat_response(
    context_type:         str,
    context_data:         dict,
    completeness_report:  str,
    message:              str,
    conversation_history: list,
    context_id:           str = "",
) -> AsyncIterator[str]:
    system = build_system_prompt(context_type, context_data, completeness_report)
    tools  = [UPDATE_CONFIG_TOOL] if context_type == "mini_project" else []
    msgs   = list(conversation_history) + [{"role": "user", "content": message}]

    kwargs: dict[str, Any] = dict(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=system,
        messages=msgs,
    )
    if tools:
        kwargs["tools"] = tools

    # ── First pass ───────────────────────────────────────────────
    async with _async().messages.stream(**kwargs) as stream:
        async for text in stream.text_stream:
            yield text
        final = await stream.get_final_message()

    # ── Handle tool use ──────────────────────────────────────────
    if getattr(final, "stop_reason", None) == "tool_use" and tools:
        tool_results: list[dict] = []

        for block in final.content:
            if getattr(block, "type", None) == "tool_use":
                result = _execute_tool(block.input, context_type, context_id)
                yield f"\n\n✅ {result['message']}\n\n"
                tool_results.append({
                    "type":        "tool_result",
                    "tool_use_id": block.id,
                    "content":     result["content"],
                })

        if tool_results:
            # Serialize assistant content blocks for the follow-up message
            asst_content = [
                b.model_dump() if hasattr(b, "model_dump") else dict(b)
                for b in final.content
            ]
            follow_up_msgs = msgs + [
                {"role": "assistant", "content": asst_content},
                {"role": "user",      "content": tool_results},
            ]
            kwargs2: dict[str, Any] = {**kwargs, "messages": follow_up_msgs}

            async with _async().messages.stream(**kwargs2) as stream2:
                async for text in stream2.text_stream:
                    yield text


# ── Simple non-streaming call (used by features router) ───────────────────────

def call_claude(
    system_prompt: str,
    user_message:  str,
    max_tokens:    int   = 4096,
    temperature:   float | None = None,
) -> str:
    kwargs: dict[str, Any] = dict(
        model="claude-sonnet-4-6",
        max_tokens=max_tokens,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )
    if temperature is not None:
        kwargs["temperature"] = temperature
    return _sync().messages.create(**kwargs).content[0].text
