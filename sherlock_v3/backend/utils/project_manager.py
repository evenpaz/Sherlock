import re
import time
import unicodedata
from pathlib import Path
from typing import Any

from .file_reader import read_file

PROJECTS_DIR = Path(__file__).parent.parent / "projects"

REQUIRED_TYPES = {
    "business_spec": "מסמך מפרט עסקי",
    "technical_spec": "מסמך מפרט טכני",
    "api_collection": "אוסף API (Postman/JSON)",
}

_TYPE_PATTERNS = [
    ("business_spec", re.compile(r"business.*spec", re.I)),
    ("technical_spec", re.compile(r"technical.*spec", re.I)),
    ("api_collection", re.compile(r"api.*collection|postman", re.I)),
]

_VERSION_RE = re.compile(r"v(\d+)", re.I)


def _detect_type(filename: str) -> str:
    for type_name, pattern in _TYPE_PATTERNS:
        if pattern.search(filename):
            return type_name
    return "other"


def _extract_version(filename: str) -> int:
    m = _VERSION_RE.search(filename)
    return int(m.group(1)) if m else 0


def _get_project_files(project_path: Path) -> list[dict[str, Any]]:
    files = []
    for f in project_path.iterdir():
        if f.is_file() and not f.name.startswith("."):
            files.append(
                {
                    "name": f.name,
                    "type": _detect_type(f.name),
                    "version": _extract_version(f.name),
                    "path": str(f),
                    "size": f.stat().st_size,
                }
            )
    return sorted(files, key=lambda x: (x["type"], -x["version"]))


def _check_completeness(files: list[dict[str, Any]]) -> dict[str, Any]:
    found = {f["type"] for f in files}
    missing = [label for t, label in REQUIRED_TYPES.items() if t not in found]
    return {"status": "complete" if not missing else "incomplete", "missing": missing}


def slugify(name: str) -> str:
    """Convert a project name (including Hebrew) into a filesystem-safe slug."""
    # Strip only truly filesystem-unsafe characters; preserve Hebrew, Latin, digits
    cleaned = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "", name, flags=re.UNICODE).strip()
    slug = re.sub(r"[\s]+", "_", cleaned)
    return slug or f"project_{int(time.time())}"


def create_project(name: str) -> dict[str, Any]:
    """Create a new empty project folder and return its metadata."""
    name = name.strip()
    if not name:
        raise ValueError("Project name cannot be empty.")

    slug = slugify(name)

    project_path = PROJECTS_DIR / slug
    if project_path.exists():
        slug = f"{slug}_{int(time.time())}"
        project_path = PROJECTS_DIR / slug

    project_path.mkdir(parents=True)

    return {
        "id": slug,
        "name": name,
        "files": [],
        "status": "incomplete",
        "missing": list(REQUIRED_TYPES.values()),
    }


def scan_projects() -> list[dict[str, Any]]:
    if not PROJECTS_DIR.exists():
        return []
    projects = []
    for d in sorted(PROJECTS_DIR.iterdir()):
        if d.is_dir() and not d.name.startswith("."):
            files = _get_project_files(d)
            c = _check_completeness(files)
            projects.append(
                {
                    "id": d.name,
                    "name": d.name.replace("_", " "),
                    "files": [{"name": f["name"], "type": f["type"], "version": f["version"]} for f in files],
                    "status": c["status"],
                    "missing": c["missing"],
                }
            )
    return projects


def get_project(project_id: str) -> dict[str, Any] | None:
    project_path = PROJECTS_DIR / project_id
    if not project_path.exists():
        return None
    files = _get_project_files(project_path)
    c = _check_completeness(files)
    return {
        "id": project_id,
        "name": project_id.replace("_", " "),
        "files": files,
        "status": c["status"],
        "missing": c["missing"],
    }


def build_file_context(project_id: str) -> tuple[str, str]:
    """Returns (file_context_string, completeness_report_string) for the AI agent."""
    project = get_project(project_id)
    if not project:
        return "", "Project not found."

    by_type: dict[str, list] = {}
    for f in project["files"]:
        by_type.setdefault(f["type"], []).append(f)

    parts: list[str] = []
    for file_type, type_files in by_type.items():
        sorted_files = sorted(type_files, key=lambda x: x["version"], reverse=True)
        primary = sorted_files[0]
        parts.append(
            f"\n=== FILE: {primary['name']} (PRIMARY — version {primary['version']}) ===\n"
            f"{read_file(primary['path'])}\n"
            f"=== END: {primary['name']} ===\n"
        )
        for older in sorted_files[1:]:
            parts.append(
                f"\n=== FILE: {older['name']} (SUPPLEMENTARY — version {older['version']}) ===\n"
                f"{read_file(older['path'])}\n"
                f"=== END: {older['name']} ===\n"
            )

    file_context = "\n".join(parts)

    if project["missing"]:
        completeness_report = f"סטטוס: חסר מידע\nמסמכים חסרים: {', '.join(project['missing'])}"
    else:
        completeness_report = "סטטוס: מלא — כל המסמכים הנדרשים קיימים."

    return file_context, completeness_report


def build_all_projects_context() -> tuple[str, str]:
    """Load context from every project for Global Mode queries."""
    projects = scan_projects()
    if not projects:
        return "אין פרויקטים זמינים.", "אין פרויקטים טעונים."

    all_parts: list[str] = []
    for p in projects:
        ctx, _ = build_file_context(p["id"])
        header = f"\n{'='*60}\nPROJECT: {p['name']} (id: {p['id']}) | Status: {p['status']}\n{'='*60}"
        all_parts.append(f"{header}\n{ctx}")

    report = f"{len(projects)} פרויקטים טעונים: {', '.join(p['name'] for p in projects)}"
    return "\n\n".join(all_parts), report
