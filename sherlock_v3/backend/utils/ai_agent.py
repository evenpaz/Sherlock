import os
from typing import AsyncIterator
import anthropic

_sync_client: anthropic.Anthropic | None = None
_async_client: anthropic.AsyncAnthropic | None = None

# ── Per-project mode ────────────────────────────────────────────────────────

SYSTEM_PROMPT_TEMPLATE = """אתה שרלוק — אנליסט מפרטים מומחה לפרויקט "{project_name}".

קיבלת את תיעוד הפרויקט הבא:

{file_context}

---
דוח שלמות הפרויקט:
{completeness_report}
---

כללים מחייבים:
1. בסס את כל תשובותיך אך ורק על המסמכים שסופקו. אל תמציא, תניח, או תחיל מידע שאינו מופיע במפורש.
2. ציין תמיד את מקור המידע בפורמט: (מקור: שם_הקובץ)
3. כאשר קיימות מספר גרסאות של אותו מסמך, תעדף את הגרסה הגבוהה יותר (למשל v2 על פני v1), אך הכר בכך שגרסאות ישנות יותר קיימות.
4. אם המידע המבוקש אינו קיים במסמכים: ציין בדיוק איזה סוג מסמך נדרש.
5. אם הפרויקט חסר מסמכים, ציין זאת בסוף תשובתך.
6. היה מדויק וטכני. השתמש בכותרות ורשימות לתשובות מורכבות.
7. בעת הפניה לנקודות קצה של API, כלול תמיד את שיטת HTTP, הנתיב, והפרמטרים הרלוונטיים.
8. השב תמיד בעברית, אלא אם המשתמש שואל בשפה אחרת.
"""

# ── Global mode (cross-project search) ─────────────────────────────────────

GLOBAL_SYSTEM_PROMPT_TEMPLATE = """אתה שרלוק — אנליסט מפרטים עם גישה לכל פרויקטי החברה.

תיעוד כל הפרויקטים הזמינים:

{file_context}

---
{completeness_report}
---

כללים מחייבים:
1. בסס את כל תשובותיך אך ורק על המסמכים שסופקו לעיל.
2. ציין תמיד את המקור בפורמט: (מקור: שם_הפרויקט / שם_הקובץ)
3. בעת השוואה בין פרויקטים, ציין במפורש לאיזה פרויקט אתה מתייחס.
4. אם שאלה רלוונטית לפרויקט ספציפי, ציין זאת.
5. אם מידע חסר, ציין איזה מסמך נדרש.
6. השב תמיד בעברית, אלא אם המשתמש שואל בשפה אחרת.
"""


def _get_sync_client() -> anthropic.Anthropic:
    global _sync_client
    if _sync_client is None:
        _sync_client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    return _sync_client


def _get_async_client() -> anthropic.AsyncAnthropic:
    global _async_client
    if _async_client is None:
        _async_client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    return _async_client


def build_system_prompt(
    project_name: str,
    file_context: str,
    completeness_report: str,
    global_mode: bool = False,
) -> str:
    template = GLOBAL_SYSTEM_PROMPT_TEMPLATE if global_mode else SYSTEM_PROMPT_TEMPLATE
    return template.format(
        project_name=project_name,
        file_context=file_context,
        completeness_report=completeness_report,
    )


async def stream_chat_response(
    project_name: str,
    file_context: str,
    completeness_report: str,
    message: str,
    conversation_history: list,
    global_mode: bool = False,
) -> AsyncIterator[str]:
    system_prompt = build_system_prompt(
        project_name, file_context, completeness_report, global_mode
    )
    messages = list(conversation_history) + [{"role": "user", "content": message}]

    async with _get_async_client().messages.stream(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=system_prompt,
        messages=messages,
    ) as stream:
        async for text in stream.text_stream:
            yield text


def call_claude(
    system_prompt: str,
    user_message: str,
    max_tokens: int = 4096,
    temperature: float | None = None,
) -> str:
    kwargs: dict = dict(
        model="claude-sonnet-4-6",
        max_tokens=max_tokens,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )
    if temperature is not None:
        kwargs["temperature"] = temperature
    response = _get_sync_client().messages.create(**kwargs)
    return response.content[0].text
