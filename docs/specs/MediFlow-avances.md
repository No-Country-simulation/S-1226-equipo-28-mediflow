# MediFlow | Avances del MVP

`feat: integra el triaje documental con OCI Object Storage`

MediFlow recibe un documento en Streamlit, extrae datos con Claude, aplica reglas de enrutamiento y guarda el original y la decisión en OCI Object Storage. Si se vuelve a cargar el mismo archivo, la app recupera el resultado guardado.

## Cambios

- **Carga y extracción.** La app acepta PDF, PNG, JPG/JPEG y JSON. Claude Haiku 4.5 identifica el tipo de documento, la acción solicitada, los datos relevantes y las frases que respaldan la interpretación. Pydantic valida el JSON. Para entradas JSON, también se cotejan las citas de acción y prioridad con el texto de origen.
- **Enrutamiento.** Las reglas en Python usan la acción del documento, los datos críticos y la prioridad. Distinguen la prioridad documentada de la sugerida por contexto, y la urgencia clínica de la urgencia de gestión. El estado de autorización acompaña el caso para que el área receptora lo revise. El JSON incluye el destino, el motivo, la alerta y el historial de decisiones.
- **Identificación y persistencia.** El `documento_id` es `mf-` seguido del SHA-256 de los bytes del archivo. Un JSON de entrada conserva su ID como `documento_id_origen`. El módulo de almacenamiento de S1-04 verifica que el bucket sea privado. El original se guarda en `entrada/<documento_id>.<extensión>` y el resultado en `resultados/<documento_id>.json`.
- **Recuperación.** Streamlit consulta OCI antes de llamar a Claude y verifica la huella del resultado recuperado. Ese resultado vuelve a pasar por los controles fijos y las reglas vigentes; si la decisión cambia, la anterior queda en el historial. Las escrituras condicionales protegen los objetos existentes frente a sobrescrituras.

## Contratos JSON

### Entrada a la extracción

La app recibe el nombre y los bytes del archivo. Para PDF, PNG y JPG/JPEG se carga el binario directamente. Un archivo JSON debe ser un objeto en UTF-8 con dos textos no vacíos, `documento_id` y `documento_texto`.

```json
{
  "documento_id": "DOC-002",
  "documento_texto": "Orden de procedimiento. Paciente: Camila Demo. Estudio solicitado: ecografía abdominal."
}
```

### Salida del extractor y entrada al enrutador

El extractor devuelve `documento_id`, `documento_id_origen` y `datos_extraidos`. El primero se calcula sobre los bytes del archivo. El segundo conserva el ID del JSON de entrada o queda en `null` para PDF e imágenes. El enrutador recibe solo `datos_extraidos` y devuelve el bloque `decision_enrutamiento`.

| Campos en `datos_extraidos` | Tipo o valores |
| --- | --- |
| `tipo_documento` | `receta_medica`, `orden_procedimiento`, `solicitud_estudio_complementario`, `documento_autorizacion`, `informe_medico`, `informe_imagenes`, `informe_laboratorio`, `reporte_quirurgico`, `epicrisis`, `certificado_medico` o `null`. |
| `accion_principal` | `dispensar_medicamento`, `gestionar_orden`, `verificar_autorizacion`, `documentar_atencion` o `null`. |
| `paciente_nombre`, `paciente_identificador`, `profesional_nombre`, `profesional_matricula`, `estudio_solicitado` y `motivo_sugerencia` | Texto o `null`. |
| `evidencia_accion`, `evidencia_prioridad`, `evidencia_autorizacion`, `incidencias_criticas` y `medicamentos` | Listas de textos. Se usa `[]` cuando están vacías. |
| `acciones_multiples` | Booleano. Indica que un mismo archivo contiene gestiones independientes. |
| `prioridad_documentada` y `prioridad_sugerida` | `rutinaria`, `urgente` o `null`. Una sugerencia requiere estado `ausente`, evidencia y motivo. |
| `estado_prioridad_documentada` | `documentada`, `ausente`, `ilegible` o `contradictoria`. |
| `alcance_urgencia` | `clinica`, `gestion`, `indeterminada` o `null`. |
| `requiere_autorizacion` | `si`, `no` o `desconocido`. |
| `estado_autorizacion` | `autorizada`, `pendiente`, `rechazada`, `desconocida` o `no_aplica`. |

### Decisión y resultado guardado en OCI

La decisión contiene el `destino` (`urgencias`, `autorizaciones`, `farmacia`, `historia_clinica` o `revision_humana`), la `prioridad_enrutamiento` (`rutinaria`, `urgente` o `null`), un `motivo` de texto, el booleano `alerta_urgencia` y el `responsable_revision_autorizacion` (`autorizaciones`, `farmacia` o `null`).

Streamlit guarda la extracción y la decisión en un único JSON. Cada evento de `historial_enrutamiento` conserva los campos de decisión, la `fecha` en UTC, el `origen` (`automatico` o `manual`) y el `destino_anterior`. Las rutas en `almacenamiento_oci` vinculan el original y el resultado.

Ejemplo del resultado guardado para la orden ficticia de Camila en PDF.

