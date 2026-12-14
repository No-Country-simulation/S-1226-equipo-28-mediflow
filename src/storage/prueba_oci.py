"""Prueba de punta a punta contra OCI real: subir, descargar, verificar y crear enlace.

Uso (desde la raíz del repo, con ~/.oci/config y .env listos):
    python -m src.storage.prueba_oci
"""

import json
import logging
from pathlib import Path

from .almacenamiento import AlmacenamientoSeguro, ErrorDeSeguridad

RUTA_EJEMPLO = Path(__file__).resolve().parents[2] / "datos_ficticios" / "resultado_ejemplo.json"


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    datos = json.dumps(json.loads(RUTA_EJEMPLO.read_text(encoding="utf-8")),
                       ensure_ascii=False, sort_keys=True).encode("utf-8")
    try:
        almacen = AlmacenamientoSeguro.desde_entorno()
        subida = almacen.subir("resultados", "prueba-sprint1.json", datos)
        almacen.descargar_y_verificar(subida.nombre_objeto, subida.sha256)
        enlace = almacen.crear_enlace_temporal(subida.nombre_objeto, minutos=5)
    except ErrorDeSeguridad as error:
        print(f"BLOQUEADO: {error}")
        return 1
    print("OK: subida, descarga e integridad verificadas.")
    print("Enlace temporal creado (vence en 5 minutos). No lo compartas fuera del equipo:")
    print(enlace)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
