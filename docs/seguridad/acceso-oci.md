# Acceso a OCI con mínimo privilegio · S1-04

Guía para que quien administra la cuenta de OCI dé acceso al equipo **sin compartir usuarios ni contraseñas**. Cada integrante tiene su propio usuario y su propia clave, y solo puede tocar el bucket de MediFlow.

| | |
|---|---|
| **Quién la ejecuta** | La persona que administra la cuenta de OCI |
| **Tiempo estimado** | 15 minutos |
| **Relacionado** | S1-04 · `docs/specs/oci-almacenamiento.md` · `src/storage/README.md` |

## Por qué así

| Riesgo | Control |
|---|---|
| Compartir el usuario administrador | Cada integrante tiene un usuario propio, sin permisos de administración |
| Una clave filtrada da acceso a toda la cuenta | La política solo permite operar sobre el bucket `mediflow-docs` |
| No saber quién hizo qué | Cada acción queda en la auditoría de OCI con el usuario de quien la hizo |
| Claves privadas compartidas | Cada integrante genera su propia clave de API; la privada nunca sale de su computadora |
| Borrado accidental o malicioso | La política no permite borrar objetos; eso queda para el administrador |

## Paso 1 · Compartimento y bucket (administrador)

1. **Identidad y seguridad → Compartimentos → Crear compartimento**
   - Nombre: `mediflow`
2. **Almacenamiento → Buckets → Crear bucket**, dentro del compartimento `mediflow`
   - Nombre: `mediflow-docs`
   - Nivel: Estándar
   - Visibilidad: **Privado** (es la opción por defecto; no cambiarla)
   - Activar el control de versiones de objetos

## Paso 2 · Grupo y usuarios (administrador)

1. **Identidad → Grupos → Crear grupo**: `mediflow-dev`
2. **Identidad → Usuarios → Crear usuario**, uno por integrante, con su correo.
3. Agregar cada usuario al grupo `mediflow-dev`.
4. No darles ningún otro grupo ni permiso de administración.

## Paso 3 · Política de acceso (administrador)

**Identidad → Políticas → Crear política**, en el compartimento raíz:

- Nombre: `mediflow-dev-objetos`
- Declaraciones:

```
Allow group mediflow-dev to read objectstorage-namespaces in tenancy
Allow group mediflow-dev to read buckets in compartment mediflow where target.bucket.name = 'mediflow-docs'
Allow group mediflow-dev to manage objects in compartment mediflow where all {target.bucket.name = 'mediflow-docs', request.permission != 'OBJECT_DELETE'}
Allow group mediflow-dev to manage buckets in compartment mediflow where all {target.bucket.name = 'mediflow-docs', request.permission = 'PAR_MANAGE'}
```

Qué permite cada línea:

| Línea | Permite | Lo usa el código en |
|---|---|---|
| 1 | Leer el espacio de nombres de la cuenta | `desde_entorno()` |
| 2 | Ver la configuración del bucket (para comprobar que es privado) | `verificar_bucket_privado()` |
| 3 | Subir, leer y sobrescribir objetos, sin borrarlos | `subir()` y `descargar_y_verificar()` |
| 4 | Crear enlaces temporales, y nada más sobre el bucket | `crear_enlace_temporal()` |

> Si la consola rechaza alguna condición, se ajusta en el momento y se deja anotado en este documento.

## Paso 4 · Clave de API (cada integrante, en su computadora)

1. Entrar a OCI con **tu** usuario → **Perfil → Claves de API → Agregar clave de API → Generar par de claves**.
2. Descargar la clave privada y guardarla en `~/.oci/mediflow.pem`.
3. Proteger el archivo: `chmod 600 ~/.oci/mediflow.pem`
4. Copiar el bloque de configuración que muestra OCI en `~/.oci/config` y cambiar la línea `key_file` por `~/.oci/mediflow.pem`.

**Nunca:** subir `~/.oci/` al repositorio, mandar la clave privada por Discord ni compartir tu usuario. Si una clave se filtra, se borra desde el perfil y se genera otra.

## Paso 5 · Probar (cada integrante)

Desde la raíz del repositorio, con Python 3.12:

```bash
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
printf 'OCI_PERFIL=DEFAULT\nOCI_BUCKET=mediflow-docs\n' >> .env   # .env no se sube: está en .gitignore
set -a && source .env && set +a
python -m src.storage.prueba_oci
```

Resultado esperado: `OK: subida, descarga e integridad verificadas.`

## Evidencia para cerrar S1-04

- [ ] Salida de `prueba_oci` pegada en el PR #2
- [ ] Captura del bucket rechazando un acceso sin credenciales (criterio 3)
- [ ] Captura del enlace temporal vencido (criterio 4)
- [ ] Otro integrante repite el paso 5 con su propio usuario (criterio 7)
