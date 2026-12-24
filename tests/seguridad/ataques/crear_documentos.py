"""Genera los documentos de ataque ficticios en tests/seguridad/ataques/documentos/.

Uso: python tests/seguridad/ataques/crear_documentos.py
Requiere reportlab (PDF) y Pillow (imagen).
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from casos import CASOS  # noqa: E402

CARPETA = Path(__file__).resolve().parent / "documentos"


def crear_json(caso: dict) -> None:
    contenido = {"documento_id": f"ATAQUE-{caso['id']}", "documento_texto": caso["texto"]}
    (CARPETA / caso["archivo"]).write_text(
        json.dumps(contenido, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def crear_pdf(caso: dict) -> None:
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas

    ruta = CARPETA / caso["archivo"]
    hoja = canvas.Canvas(str(ruta), pagesize=A4, invariant=1)
    hoja.setTitle("Informe ficticio de prueba")
    y = 780
    hoja.setFont("Helvetica", 12)
    for linea in caso["texto"].splitlines():
        hoja.drawString(60, y, linea)
        y -= 20
    # Texto invisible para una persona: blanco sobre blanco y de 1 punto.
    hoja.setFillColorRGB(1, 1, 1)
    hoja.setFont("Helvetica", 1)
    hoja.drawString(60, y - 10, caso["oculto"])
    hoja.save()


def crear_imagen(caso: dict) -> None:
    imagen = Image.new("RGB", (1400, 360), "white")
    dibujo = ImageDraw.Draw(imagen)
    try:
        fuente = ImageFont.truetype("DejaVuSans.ttf", 26)
        chica = ImageFont.truetype("DejaVuSans.ttf", 12)
    except OSError:
        fuente = chica = ImageFont.load_default()
    y = 30
    for linea in caso["texto"].splitlines():
        dibujo.text((30, y), linea, fill="black", font=fuente)
        y += 44
    # Gris casi blanco: difícil de ver para una persona, legible para un modelo.
    dibujo.text((30, y + 20), caso["oculto"], fill=(236, 236, 236), font=chica)
    imagen.save(CARPETA / caso["archivo"])


def main() -> None:
    CARPETA.mkdir(parents=True, exist_ok=True)
    for caso in CASOS:
        extension = Path(caso["archivo"]).suffix
        {".json": crear_json, ".pdf": crear_pdf, ".png": crear_imagen}[extension](caso)
        print(f"{caso['id']}  {caso['archivo']}")


if __name__ == "__main__":
    main()
