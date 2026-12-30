# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro con islas de React (elección del usuario, 29/12/2026). Hoy no hay API: la interfaz usa datos ficticios hasta que exista una. La lógica real vive en Python (`demo/`, `src/storage/`).

## Users

Personal de guardia que hace las dos tareas con el mismo peso (confirmado):

- **Cargar:** sube un documento entre pacientes y necesita saber enseguida a dónde fue el caso y si hay alerta.
- **Revisar:** trabaja las colas, compara el documento con lo que extrajo la IA y decide el destino cuando el sistema duda.

La interfaz para médicos queda fuera del MVP.

## Product Purpose

MediFlow recibe documentos clínicos, extrae sus datos, los clasifica por prioridad y los envía al área que corresponde. Reemplaza la lectura y el reparto a mano. Funciona bien si ninguna urgencia se pierde y si cada caso dudoso llega a una persona.

## Positioning

La IA lee y cita; las reglas fijas deciden el destino; ante la duda decide una persona. Cada prioridad se apoya en una cita literal del documento.

## Operating Context

- Entradas: PDF, PNG, JPEG o JSON, de hasta 10 MB. Una carga por vez.
- Destinos: Cola de Urgencias Médicas, Auditoría de Autorizaciones, Farmacia Hospitalaria, Historia Clínica Electrónica y Revisión Humana.
- Subir el mismo archivo otra vez recupera el resultado guardado sin llamar a la IA.
- Un reenvío exige destino distinto, motivo y nombre de quien lo hace.

## Capabilities and Constraints

- Contrato de datos: `DatosExtraidos` en `demo/extractor.py` y la decisión en `demo/enrutador.py`.
- La prioridad puede ser documentada o sugerida; la urgencia, clínica, de gestión o indeterminada. Son distinciones que la interfaz debe conservar.
- No hay puntaje de confianza en el contrato actual: no mostrar uno.
- Las citas no se verifican en imágenes (no hay OCR).
- El texto que escribe la IA se muestra como texto plano, sin enlaces.
- No hay inicio de sesión: el nombre de quien reenvía es una declaración.
- El reenvío manual hoy no se guarda en OCI.
- Alcance de la primera interfaz: carga y resultado, colas de trabajo, revisión y reenvío. Una pantalla de historial de decisiones queda fuera por ahora.

## Brand Commitments

Nombre: MediFlow. No hay logo ni identidad visual definida. La interfaz va en español.

## Evidence on Hand

- `demo/Ejemplos/`: orden ficticia de Camila en JSON, PNG y PDF.
- `tests/seguridad/ataques/`: informe ficticio de tromboembolismo pulmonar y variantes de ataque.
- No hay métricas de uso, clientes ni testimonios. No inventarlos.

## Product Principles

1. Una urgencia no se pierde ni queda escondida.
2. Se distingue siempre qué dijo el documento, qué sugirió la IA y qué decidieron las reglas o una persona.
3. La duda se muestra con su motivo, nunca se disimula.
4. Solo datos ficticios.
