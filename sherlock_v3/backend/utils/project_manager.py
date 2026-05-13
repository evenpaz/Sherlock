"""
project_manager.py — unified data layer for the new data/ hierarchy.

Directory layout (relative to backend/):
  data/projects/{project}/{mini_project}/  — spec files + config.json
  data/table_structures/                   — *.csv / *.xlsx + config.json
  data/procedures/                         — *.sql + config.json
"""

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .file_reader import read_file

# ── Root paths ────────────────────────────────────────────────────────────────
_BACKEND = Path(__file__).parent.parent
DATA_DIR      = _BACKEND / "data"
PROJECTS_DIR  = DATA_DIR / "projects"
TABLES_DIR    = DATA_DIR / "table_structures"
PROCEDURES_DIR = DATA_DIR / "procedures"

# ── JSON helpers ──────────────────────────────────────────────────────────────

def _read_json(path: Path) -> dict:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            return {}
    return {}


def _write_json(path: Path, data: dict) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


# ── Completeness check ───────────────────────────────────────────────────────

_REQUIRED = {
    "business_spec": lambda f: "business_spec" in f,
    "technical_spec": lambda f: "technical_spec" in f,
    "postman":        lambda f: "postman" in f.lower(),
}


def _check_completeness(files: list[str], missing_info: bool) -> tuple[str, list[str]]:
    missing = []
    for label, predicate in _REQUIRED.items():
        if not any(predicate(f) for f in files):
            missing.append(label)
    if missing_info:
        missing.append("description")
    status = "complete" if not missing else "incomplete"
    return status, missing


# ── Mini-project builder ──────────────────────────────────────────────────────

def _build_mini_project(proj_id: str, mini_id: str) -> dict[str, Any]:
    mini_path = PROJECTS_DIR / proj_id / mini_id
    config = _read_json(mini_path / "config.json")
    files = sorted(
        f.name for f in mini_path.iterdir()
        if f.is_file() and f.name != "config.json" and not f.name.startswith(".")
    )
    missing_info = config.get("missing_info", False)
    status, missing = _check_completeness(files, missing_info)
    return {
        "id": mini_id,
        "name": config.get("name", mini_id),
        "type": "mini_project",
        "parent": proj_id,
        "files": files,
        "status": status,
        "missing": missing,
        "missing_info": missing_info,
        "description": config.get("description"),
        "depends_on_tables": config.get("depends_on_tables", []),
        "depends_on_procedures": config.get("depends_on_procedures", []),
    }


# ── Public read API ───────────────────────────────────────────────────────────

def scan_projects() -> list[dict[str, Any]]:
    if not PROJECTS_DIR.exists():
        return []
    results = []
    for proj_dir in sorted(PROJECTS_DIR.iterdir()):
        if not proj_dir.is_dir() or proj_dir.name.startswith("."):
            continue
        config = _read_json(proj_dir / "config.json")
        mini_projects = [
            _build_mini_project(proj_dir.name, mini_name)
            for mini_name in config.get("mini_projects", {})
            if (proj_dir / mini_name).is_dir()
        ]
        results.append({
            "id": proj_dir.name,
            "name": config.get("project_name", proj_dir.name),
            "type": "project",
            "mini_projects": mini_projects,
            "config": config,
        })
    return results


def get_mini_project(proj_id: str, mini_id: str) -> dict[str, Any] | None:
    if not (PROJECTS_DIR / proj_id / mini_id).is_dir():
        return None
    return _build_mini_project(proj_id, mini_id)


def scan_tables() -> dict[str, Any]:
    config = _read_json(TABLES_DIR / "config.json")
    files = sorted(
        f.name for f in TABLES_DIR.iterdir()
        if TABLES_DIR.exists() and f.is_file() and f.name != "config.json" and not f.name.startswith(".")
    ) if TABLES_DIR.exists() else []
    return {"tables": config.get("tables", {}), "files": files}


