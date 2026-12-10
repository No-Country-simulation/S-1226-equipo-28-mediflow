# Spec · Almacenamiento en OCI Object Storage

| | |
|---|---|
| **Responsable** | Jerónimo Núñez |
| **Sprint** | 1 |
| **Estado** | Borrador: pendiente de clarificación |
| **Rama** | `feat/oci-guardado-json` |

## 1. Contexto

MediFlow guarda cada documento procesado y su resultado en OCI Object Storage, que es un requisito del proyecto. Antes de construir el resto, el equipo quiere comprobar que se puede guardar, leer y controlar el acceso desde código, para no encontrarnos el problema al final.

## 2. Objetivo

Un script que sube un JSON ficticio a un bucket privado, lo vuelve a descargar y confirma que el contenido es idéntico al original.

## 3. Alcance

**Entra:**
- Crear el bucket privado y el acceso de mínimo privilegio.
- Subir, descargar y verificar el JSON.
- Generar un enlace de descarga que vence.
- Dejar un registro de cada operación, sin datos de pacientes.

**No entra:**
- La integración con la API o la interfaz (Sprint 2).
- El procesamiento de PDF.
- La extracción y la clasificación (tarea de Andy).

## 4. Historia de usuario

> **Como** equipo de desarrollo, **quiero** guardar y recuperar resultados en OCI desde código **para** confirmar que el almacenamiento obligatorio funciona antes de integrar el resto del sistema.

## 5. Criterios de aceptación

1. El script sube un JSON ficticio al bucket con un solo comando.
2. Descarga el mismo objeto y compara su huella SHA-256 con la del original: si coinciden, informa *OK*; si no, informa el error.
3. El bucket es privado: un acceso sin credenciales, desde el navegador, recibe un rechazo.
4. El enlace de descarga generado deja de funcionar al vencer.
5. Ninguna clave ni archivo de configuración de OCI queda en el repositorio.
6. El registro de operaciones guarda fecha, operación, nombre del objeto y resultado, y nunca el contenido del documento.
7. Lo puede repetir otro integrante siguiendo el README de la carpeta.

## 6. Seguridad

| Riesgo | Control |
|---|---|
| Que el bucket quede público | Se crea con acceso público desactivado y se comprueba en el criterio 3. |
| Que se filtren credenciales | La configuración de OCI vive en `~/.oci/` y el nombre del bucket en `.env`. Ninguno de los dos se sube. |
| Permisos de más | Una política que solo permite gestionar objetos en el bucket de MediFlow. |
| Enlaces que quedan abiertos | Los enlaces de descarga tienen vencimiento corto. |
| Datos en los logs | El registro guarda metadatos, nunca contenido. |
| Archivo alterado | La verificación SHA-256 compara subida y descarga. |

Se mapea a OWASP Top 10 para LLM, LLM02 (divulgación de información sensible), y a buenas prácticas de mínimo privilegio de NIST.

## 7. Preguntas para clarificar

Se responden en la daily antes de implementar:

1. **Cuenta:** ¿usamos la cuenta de Andy (USD 500 en créditos) o una cuenta propia mientras tanto? Si es la de Andy, ¿cómo nos da acceso sin compartir su usuario?
2. **Región y compartimento:** ¿en qué región y compartimento va a vivir el proyecto?
3. **Estructura del JSON:** ¿usamos ya el contrato de Andy o un JSON ficticio provisorio?
4. **Organización del bucket:** ¿separamos por carpetas (`entrada/`, `resultados/`, `revision-humana/`)?

## 8. Plan técnico (propuesto)

- **Lenguaje:** Python, con el SDK oficial de OCI (`oci`).
- **Autenticación:** clave de API configurada en `~/.oci/config`, fuera del repositorio.
- **Bucket:** `mediflow-docs`, privado.
- **Política de acceso (ejemplo):** permitir a un grupo del proyecto gestionar objetos solo cuando el bucket es `mediflow-docs`.
- **Enlace que vence:** una solicitud preautenticada de OCI con vencimiento.
- **Ubicación del código:** `src/storage/`, con su propio README.

## 9. Tareas

- [ ] Responder las preguntas de la sección 7.
- [ ] Crear el bucket privado y la política.
- [ ] Configurar la autenticación local.
- [ ] Escribir el script de subida, descarga y verificación.
- [ ] Generar y probar el enlace que vence.
- [ ] Agregar el registro de operaciones.
- [ ] Escribir las pruebas de los criterios 2, 3 y 4.
- [ ] Escribir el README de `src/storage/` y abrir el pull request.

## 10. Validación

Se cumple cuando pasan los 7 criterios de aceptación y otro integrante lo reproduce desde el README.
