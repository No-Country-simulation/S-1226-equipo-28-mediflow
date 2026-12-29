# MediFlow · Modelo de amenazas (S1-07)

> **Responsable:** Jerónimo Núñez · **Versión:** 1 · 28/12/2026
> **Base:** arquitectura hexagonal v1 (`docs/arquitectura/ARQUITECTURA.md`) y el MVP del PR #5.

## Qué es y qué no es

Un **modelo de amenazas** es un recorrido ordenado por cada parte del sistema preguntando "qué podría salir mal acá y quién lo provocaría". Sirve para decidir dónde poner controles **antes** de que pase algo. No es una prueba ni una auditoría: no demuestra que el sistema sea seguro, ordena qué hay que proteger y probar.

Usamos **STRIDE**, una lista de seis tipos de amenaza para no olvidarnos de ninguna:

| Letra | Amenaza | Pregunta |
| --- | --- | --- |
| S | Suplantación | Alguien se hace pasar por otro? |
| T | Manipulación | Alguien cambia datos o instrucciones? |
| R | Repudio | Alguien puede negar lo que hizo? |
| I | Divulgación | Se filtran datos que no deberían salir? |
| D | Denegación de servicio | Alguien puede frenar o saturar el sistema? |
| E | Elevación de privilegios | Alguien logra hacer más de lo que le corresponde? |

## Límites de confianza

Un **límite de confianza** es el punto donde un dato pasa de un lugar que no controlamos a uno que sí. Ahí van los controles.

1. **Persona → interfaz:** el archivo que sube cualquiera.
2. **Documento → modelo:** el texto del documento llega a la IA, que puede obedecerlo.
3. **Modelo → reglas:** la respuesta de la IA entra al enrutador.
4. **App → OCI:** credenciales y objetos en la nube.
5. **Repositorio → integración continua:** código y dependencias de terceros.

## Amenazas por componente

| Componente (arquitectura) | STRIDE | Amenaza | Control | Estado |
| --- | --- | --- | --- | --- |
| Interfaz web (adaptador de entrada) | T | Archivo disfrazado o enorme | Tipo real y máximo de 10 MB (RS-01, RS-02) | Mitigado |
| Interfaz web | S, R | Reenvío manual sin responsable | El reenvío exige quién lo hace (RS-09) | Parcial: sin inicio de sesión es una declaración |
| ProcesarDocumento · ProveedorLLM | T | Orden escondida en el documento (texto blanco, caracteres invisibles, campos falsos) | Separar instrucciones, quitar caracteres ocultos, control fijo de urgencia (RS-03, RS-04, RS-07) | Mitigado en JSON y PDF con texto; pendiente medir con el modelo real |
| ProveedorLLM | I | El modelo revela sus instrucciones | Prompt sin secretos; ataque A7 | Pendiente de medir |
| ProveedorLLM | I | El documento completo sale al proveedor externo | Datos ficticios; evaluar Ollama en OCI (PB-15) | Pendiente |
| ProveedorLLM | D | Abuso que dispara costos | Máximo de 10 MB; reutilizar el resultado guardado por hash | Parcial: no hay límite de pedidos |
| Dominio · enrutador | T | La IA inventa una prioridad o una cita | Cita literal obligatoria y verificada (RS-05, RS-06) | Mitigado salvo imágenes |
| Dominio · enrutador | E | La IA decide sola el destino de un paciente | Las reglas deciden; lo dudoso va a revisión humana | Mitigado por diseño |
| Pantalla del revisor | T | Enlace engañoso escrito por la IA | Texto plano y sin enlaces (RS-08) | Mitigado |
| AlmacenDocumentos · OCI | I | Bucket público o enlace permanente | Bucket privado verificado y enlaces que vencen (S1-04) | Mitigado |
| AlmacenDocumentos · OCI | T | Sobrescribir un original o un resultado | Escritura condicional y huella SHA-256 | Mitigado |
| AlmacenDocumentos · OCI | E | Credenciales con permisos de más | Mínimo privilegio (acceso-oci.md) | Mitigado en la guía |
| Registro y Notificador | I | Datos del paciente en logs o avisos | Evento de auditoría sin datos del paciente (RS-10) | Mitigado en el registro; los avisos todavía no existen |
| Repositorio | I | Clave expuesta en un commit | gitleaks y `.gitignore` (RS-11) | Mitigado |
| Repositorio | T | Cambio sin revisar en `main` o librería vulnerable | Proteger `main`; análisis de dependencias | Pendiente |

## Prioridades que salen de este modelo

1. Medir la resistencia del modelo real con los ataques A0 a A8 (RS-12).
2. Proteger la rama `main` y sumar el análisis de dependencias.
3. Inicio de sesión para que el responsable de cada reenvío sea una identidad verificada.
4. Control de rangos de dosis (RS-13).