def scan_procedures() -> dict[str, Any]:
    config = _read_json(PROCEDURES_DIR / "config.json")
    files = sorted(
        f.name for f in PROCEDURES_DIR.iterdir()
        if PROCEDURES_DIR.exists() and f.is_file() and f.name != "config.json" and not f.name.startswith(".")
    ) if PROCEDURES_DIR.exists() else []
    return {"procedures": config.get("procedures", {}), "files": files}


# ── Context builder (for AI agent) ────────────────────────────────────────────

def _read_dir_files(directory: Path, exclude: set[str] | None = None) -> dict[str, str]:
    """Read every non-config file in a directory as text."""
    if exclude is None:
        exclude = {"config.json"}
    result: dict[str, str] = {}
    if not directory.exists():
        return result
    for f in directory.iterdir():
        if f.is_file() and f.name not in exclude and not f.name.startswith("."):
            result[f.name] = read_file(str(f))
    return result


def build_file_context(context_type: str, context_id: str) -> tuple[str, str]:
    """
    Returns (file_context_string, completeness_report) for the AI agent.

    context_type : "mini_project" | "project" | "tables" | "procedures"
    context_id   : "Payment_System/checkout" | "Payment_System" | "tables" | "procedures"
    """
    parts: list[str] = []

    if context_type == "mini_project":
        proj_id, mini_id = context_id.split("/", 1)
        mini_path = PROJECTS_DIR / proj_id / mini_id
        config = _read_json(mini_path / "config.json")

        parts.append(f"=== MINI-PROJECT CONFIG: {context_id} ===")
        parts.append(json.dumps(config, ensure_ascii=False, indent=2))

        for fname, content in sorted(_read_dir_files(mini_path).items()):
            parts.append(f"\n=== FILE: {fname} ===\n{content}\n=== END: {fname} ===")

        # Related tables
        for tname in config.get("depends_on_tables", []):
            for ext in (".csv", ".xlsx"):
                tpath = TABLES_DIR / (tname + ext)
                if tpath.exists():
                    parts.append(f"\n=== TABLE STRUCTURE: {tname}{ext} ===\n{read_file(str(tpath))}\n=== END TABLE ===")
                    break

        # Related procedures
        for pname in config.get("depends_on_procedures", []):
            ppath = PROCEDURES_DIR / (pname + ".sql")
            if ppath.exists():
                parts.append(f"\n=== PROCEDURE: {pname}.sql ===\n{read_file(str(ppath))}\n=== END PROCEDURE ===")

        # Completeness report
        files = list(_read_dir_files(mini_path).keys())
        status, missing = _check_completeness(files, config.get("missing_info", False))
        report = "Status: COMPLETE" if status == "complete" else f"Status: INCOMPLETE\nMissing: {', '.join(missing)}"

    elif context_type == "project":
        proj_path = PROJECTS_DIR / context_id
        config = _read_json(proj_path / "config.json")
        parts.append(f"=== PROJECT CONFIG: {context_id} ===")
        parts.append(json.dumps(config, ensure_ascii=False, indent=2))
        for mini_name in config.get("mini_projects", {}):
            mini_path = proj_path / mini_name
            if mini_path.is_dir():
                for fname, content in sorted(_read_dir_files(mini_path).items()):
                    parts.append(f"\n=== FILE [{mini_name}/{fname}] ===\n{content}\n=== END ===")
        report = "Full project context loaded."

    elif context_type == "tables":
        config = _read_json(TABLES_DIR / "config.json")
        parts.append("=== TABLE REGISTRY ===")
        parts.append(json.dumps(config, ensure_ascii=False, indent=2))
        for fname, content in sorted(_read_dir_files(TABLES_DIR).items()):
            parts.append(f"\n=== TABLE FILE: {fname} ===\n{content}\n=== END ===")
        report = f"{len(config.get('tables', {}))} tables loaded."

    elif context_type == "procedures":
        config = _read_json(PROCEDURES_DIR / "config.json")
        parts.append("=== PROCEDURE REGISTRY ===")
        parts.append(json.dumps(config, ensure_ascii=False, indent=2))
        for fname, content in sorted(_read_dir_files(PROCEDURES_DIR).items()):
            parts.append(f"\n=== PROCEDURE FILE: {fname} ===\n{content}\n=== END ===")
        report = f"{len(config.get('procedures', {}))} procedures loaded."

    else:
        return "", "Unknown context type."

    return "\n".join(parts), report