```json
{
  "documento_id": "mf-f97f0b61be76aadc2e9a205f01f4a29f494ab6ae2dbc80c4ca86d85c45cca77f",
  "documento_id_origen": null,
  "datos_extraidos": {
    "tipo_documento": "orden_procedimiento",
    "accion_principal": "gestionar_orden",
    "evidencia_accion": ["Orden de procedimiento", "Estudio solicitado: ecografía abdominal"],
    "acciones_multiples": false,
    "incidencias_criticas": [],
    "paciente_nombre": "Camila Demo",
    "paciente_identificador": null,
    "profesional_nombre": null,
    "profesional_matricula": null,
    "estudio_solicitado": "ecografía abdominal",
    "medicamentos": [],
    "prioridad_documentada": null,
    "estado_prioridad_documentada": "ausente",
    "prioridad_sugerida": null,
    "evidencia_prioridad": [],
    "motivo_sugerencia": null,
    "alcance_urgencia": null,
    "requiere_autorizacion": "desconocido",
    "estado_autorizacion": "desconocida",
    "evidencia_autorizacion": []
  },
  "decision_enrutamiento": {
    "destino": "revision_humana",
    "prioridad_enrutamiento": null,
    "motivo": "La orden no indica una prioridad ni aporta evidencia para sugerirla.",
    "alerta_urgencia": false,
    "responsable_revision_autorizacion": null
  },
  "historial_enrutamiento": [
    {
      "fecha": "2026-12-22T20:17:44.249116+00:00",
      "origen": "automatico",
      "destino_anterior": null,
      "destino": "revision_humana",
      "prioridad_enrutamiento": null,
      "motivo": "La orden no indica una prioridad ni aporta evidencia para sugerirla.",
      "alerta_urgencia": false,
      "responsable_revision_autorizacion": null
    }
  ],
  "almacenamiento_oci": {
    "original": "entrada/mf-f97f0b61be76aadc2e9a205f01f4a29f494ab6ae2dbc80c4ca86d85c45cca77f.pdf",
    "resultado": "resultados/mf-f97f0b61be76aadc2e9a205f01f4a29f494ab6ae2dbc80c4ca86d85c45cca77f.json"
  }
}
```


## Consulta y guardado en OCI

```mermaid
flowchart TD
    archivo["Subir PDF, imagen o JSON"] --> id["Calcular el ID con SHA-256"]
    id --> oci{"¿Hay un resultado en OCI?"}
    oci -->|"Sí"| recuperar["Verificar el JSON guardado, aplicar las reglas vigentes y mostrarlo"]
    oci -->|"No existe"| original["Validar y guardar el original en OCI"]
    original --> triaje["Extraer con Claude y aplicar las reglas"]
    triaje --> salida["Guardar y mostrar el JSON final"]
```

## Flujo de enrutamiento

```mermaid
flowchart TD
    extraer["Clasificar y extraer acción, prioridad y evidencia"] --> validar{"¿Hay datos suficientes para decidir?"}
    validar -->|"Faltan datos, hay conflictos o acciones múltiples"| revision["Cola de Revisión Humana"]
    validar -->|"Sí"| urgente{"¿Se requiere atención clínica inmediata?"}

    urgente -->|"Sí, está documentada"| urgencias["Cola de Urgencias Médicas"]
    urgente -->|"Urgencia sugerida o alcance por confirmar"| revision
    urgente -->|"Gestión habitual o urgente según el documento"| accion{"¿Qué gestión corresponde?"}

    accion -->|"Dispensar una receta activa"| farmacia["Farmacia Hospitalaria"]
    accion -->|"Gestionar una orden, estudio o autorización"| auditoria["Auditoría de Autorizaciones"]
    accion -->|"Incorporar un documento al expediente"| historia["Historia Clínica Electrónica"]
    accion -->|"Acción sin destino definido"| revision
```

Una receta de entrega rápida puede llegar a Farmacia con prioridad urgente. Los informes médicos, de imágenes o laboratorio, los reportes quirúrgicos y las epicrisis pueden ir a Historia Clínica si se puede identificar al paciente. Los certificados siguen esa ruta cuando corresponde incorporarlos al expediente. Una posible urgencia clínica que requiere confirmación llega a Revisión Humana con alerta.

## Pruebas verificadas

| Prueba | Resultado |
| --- | --- |
| Extracción inicial | JSON con entrada vacía rechazada y prioridades ausente, rutinaria y urgente. Lectura de la orden ficticia de Camila en JSON, PNG y PDF. |
| Almacenamiento en OCI real | El script S1-04 verificó el bucket privado, subió un JSON ficticio, lo descargó y comprobó que su SHA-256 coincidía. También generó un enlace de descarga temporal. |
| Primera carga del PDF en Streamlit | Se guardaron el original y el JSON en `mediflow-docs`. La orden pasó a Revisión Humana por falta de evidencia para establecer la prioridad. |
| Segunda carga del mismo PDF | Streamlit recuperó el resultado de OCI con el mismo ID y mantuvo la decisión de Revisión Humana sin volver a llamar a Claude. Se comprobó la presencia de los objetos en la consola. |

## Alcance de la demo

Las colas se representan en Streamlit. La decisión automática y su historial inicial se guardan en OCI. El reenvío manual exige un motivo y se registra en la sesión de Streamlit. La reutilización se verificó con dos cargas consecutivas. Las cargas simultáneas podrían iniciar más de una extracción antes de que se guarde el resultado.

Las pruebas se hicieron con documentos ficticios. Las credenciales de OCI y el archivo `.streamlit/secrets.toml` se mantienen en la máquina de cada integrante.

## Actualización de seguridad (28/12)

Sobre este MVP se sumaron controles de seguridad: lista fija de hallazgos críticos, verificación de citas en PDF, límite de 10 MB, limpieza de caracteres ocultos, motivo en texto plano, responsable obligatorio en el reenvío manual y registro de auditoría sin datos del paciente. El historial suma el campo `usuario`. Detalle y criterios en [`seguridad-ia.md`](seguridad-ia.md).
