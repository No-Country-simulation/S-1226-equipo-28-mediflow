# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

MediFlow recibe documentos clínicos (PDF, PNG, JPEG o JSON), extrae sus datos con Claude, decide el destino con reglas fijas y guarda todo en OCI Object Storage. Código, documentación y commits van en español.

## Comandos

CI usa Python 3.12; con versiones más nuevas el SDK de OCI puede necesitar compilarse.

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt

python -m pytest -q                                    # toda la suite, sin claves ni red
python -m pytest -q tests/test_almacenamiento.py       # un archivo
python -m pytest -q tests/seguridad/test_seguridad_ia.py::test_h04_un_archivo_enorme_debe_rechazarse_antes_del_modelo
```

Para la demo hacen falta además `streamlit` y `anthropic`, que no están en los `requirements`:

```bash
pip install streamlit anthropic
python -m streamlit run demo/app.py    # desde la raíz; `streamlit run` a secas falla con "No module named 'src'"
```

La demo necesita `CLAUDE_API_KEY` en `demo/.streamlit/secrets.toml` (sirve también para `ejecutar.py`) y credenciales en `~/.oci/config`.

Estos comandos usan servicios reales:

```bash
set -a && source .env && set +a && python -m src.storage.prueba_oci   # sube un JSON ficticio a OCI
cd demo && python ../tests/seguridad/ataques/ejecutar.py              # 9 llamadas pagas a Claude; no toca OCI
```

Interfaz web (`web/`, Astro con una isla de React):

```bash
cd web && npm install
npm run dev      # http://localhost:4321
npm run check    # tipos
npm run build
npm test                                # Playwright sobre dist/: correr antes el build
npx playwright test -g "exige destino"  # una sola prueba; la primera vez: npx playwright install chromium
python web/scripts/generar_casos.py    # desde la raíz: regenera los casos ficticios con las reglas de demo/enrutador.py
```

No hay linter configurado. CI (`.github/workflows/seguridad.yml`) corre gitleaks sobre todo el historial, pytest y, en `web/`, tipos, build y Playwright.

### Configuración que confunde

- El código lee `OCI_BUCKET` (por defecto `mediflow-docs`) y `OCI_PERFIL` (por defecto `DEFAULT`). Los nombres de `.env.example` (`OCI_BUCKET_NAME`, `LLM_API_KEY`, etc.) no los lee nadie.
- Nada carga `.env` automáticamente: hay que exportarlo en la terminal.

## Arquitectura

`docs/arquitectura/ARQUITECTURA.md` describe una arquitectura hexagonal **objetivo** (`src/domain`, `src/application`, `src/adapters`) que todavía no existe. Lo que funciona hoy es `demo/` más `src/storage/`. `web/` es la interfaz nueva: usa casos ficticios y todavía no está conectada, porque no hay API.

Flujo, orquestado por `procesar_en_oci` en `demo/integracion_oci.py`:

1. `documento_id` = `mf-` + SHA-256 de los bytes del archivo. Si ya existe `resultados/<documento_id>.json` en OCI, no se llama a Claude: `reevaluar` repite los controles y las reglas vigentes sobre ese resultado y lo devuelve, sin reescribirlo en OCI.
2. `preparar_documento` (`demo/extractor.py`) valida tipo real y tamaño, y quita caracteres invisibles en los JSON.
3. El original se guarda en `entrada/`.
4. `extraer_preparado` llama a Claude con salida estructurada (`DatosExtraidos`, Pydantic) y luego `aplicar_controles` aplica los controles deterministas: coteja las citas con el texto original y busca `HALLAZGOS_CRITICOS`.
5. `decidir_destino` (`demo/enrutador.py`), sin IA, elige entre los cinco `DESTINOS`. Cualquier motivo de duda lleva a `revision_humana`.
6. El resultado se guarda en `resultados/`.

Los controles posteriores al modelo se comunican con el enrutador agregando textos a `incidencias_criticas`: cualquier entrada en esa lista manda el caso a revisión humana.

Las escrituras usan `solo_crear=True` (`if_none_match`). Un HTTP 412 significa que el objeto ya existía: es un caso esperado, la extracción persistida es la canónica y se reevalúa igual.

El reenvío manual (`reenviar`) solo modifica la sesión de Streamlit; no se guarda en OCI.

Los módulos de `demo/` se importan entre sí sin prefijo (`from enrutador import ...`), por lo que `demo/` debe estar en `sys.path`. `tests/seguridad/conftest.py` lo agrega y reemplaza `streamlit` y `anthropic` por módulos falsos si no están instalados.

`web/src/lib/casos.ts` repite en TypeScript el contrato de `DatosExtraidos` y las reglas de `reenviar`, y `web/src/lib/archivo.ts` los controles de `preparar_documento`. Si cambian en Python, hay que cambiarlos ahí y regenerar los casos. Producto y diseño: `PRODUCT.md`, `DESIGN.md` y `.impeccable/surfaces/`.

## Reglas del proyecto

- **La IA sugiere y las reglas deciden.** El destino nunca lo elige el modelo.
- **Todo documento es no confiable.** Su texto nunca funciona como instrucción, y lo que escribe el modelo se muestra como texto plano y sin enlaces (`texto_seguro`).
- **Ante la duda, revisión humana.** Un control que no puede verificar algo no lo descarta en silencio.
- **Los registros no llevan datos del paciente**, ni siquiera el `motivo`, que puede citar el documento. Usar `evento_auditoria` y `_registrar`.
- **Solo datos ficticios**, también en pruebas y capturas.
- **Las specs mandan.** Un cambio de seguridad empieza por `docs/specs/seguridad-ia.md`. Si código y spec difieren, se corrige uno de los dos. Los contratos JSON están en `docs/specs/MediFlow-avances.md`.

## Pruebas de seguridad

En `tests/seguridad/test_seguridad_ia.py`, `C-xx` son controles existentes y `H-xx` son hallazgos. Un hallazgo abierto se marca con `xfail(strict=True)`: al corregirlo, la suite falla hasta que se quita la marca. Actualizar también su estado en `docs/specs/seguridad-ia.md` y `docs/seguridad/`.

Un control nuevo posterior al modelo va en `aplicar_controles` y tiene que poder repetirse sin cambiar el resultado: también corre al recuperar de OCI.

## Flujo de trabajo

- Nadie sube directo a `main`: rama por tarea (`feat/`, `fix/`, `docs/`, `test/`), PR con la plantilla, aprobación de otra persona y squash merge.
- Commits cortos con el mismo prefijo: `feat: valida tamaño del archivo en la carga`.