def build_all_projects_context() -> tuple[str, str]:
    """Global mode: summarise all projects + tables + procedures for the AI."""
    projects = scan_projects()
    tables   = scan_tables()
    procs    = scan_procedures()

    parts: list[str] = []
    for proj in projects:
        parts.append(f"\n{'='*60}\nPROJECT: {proj['name']} ({proj['id']})\n{'='*60}")
        for mp in proj.get("mini_projects", []):
            ctx, _ = build_file_context("mini_project", f"{proj['id']}/{mp['id']}")
            parts.append(f"\n--- Mini-Project: {mp['name']} ---\n{ctx}")

    if tables.get("tables"):
        parts.append(f"\n{'='*60}\nTABLE STRUCTURES\n{'='*60}")
        parts.append(json.dumps(tables["tables"], ensure_ascii=False, indent=2))

    if procs.get("procedures"):
        parts.append(f"\n{'='*60}\nPROCEDURES\n{'='*60}")
        parts.append(json.dumps(procs["procedures"], ensure_ascii=False, indent=2))

    report = f"{len(projects)} פרויקטים, {len(tables.get('tables', {}))} טבלאות, {len(procs.get('procedures', {}))} פרוצדורות טעונו."
    return "\n".join(parts), report


# ── Write operations ──────────────────────────────────────────────────────────

def update_mini_project_config(project: str, mini_project: str, updates: dict) -> None:
    path = PROJECTS_DIR / project / mini_project / "config.json"
    config = _read_json(path)
    config.update(updates)
    _write_json(path, config)


def update_table_config(table_name: str, entry: dict) -> None:
    path = TABLES_DIR / "config.json"
    config = _read_json(path)
    config.setdefault("tables", {})[table_name] = entry
    _write_json(path, config)


def update_procedure_config(proc_name: str, entry: dict) -> None:
    path = PROCEDURES_DIR / "config.json"
    config = _read_json(path)
    config.setdefault("procedures", {})[proc_name] = entry
    _write_json(path, config)


def add_dependency(project: str, mini_project: str, dep_type: str, name: str) -> None:
    """Add a table or procedure dependency; update both ends of the relationship."""
    mp_path = PROJECTS_DIR / project / mini_project / "config.json"
    mp_cfg  = _read_json(mp_path)
    key = "depends_on_tables" if dep_type == "table" else "depends_on_procedures"
    deps = mp_cfg.get(key, [])
    if name not in deps:
        deps.append(name)
    mp_cfg[key] = deps
    _write_json(mp_path, mp_cfg)

    # Update global used_by
    ref = f"{project}/{mini_project}"
    if dep_type == "table":
        g_path = TABLES_DIR / "config.json"
        g_cfg  = _read_json(g_path)
        entry  = g_cfg.setdefault("tables", {}).get(name, {})
        used   = entry.get("used_by", [])
        if ref not in used:
            used.append(ref)
        entry["used_by"] = used
        g_cfg["tables"][name] = entry
        _write_json(g_path, g_cfg)
    else:
        g_path = PROCEDURES_DIR / "config.json"
        g_cfg  = _read_json(g_path)
        entry  = g_cfg.setdefault("procedures", {}).get(name, {})
        used   = entry.get("used_by", [])
        if ref not in used:
            used.append(ref)
        entry["used_by"] = used
        g_cfg["procedures"][name] = entry
        _write_json(g_path, g_cfg)


def create_project(name: str) -> dict[str, Any]:
    proj_path = PROJECTS_DIR / name
    proj_path.mkdir(parents=True, exist_ok=True)
    config = {
        "project_name": name,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "mini_projects": {},
    }
    _write_json(proj_path / "config.json", config)
    return {"id": name, "name": name, "type": "project", "mini_projects": [], "config": config}


