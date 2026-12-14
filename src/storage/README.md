# Almacenamiento seguro en OCI · S1-04

Guarda y recupera documentos y resultados de MediFlow en OCI Object Storage, con controles de seguridad desde el diseño. Spec: [`docs/specs/oci-almacenamiento.md`](../../docs/specs/oci-almacenamiento.md).

## Qué controles aplica

| Control | Cómo | Objetivo (tríada CIA) | Riesgo que cubre |
|---|---|---|---|
| Bucket privado obligatorio | Antes de subir, verifica que el bucket no sea público; si lo es, bloquea | Confidencialidad | Exposición de documentos |
| Huella SHA-256 | Se calcula al subir y se compara al descargar | Integridad | Archivo alterado |
| Carpetas y nombres permitidos | Solo `entrada/`, `resultados/` y `revision-humana/`; rechaza rutas como `../` | Integridad | Escritura fuera de lugar |
| Tamaño máximo | 10 MB por objeto | Disponibilidad | Consumo sin límite (OWASP LLM10) |
| Enlace que vence | Solo lectura, de un solo objeto, entre 1 y 60 minutos | Confidencialidad | Enlaces que quedan abiertos |
| Registro sin contenido | Guarda fecha, operación, objeto, resultado y huella; nunca el documento ni el enlace | Trazabilidad | Datos sensibles en los registros (OWASP LLM02) |

## Probarlo sin cuenta de OCI

Las pruebas usan un cliente falso, así que cualquiera puede correrlas:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
python -m pytest -q
```

## Probarlo contra OCI real

Usá **Python 3.12**: con versiones más nuevas el SDK de OCI puede necesitar compilarse y fallar. El acceso a la cuenta se pide siguiendo [`docs/seguridad/acceso-oci.md`](../../docs/seguridad/acceso-oci.md).

1. Configurá tu clave de API en `~/.oci/config` (fuera del repositorio).
2. En `.env` (que no se sube), definí:
   ```
   OCI_PERFIL=DEFAULT
   OCI_BUCKET=mediflow-docs
   ```
3. Cargá las variables y corré la prueba de punta a punta:
   ```bash
   set -a && source .env && set +a
   python -m src.storage.prueba_oci
   ```

Si todo está bien, informa *OK* y crea un enlace que vence en 5 minutos.

## Pendiente de la daily

- Cuenta, región y compartimento de OCI (spec, preguntas 1 y 2).
- Contrato del JSON de Andy: mientras tanto se usa `datos_ficticios/resultado_ejemplo.json`.
- Confirmar las carpetas del bucket (spec, pregunta 4).
