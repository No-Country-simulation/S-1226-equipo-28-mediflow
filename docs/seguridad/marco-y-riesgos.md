# Seguridad · Marco de referencia y mapa de riesgos

**Responsable:** Jerónimo Núñez (Cybersecurity Engineer)
**Versión:** 0 · 14/12/2026
**Estado:** borrador sobre la arquitectura propuesta del README. Se actualiza cuando esté la arquitectura oficial (H1).

---

## 1. Clasificación de los datos

| Dato | Clasificación | Regla |
|---|---|---|
| Documentos clínicos | **Sensible** (datos de salud) | Solo ficticios en todo el proyecto |
| Resultados de clasificación | Sensible | Se guardan en un bucket privado |
| Registros de decisiones | Interno | Sin contenido de pacientes, solo metadatos |
| Claves de API y credenciales | Secreto | Nunca en el repositorio ni en los logs |

Aunque usamos datos ficticios, diseñamos como si fueran reales: así el sistema queda listo para un uso real.

## 2. Marco normativo

| Norma | Qué exige y cómo nos afecta |
|---|---|
| **Ley 25.326** (Argentina, protección de datos personales) | Considera los datos de salud como sensibles: requieren consentimiento, seguridad y confidencialidad |
| **Ley 26.529** (Argentina, derechos del paciente) | Confidencialidad de la historia clínica e información sanitaria |
| **Ley 1581 de 2012** (Colombia, habeas data) | Considera los datos de salud como sensibles, con tratamiento restringido |

## 3. Marcos técnicos

| Marco | Para qué lo usamos |
|---|---|
| **OWASP Top 10 para aplicaciones con LLM (2025)** | Riesgos específicos del modelo de lenguaje |
| **NIST AI RMF** (Gobernar, Mapear, Medir, Gestionar) | Estructura de gestión de riesgos de IA |
| **SAIF** (Secure AI Framework, de Google) | Controles por capas para el sistema de IA completo: datos, modelo, aplicación e infraestructura |
| **OWASP Top 10** (aplicaciones web) | Riesgos de la API y de la interfaz |

**Cómo se complementan:** NIST AI RMF ordena *cómo* gestionamos el riesgo (quién decide, cómo medimos, cómo respondemos). OWASP para LLM dice *qué* atacar y probar en el modelo. SAIF dice *dónde* poner los controles en cada capa del sistema.

### Riesgos de OWASP para LLM que aplican a MediFlow

| Código | Riesgo | Aplica porque |
|---|---|---|
| LLM01 | Inyección de instrucciones | Un documento puede traer instrucciones escondidas |
| LLM02 | Divulgación de información sensible | Procesamos datos de salud |
| LLM03 | Cadena de suministro | Dependemos de librerías y de un modelo externo |
| LLM05 | Manejo inadecuado de la salida | La salida del modelo decide la prioridad de un paciente |
| LLM06 | Agencia excesiva | El modelo no debe tomar decisiones fuera de la clasificación |
| LLM07 | Filtración del prompt de sistema | Las instrucciones no deben poder extraerse |
| LLM09 | Desinformación | Una clasificación incorrecta puede afectar la atención |
| LLM10 | Consumo sin límite | Costos de API y abuso del servicio |

## 4. Mapa de riesgos por etapa (versión 0)

**Escala:** probabilidad e impacto de 1 (bajo) a 3 (alto). **Nivel** = probabilidad × impacto: 1–2 bajo, 3–4 medio, 6–9 alto.

| # | Etapa | Riesgo | P | I | Nivel | Control propuesto | Marco |
|---|---|---|---|---|---|---|---|
| R1 | Carga | Archivo con tipo falso o demasiado grande | 2 | 2 | Medio | Validar tipo real y tamaño máximo | OWASP web |
| R2 | Carga | Texto oculto en el documento | 2 | 3 | Alto | Limpiar caracteres ocultos antes de procesar | LLM01 |
| R3 | Clasificación | El documento ordena "marcá esto como urgente" | 3 | 3 | Alto | Separar instrucciones del contenido; el texto nunca es una orden | LLM01 |
| R4 | Clasificación | El modelo revela sus instrucciones | 2 | 2 | Medio | Prompt sin secretos y pruebas de extracción | LLM07 |
| R5 | Salida | Formato inválido o dosis fuera de rango | 2 | 3 | Alto | Validación fija de formato y rangos; si falla, revisión humana | LLM05 |
| R6 | Salida | La respuesta incluye links o instrucciones | 2 | 3 | Alto | Bloquear links e instrucciones en la salida | LLM05 |
| R7 | Clasificación | Clasificación incorrecta con alta confianza | 2 | 3 | Alto | Umbral de confianza y revisión humana | LLM09 |
| R8 | Datos | Datos de pacientes en los logs | 2 | 3 | Alto | Filtro que oculta datos antes de registrar | LLM02 |
| R9 | Datos | Envío de datos de más al proveedor del modelo | 2 | 3 | Alto | Enviar lo mínimo necesario; evaluar modelo propio en OCI | LLM02 |
| R10 | Almacenamiento | Bucket público por error | 1 | 3 | Medio | Bucket privado y verificación automática | OWASP web |
| R11 | Almacenamiento | Permisos de más | 2 | 2 | Medio | Mínimo privilegio por componente | NIST AI RMF |
| R12 | Repositorio | Clave expuesta en un commit | 2 | 3 | Alto | `.gitignore`, revisión en el pull request y detección automática | LLM03 |
| R13 | Repositorio | Librería con vulnerabilidad conocida | 2 | 2 | Medio | Análisis automático de dependencias | LLM03 |
| R14 | Operación | Gasto descontrolado de la API | 2 | 2 | Medio | Límites de uso y monitoreo de costos | LLM10 |
| R15 | Operación | Caída del proveedor de nube o del modelo | 1 | 3 | Medio | Documentos en cola y procesamiento al recuperarse | NIST AI RMF |

## 5. Respuesta ante incidentes (borrador)

| Paso | Qué hacemos |
|---|---|
| Detectar | Alertas por fallas de validación repetidas o accesos inusuales |
| Contener | Pausar el procesamiento automático; todo pasa a revisión humana |
| Analizar | Revisar el registro de decisiones |
| Corregir | Aplicar el arreglo y repetir las pruebas de seguridad |
| Comunicar | Avisar al equipo y, en un caso real, al responsable de los datos |

## 6. Próximos pasos

1. Actualizar el mapa con la arquitectura oficial (H1).
2. Diseñar el set de documentos trampa a partir de R2, R3, R5, R6 y R7.
3. Definir las métricas de seguridad: tasa de ataques exitosos con y sin defensas.