def create_mini_project(project_id: str, name: str, description: str | None) -> dict[str, Any]:
    mini_path = PROJECTS_DIR / project_id / name
    mini_path.mkdir(parents=True, exist_ok=True)
    missing_info = description is None
    mp_config = {
        "name": name,
        "description": description,
        "missing_info": missing_info,
        "files": [],
        "depends_on_tables": [],
        "depends_on_procedures": [],
    }
    _write_json(mini_path / "config.json", mp_config)

    # Update parent project config
    proj_cfg_path = PROJECTS_DIR / project_id / "config.json"
    proj_cfg = _read_json(proj_cfg_path)
    proj_cfg.setdefault("mini_projects", {})[name] = {
        "description": description,
        "missing_info": missing_info,
        "depends_on_tables": [],
        "depends_on_procedures": [],
    }
    _write_json(proj_cfg_path, proj_cfg)

    return _build_mini_project(project_id, name)


# ── Structured context for AI agent ──────────────────────────────────────────

def get_structured_context(context_type: str, context_id: str) -> dict[str, Any]:
    """
    Return raw structured data for each context type.
    Used by ai_agent.py to build context-aware system prompts.
    """
    if context_type == "mini_project" and "/" in context_id:
        proj_id, mini_id = context_id.split("/", 1)
        mini_path = PROJECTS_DIR / proj_id / mini_id
        config = _read_json(mini_path / "config.json")

        files = _read_dir_files(mini_path)

        # Full CSV content for related tables
        tbl_global = _read_json(TABLES_DIR / "config.json").get("tables", {})
        related_tables: dict[str, Any] = {}
        for tname in config.get("depends_on_tables", []):
            for ext in (".csv", ".xlsx"):
                tpath = TABLES_DIR / (tname + ext)
                if tpath.exists():
                    related_tables[tname] = {
                        "config": tbl_global.get(tname, {}),
                        "content": read_file(str(tpath)),
                    }
                    break
            if tname not in related_tables:
                related_tables[tname] = {"config": tbl_global.get(tname, {}), "content": ""}

        # Full SQL content for related procedures
        proc_global = _read_json(PROCEDURES_DIR / "config.json").get("procedures", {})
        related_procedures: dict[str, Any] = {}
        for pname in config.get("depends_on_procedures", []):
            ppath = PROCEDURES_DIR / (pname + ".sql")
            related_procedures[pname] = {
                "config": proc_global.get(pname, {}),
                "content": read_file(str(ppath)) if ppath.exists() else "",
            }

        file_list = list(files.keys())
        missing_info = config.get("missing_info", False)
        status, missing = _check_completeness(file_list, missing_info)

        return {
            "context_type": "mini_project",
            "mini_project_name": mini_id,
            "parent_project": proj_id,
            "config": config,
            "files": files,
            "related_tables": related_tables,
            "related_procedures": related_procedures,
            "status": status,
            "missing": missing,
        }

    if context_type == "project":
        proj_path = PROJECTS_DIR / context_id
        config = _read_json(proj_path / "config.json")
        return {
            "context_type": "project",
            "project_name": config.get("project_name", context_id),
            "config": config,
            "mini_projects_summary": config.get("mini_projects", {}),
        }

    if context_type == "tables":
        config = _read_json(TABLES_DIR / "config.json")
        return {
            "context_type": "tables",
            "tables_config": config.get("tables", {}),
            "files": _read_dir_files(TABLES_DIR),
        }

    if context_type == "procedures":
        config = _read_json(PROCEDURES_DIR / "config.json")
        return {
            "context_type": "procedures",
            "procedures_config": config.get("procedures", {}),
            "files": _read_dir_files(PROCEDURES_DIR),
        }

    # global
    projects = scan_projects()
    return {
        "context_type": "global",
        "projects": projects,
        "tables_summary": scan_tables(),
        "procedures_summary": scan_procedures(),
    }
