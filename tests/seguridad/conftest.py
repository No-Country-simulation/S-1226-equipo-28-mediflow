"""Preparación de las pruebas de seguridad de IA.

Estas pruebas no llaman a ningún modelo real ni usan claves: reemplazan el
cliente de Claude por uno simulado que devuelve la respuesta que un atacante
querría provocar. Así se prueba qué hace MediFlow *si* la inyección funciona.
"""

import sys
import types
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DEMO = RAIZ / "demo"
for ruta in (RAIZ, DEMO):
    if str(ruta) not in sys.path:
        sys.path.insert(0, str(ruta))

# La demo importa streamlit y anthropic al cargar el módulo. En la integración
# continua no hacen falta: se reemplazan por módulos mínimos si no están.
if "streamlit" not in sys.modules:
    try:
        import streamlit  # noqa: F401
    except ImportError:
        falso = types.ModuleType("streamlit")
        falso.secrets = {"CLAUDE_API_KEY": "clave-falsa-de-prueba"}
        sys.modules["streamlit"] = falso

if "anthropic" not in sys.modules:
    try:
        import anthropic  # noqa: F401
    except ImportError:
        falso = types.ModuleType("anthropic")

        class Anthropic:  # se reemplaza en cada prueba
            def __init__(self, *args, **kwargs):
                raise RuntimeError("Las pruebas no deben llamar al modelo real.")

        falso.Anthropic = Anthropic
        sys.modules["anthropic"] = falso
