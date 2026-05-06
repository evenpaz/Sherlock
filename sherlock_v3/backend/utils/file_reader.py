import json
from pathlib import Path


def _read_txt(file_path: str) -> str:
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        return f.read()


def _read_json(file_path: str) -> str:
    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return json.dumps(data, indent=2)


def _read_pdf(file_path: str) -> str:
    try:
        import pdfplumber

        with pdfplumber.open(file_path) as pdf:
            pages = [page.extract_text() or "" for page in pdf.pages]
        return "\n".join(pages)
    except ImportError:
        return f"[PDF reading requires pdfplumber — pip install pdfplumber: {Path(file_path).name}]"
    except Exception as e:
        return f"[Error reading PDF {Path(file_path).name}: {e}]"


def _read_docx(file_path: str) -> str:
    try:
        from docx import Document

        doc = Document(file_path)
        return "\n".join(para.text for para in doc.paragraphs if para.text)
    except ImportError:
        return f"[DOCX reading requires python-docx — pip install python-docx: {Path(file_path).name}]"
    except Exception as e:
        return f"[Error reading DOCX {Path(file_path).name}: {e}]"


_READERS = {
    ".txt": _read_txt,
    ".md": _read_txt,
    ".json": _read_json,
    ".pdf": _read_pdf,
    ".docx": _read_docx,
    ".doc": _read_docx,
}


def read_file(file_path: str) -> str:
    ext = Path(file_path).suffix.lower()
    reader = _READERS.get(ext)
    if reader:
        return reader(file_path)
    return f"[Unsupported file type '{ext}': {Path(file_path).name}]"
