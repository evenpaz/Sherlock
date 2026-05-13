from pathlib import Path


def _read_text(file_path: str) -> str:
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        return f.read()


def _read_json(file_path: str) -> str:
    import json
    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return json.dumps(data, indent=2)


def _read_pdf(file_path: str) -> str:
    try:
        import pdfplumber
        with pdfplumber.open(file_path) as pdf:
            return "\n".join(page.extract_text() or "" for page in pdf.pages)
    except ImportError:
        return f"[pdfplumber not installed — cannot read: {Path(file_path).name}]"
    except Exception as e:
        return f"[PDF read error {Path(file_path).name}: {e}]"


def _read_docx(file_path: str) -> str:
    try:
        from docx import Document
        doc = Document(file_path)
        return "\n".join(p.text for p in doc.paragraphs if p.text)
    except ImportError:
        return f"[python-docx not installed — cannot read: {Path(file_path).name}]"
    except Exception as e:
        return f"[DOCX read error {Path(file_path).name}: {e}]"


_READERS = {
    ".txt":  _read_text,
    ".md":   _read_text,
    ".csv":  _read_text,   # plain text — column schema files
    ".sql":  _read_text,   # plain text — SQL procedure files
    ".json": _read_json,
    ".pdf":  _read_pdf,
    ".docx": _read_docx,
    ".doc":  _read_docx,
}


def read_file(file_path: str) -> str:
    ext = Path(file_path).suffix.lower()
    reader = _READERS.get(ext)
    if reader:
        return reader(file_path)
    return f"[Unsupported file type '{ext}': {Path(file_path).name}]"
