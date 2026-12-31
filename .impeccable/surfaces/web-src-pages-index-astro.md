---
version: 1
slug: "web-src-pages-index-astro"
primary_target: "web/src/pages/index.astro"
related_targets: []
---

## Scope

Mode: Operate. Interfaz de MediFlow: carga y resultado, colas de trabajo, revisión y reenvío. Sin historial de decisiones. Datos ficticios; no hay API.

Usuarios: personal de guardia que carga documentos y revisa casos con el mismo peso. Tarea: saber a dónde fue un caso, por qué y quién lo decidió; corregir el destino si hace falta.

## Direction contract

THESIS: Cada caso lleva una etiqueta de color plano, como una caja de remedio: a dónde va y quién lo decidió. Rechaza el panel de tarjetas blancas con un acento turquesa.

OWN-WORLD: Verde lima #CDD65B solo en la barra lateral y el resaltado de citas; tinta #17191A; fondo #F4F6F2; un color por destino (rojo #D9341C, violeta #4A3FA6, verde #00786C, ocre #A35F00, azul #1F659C) sin otro uso. Schibsted Grotesk compacta. Planos sin sombra, radio de 4 px solo en controles. La duda lleva trama diagonal.

STORY: La persona ve primero la urgencia, lee el destino, comprueba la cita en el documento y, si no está de acuerdo, reenvía con motivo y nombre.

FIRST VIEWPORT: A 1440 px: barra lima de 232 px con nombre, «Subir documento» y cinco colas con cantidad; lista de 420 px con el caso urgente más grande y en rojo; a la derecha, la etiqueta a sangre de 268 px con el destino a 68 px y una franja de tinta con la prioridad y quién decidió; debajo, documento con cita resaltada y datos. Acción primaria: «Subir documento». «Reenviar» queda aislado al pie. Interacción propia: al decidir o reenviar, la etiqueta se reimprime de lado a lado con el color del nuevo destino y la franja cambia de autor.

FORM: Gráfica farmacéutica de mediados del siglo XX, posición 7 de la lista. seed:f91b49cc863e1538

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
