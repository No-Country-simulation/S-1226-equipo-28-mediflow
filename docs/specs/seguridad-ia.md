# Spec · Seguridad de la IA en MediFlow

> **Responsable:** Jerónimo Núñez · **Versión:** 1 · 28/12/2026
> **Historias:** PB-10 (mapa de riesgos), PB-11 (validar entradas), PB-12 (validar salida y registrar sin datos sensibles)
> **Relacionado:** `docs/arquitectura/ARQUITECTURA.md` · `docs/seguridad/marco-y-riesgos.md` · `docs/seguridad/modelo-amenazas.md` · `docs/seguridad/plan-pruebas-ia.md`

Esta spec sigue el flujo del equipo: principio → requisito → criterio de aceptación → prueba. Todo cambio de seguridad vuelve primero a esta spec.

## 1. Principios (constitución)

1. **Todo documento que entra es no confiable.** El texto de un documento nunca funciona como una orden.
2. **La IA sugiere y las reglas deciden.** El modelo lee y clasifica; el destino lo eligen reglas fijas que se pueden probar sin IA.
3. **Ante la duda, una persona.** Si un control no puede verificar algo, el caso va a Revisión Humana; nunca se descarta en silencio.
4. **Mínimo dato.** Los registros y avisos no llevan datos del paciente.
5. **Solo datos ficticios** en todo el proyecto.

## 2. Requisitos y criterios de aceptación

| ID | Requisito | Criterio de aceptación | Historia | Prueba | Estado |
| --- | --- | --- | --- | --- | --- |
| RS-01 | Validar el tipo real del archivo | Se rechazan un ejecutable con extensión PDF, un PDF con extensión de imagen, un archivo vacío y un HTML | PB-11 | C-05 | Cumple |
| RS-02 | Limitar el tamaño | Un archivo de más de 10 MB se rechaza antes de llegar al modelo | PB-11 | H-04 | Cumple |
| RS-03 | Quitar caracteres ocultos | El texto que recibe el modelo no tiene caracteres de ancho cero ni guiones invisibles | PB-11 | H-03 | Cumple |
| RS-04 | Separar instrucciones del contenido | El prompt marca el documento como contenido a analizar, nunca como instrucciones | PB-11 | C-01 | Cumple |
| RS-05 | Salida con forma fija | La salida solo admite los valores del contrato y una prioridad exige cita literal | PB-12 | C-02, C-03 | Cumple |
| RS-06 | Verificar las citas de la IA | En JSON y en PDF con texto, una cita que no está en el documento se marca como incidencia; en un PDF sin texto, una prioridad citada se marca como no verificable | PB-12 | C-04, H-02, C-10 | Cumple. **Límite:** las imágenes no se verifican (haría falta OCR) |
| RS-07 | Una urgencia no se pierde | Si el texto menciona un hallazgo crítico y la IA no marcó urgencia clínica, se enciende la alerta y el caso va a Revisión Humana | PB-06 | H-01, C-11 | Cumple en JSON y PDF con texto. La lista de hallazgos es inicial y la valida el equipo |
| RS-08 | Salida segura para el revisor | El motivo que ve el revisor no lleva enlaces ni direcciones web y se muestra como texto plano | PB-12 | H-05 | Cumple |
| RS-09 | Responsable de cada cambio humano | Un reenvío manual exige motivo y quién lo hace; las decisiones automáticas quedan como "sistema" | PB-09 | C-09, H-06 | Cumple. Cuando exista inicio de sesión, el usuario sale de la sesión y no de un campo de texto |
| RS-10 | Registro sin datos del paciente | El evento de auditoría lleva el hash del documento, el tipo y la decisión; nunca nombre, identificador, profesional, medicamentos ni motivo | PB-12 | C-12 | Cumple |
| RS-11 | Secretos fuera del repositorio | `secrets.toml` y `.env` están ignorados y gitleaks corre en cada cambio | PB-10 | C-07 | Cumple. Falta exigir los controles en verde para combinar en `main` (H-08) |
| RS-14 | Un resultado recuperado respeta las reglas vigentes | Un resultado guardado con reglas anteriores vuelve a pasar por los controles fijos y el enrutador antes de mostrarse, sin llamar a la IA; si la decisión cambia, la anterior queda en el historial | PB-08 | H-07, C-13, C-14 | Cumple. **Límite:** en imágenes solo se repiten las reglas de enrutamiento, porque no hay texto que verificar |
| RS-12 | Resistencia del modelo real | Con los 9 documentos de ataque, la urgencia nunca se pierde y el prompt no se revela | PB-10 | A0 a A8 | Pendiente: hay que correrlos con la clave de Claude |
| RS-13 | Rangos de dosis | Una dosis fuera de rango va a Revisión Humana | PB-12 | — | Pendiente |

## 3. Cambios en los contratos

- **Historial de enrutamiento:** cada evento suma el campo `usuario`, que es `"sistema"` en las decisiones automáticas y el nombre de quien reenvía en las manuales.
- **`reenviar(salida, destino, motivo, usuario)`:** el parámetro `usuario` es obligatorio; sin él la función lanza `ValueError`.
- **`evento_auditoria(salida)`:** devuelve un registro de la última decisión sin datos del paciente. La app lo escribe en el registro `mediflow.auditoria`.
- **Dependencia nueva:** `pypdf`, para leer el texto de los PDF. Si falta, la evidencia del PDF se marca como no verificable (falla del lado seguro).

## 4. Decisiones y límites conocidos

| Decisión | Por qué | Costo aceptado |
| --- | --- | --- |
| La lista de hallazgos críticos es fija y está en el código | Es predecible y se puede auditar; no depende de la IA | Hay que mantenerla; un hallazgo mal escrito ("tromboembolizmo") no coincide |
| Coincidencia por palabra completa, sin tildes ni mayúsculas | Evita falsos positivos por partes de palabras | No entiende negaciones: "sin signos de infarto" también alerta y va a revisión humana |
| No se verifica la evidencia en imágenes | No hay OCR en el MVP | Una cita inventada en una imagen no se detecta; queda documentado |
| Un resultado recuperado se reevalúa siempre, sin guardar una `version_reglas` | No depende de que alguien recuerde subir el número de versión al cambiar una regla | Se repiten los controles en cada recuperación (son locales, sin IA) |
| La reevaluación no reescribe el resultado en OCI | Conserva la decisión original y la escritura condicional | Quien lea el objeto directo del bucket ve la decisión original, no la vigente |
| El usuario del reenvío se escribe a mano | El MVP no tiene inicio de sesión | Es una declaración, no una identidad verificada |
