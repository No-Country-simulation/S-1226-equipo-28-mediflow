# MediFlow — Arquitectura hexagonal

Agente autónomo para triaje, extracción y enrutamiento de documentos clínicos.
Hackathon ONE G10 — Oracle Next Education & Alura.

> Estado: arquitectura definida, tecnologías por definir. La única pieza fija es **OCI Object Storage**, porque el reto la exige.

---

## Contenido

1. [Resumen](#1-resumen)
2. [Por qué arquitectura hexagonal](#2-por-qué-arquitectura-hexagonal)
3. [Diagrama](#3-diagrama)
4. [La regla de dependencia](#4-la-regla-de-dependencia)
5. [Capas del núcleo](#5-capas-del-núcleo)
6. [Puertos de entrada: casos de uso](#6-puertos-de-entrada-casos-de-uso)
7. [Puertos de salida: interfaces](#7-puertos-de-salida-interfaces)
8. [Adaptadores](#8-adaptadores)
9. [Flujo de decisión del agente](#9-flujo-de-decisión-del-agente)
10. [Recorrido de un documento de principio a fin](#10-recorrido-de-un-documento-de-principio-a-fin)
11. [Composición: cómo se conecta todo](#11-composición-cómo-se-conecta-todo)
12. [Estructura de carpetas](#12-estructura-de-carpetas)
13. [Estrategia de pruebas](#13-estrategia-de-pruebas)
14. [Reparto del trabajo en el equipo](#14-reparto-del-trabajo-en-el-equipo)
15. [Decisiones pendientes](#15-decisiones-pendientes)
16. [Glosario](#16-glosario)

---

## 1. Resumen

MediFlow recibe documentos clínicos (PDF, imagen o texto), los clasifica, extrae los datos esenciales, evalúa la confianza y la urgencia, y los envía al destino correcto: emergencias, farmacia, auditoría de autorizaciones, historia clínica o revisión humana.

El sistema se organiza con **arquitectura hexagonal** (también llamada *puertos y adaptadores*):

- En el **centro** está la lógica del triaje: las reglas, los cálculos y las decisiones.
- Alrededor están los **puertos**: interfaces que dicen qué necesita el centro y qué ofrece, sin nombrar ninguna tecnología.
- Afuera están los **adaptadores**: las piezas concretas que se conectan a esos puertos (una API, una interfaz web, un modelo de IA, un almacenamiento en la nube).

---

## 2. Por qué arquitectura hexagonal

| Necesidad del proyecto | Cómo la resuelve la arquitectura |
| --- | --- |
| Las tecnologías todavía no están decididas y pueden cambiar | El núcleo no depende de ninguna. Cambiar una tecnología es cambiar un adaptador |
| El procesamiento clínico exige precisión | Las reglas de validación, puntaje y urgencia viven en el dominio, aisladas y fáciles de probar |
| Usar un modelo de IA cuesta cuota y depende de internet | En pruebas se conecta un adaptador simulado; los escenarios se prueban gratis y sin red |
| Somos tres personas trabajando en paralelo | Cada capa es independiente; basta acordar las interfaces para que cada uno avance por su lado |
| El jurado evalúa arquitectura y documentación | Es una arquitectura reconocida, fácil de explicar y de defender |

**Analogía:** un portátil funciona igual por dentro en cualquier país; lo único que cambia es el adaptador del enchufe. El núcleo de MediFlow es el portátil; Gemini, GPT u OCI son enchufes.

---

## 3. Diagrama

```mermaid
---
title: MediFlow · Arquitectura hexagonal (puertos y adaptadores)
---
flowchart TB

    subgraph IN["Adaptadores de entrada"]
        direction LR
        API["API REST<br/>sistemas externos"]
        WEB["Interfaz web<br/>envío y revisión humana"]
        DEMO["Cliente de demo<br/>5 escenarios"]
    end

    subgraph CORE["Núcleo hexagonal"]
        direction TB

        subgraph PIN["Puertos de entrada · casos de uso"]
            direction LR
            UC1(["ProcesarDocumento"])
            UC2(["ResolverRevision"])
            UC3(["ConsultarHistorial"])
            UC4(["ActualizarReglas"])
        end

        subgraph APP["Aplicación"]
            direction TB
            FLOW["Flujo de decisión del agente (grafo)<br/>preparar → clasificar → extraer → validar →<br/>evaluar riesgo → decidir ruta → notificar → persistir"]

            subgraph DOM["Dominio · sin dependencias externas"]
                direction LR
                MOD["Modelos de datos<br/>solicitud · extracción · respuesta"]
                SCO["Score de confianza<br/>y verificación de evidencia"]
                VAL["Validadores<br/>CIE-10 · matrícula · dosis"]
                RUT["Urgencia y reglas<br/>de enrutamiento"]
            end
        end

        subgraph POUT["Puertos de salida · interfaces"]
            direction LR
            P1{{"ProveedorLLM"}}
            P2{{"AlmacenDocumentos"}}
            P3{{"Notificador"}}
        end
    end

    subgraph OUT["Adaptadores de salida"]
        direction LR
        A1["Adaptador IA<br/>LLM multimodal<br/>(pruebas: simulado)"]
        A2["Adaptador OCI<br/>Object Storage<br/>(pruebas: carpeta local)"]
        A3["Adaptador de notificaciones<br/>webhook o correo<br/>(pruebas: simulado)"]
    end

    subgraph EXT["Sistemas externos"]
        direction LR
        E1[("Proveedor de LLM")]
        E2[("OCI Object Storage")]
        E3[("Correo o chat")]
    end

    API --> PIN
    WEB --> PIN
    DEMO --> UC1
    PIN --> FLOW
    FLOW --> DOM
    FLOW --> POUT
    P1 -. implementa .- A1
    P2 -. implementa .- A2
    P3 -. implementa .- A3
    A1 --> E1
    A2 --> E2
    A3 --> E3

    classDef adaptador fill:#ffffff,stroke:#6b7280,color:#111827
    classDef casoUso fill:#fff7ed,stroke:#ea580c,color:#111827
    classDef puerto fill:#fff7ed,stroke:#ea580c,stroke-dasharray:5 3,color:#111827
    classDef app fill:#ffffff,stroke:#6b7280,color:#111827
    classDef dominio fill:#dbeafe,stroke:#2563eb,color:#111827
    classDef externo fill:#f3f4f6,stroke:#9ca3af,stroke-dasharray:3 3,color:#374151

    class API,WEB,DEMO,A1,A2,A3 adaptador
    class UC1,UC2,UC3,UC4 casoUso
    class P1,P2,P3 puerto
    class FLOW app
    class MOD,SCO,VAL,RUT dominio
    class E1,E2,E3 externo

    style CORE fill:#f9fafb,stroke:#374151,stroke-width:2px
    style DOM fill:#eff6ff,stroke:#2563eb,stroke-width:2px
    style PIN fill:#fffbeb,stroke:#ea580c,stroke-dasharray:5 3
    style POUT fill:#fffbeb,stroke:#ea580c,stroke-dasharray:5 3
```

### Cómo leer el diagrama

| Elemento | Forma o color | Significado |
| --- | --- | --- |
| Rectángulo blanco | Borde gris | Adaptador: pieza concreta, reemplazable |
| Píldora naranja | Borde naranja | Caso de uso (puerto de entrada) |
| Hexágono naranja | Borde punteado | Interfaz (puerto de salida) |
| Bloque azul | Borde azul | Dominio: lógica pura del negocio |
| Cilindro gris | Borde punteado | Sistema externo, fuera de nuestro control |
| Flecha continua | `-->` | "llama a" o "usa" |
| Línea punteada | `implementa` | El adaptador cumple el contrato de esa interfaz |

---

## 4. La regla de dependencia

Es la única regla que no se puede romper:

> **Las dependencias siempre apuntan hacia adentro.** Lo de afuera conoce lo de adentro; lo de adentro nunca conoce lo de afuera.

```
Adaptadores  ──dependen de──▶  Aplicación (casos de uso + puertos)  ──dependen de──▶  Dominio
```

En la práctica:

| Capa | Puede usar | No puede usar |
| --- | --- | --- |
| Dominio | Solo el lenguaje y sus propias clases | Nada de aplicación, adaptadores, frameworks, SDKs, red ni archivos |
| Aplicación | Dominio y sus propios puertos | Adaptadores concretos, SDKs, frameworks web |
| Adaptadores | Aplicación (puertos y casos de uso) y dominio (modelos) | Otros adaptadores directamente |

**Cómo detectar una violación:** si en la carpeta del dominio aparece una importación de un SDK de IA, de la nube o de un framework web, la arquitectura está rota.

**Inversión de dependencias:** el núcleo necesita usar un modelo de IA, pero no puede depender de él. La solución es que el núcleo defina la interfaz (`ProveedorLLM`) y el adaptador la implemente. Así la flecha de dependencia va del adaptador hacia el núcleo, aunque en tiempo de ejecución sea el núcleo quien llama al adaptador.

---

## 5. Capas del núcleo

### 5.1 Dominio

Es el corazón del sistema. Contiene el conocimiento del negocio: qué es un documento clínico válido, cuándo es urgente y a dónde debe ir.

**Características:**

- Código puro, sin dependencias externas.
- No hace llamadas de red, no lee archivos, no conoce la base de datos ni la IA.
- Se prueba en milisegundos.

**Componentes:**

| Componente | Responsabilidad |
| --- | --- |
| Modelos de datos | `SolicitudTriaje`, `Clasificacion`, `DatosExtraidos`, `Medicamento`, `DecisionEnrutamiento`, `RespuestaTriaje`, y los valores cerrados `TipoDocumento`, `Prioridad`, `Destino` |
| Score de confianza | Combina la confianza del modelo con verificaciones propias y calcula un valor de 0 a 1 |
| Verificación de evidencia | Comprueba que cada dato extraído aparezca literalmente en el documento original (evita datos inventados por la IA) |
| Validadores | Formato CIE-10, matrícula del profesional, dosis, campos obligatorios por tipo, consistencia (edad, diagnóstico vs. estudio) |
| Detección de urgencia | Combina el criterio del modelo con listas configurables de hallazgos críticos y canales urgentes |
| Reglas de enrutamiento | Decide el destino según tipo, prioridad y confianza |

**Valores cerrados:**

| Tipo de documento | Prioridad | Destino |
| --- | --- | --- |
| Receta Médica | Rutina | Cola_Emergencia_Medica |
| Informe de Estudio por Imágenes | Prioritario | Auditoria_Autorizaciones |
| Informe de Laboratorio | Urgente | Farmacia_Hospitalaria |
| Orden de Solicitud de Procedimiento | | Historia_Clinica_Electronica |
| Epicrisis / Informe de Alta | | Cola_Revision_Humana |
| Certificado Médico | | |
| Desconocido | | |

**Score de confianza (punto de partida, configurable):**

```
S = 0,35 · confianza_clasificación
  + 0,35 · completitud_de_campos_obligatorios
  + 0,30 · proporción_de_campos_con_evidencia
  − penalizaciones_por_reglas_fallidas
```

**Motivos para enviar a revisión humana:**

| Motivo | Condición |
| --- | --- |
| Confianza baja | `S` menor que el umbral configurado |
| Tipo no reconocido | Clasificación `Desconocido` o confianza de clasificación baja |
| Datos ilegibles | Un campo obligatorio marcado como ilegible |
| Dato sin evidencia | Un campo crítico que no aparece en el texto original |
| Formato inválido | CIE-10 o matrícula que no cumplen el patrón |
| Inconsistencia | Datos que se contradicen entre sí |
| Medicamento de alto riesgo | Fármaco de la lista de alto riesgo sin dosis o con dosis fuera de rango |
| Fallo técnico | Error irrecuperable en cualquier paso |

**Regla de seguridad:** la urgencia nunca espera a la revisión. Si un documento es urgente y además dudoso, va a `Cola_Emergencia_Medica` **y** queda marcado para revisión humana en paralelo.

**Reglas de enrutamiento por defecto:**

| Situación | Destino |
| --- | --- |
| Prioridad urgente | Cola_Emergencia_Medica |
| Requiere revisión y no es urgente | Cola_Revision_Humana |
| Receta Médica | Farmacia_Hospitalaria |
| Orden de Solicitud de Procedimiento | Auditoria_Autorizaciones |
| Informe, epicrisis o certificado | Historia_Clinica_Electronica |

### 5.2 Aplicación

Coordina el trabajo. No contiene reglas de negocio: las pide al dominio. Tampoco habla con el mundo exterior: lo hace a través de los puertos.

**Contiene:**

- **Casos de uso:** las acciones que el sistema ofrece (sección 6).
- **Flujo de decisión del agente:** un grafo con nodos y bifurcaciones condicionales que orquesta el caso de uso `ProcesarDocumento` (sección 9).
- **Definición de los puertos de salida:** las interfaces que necesita (sección 7).

---

## 6. Puertos de entrada: casos de uso

Son la única puerta de entrada al núcleo. Cualquier adaptador de entrada (API, interfaz web, cliente de demo) llama a uno de estos casos de uso y nunca a otra cosa.

### ProcesarDocumento

| | |
| --- | --- |
| **Propósito** | Ejecutar el triaje completo de un documento |
| **Entrada** | `SolicitudTriaje`: identificador, tipo de archivo, contenido (texto o archivo), canal de origen |
| **Salida** | `RespuestaTriaje`: clasificación, datos extraídos, decisión de enrutamiento, ubicación en almacenamiento |
| **Usa** | Flujo de decisión, dominio, `ProveedorLLM`, `AlmacenDocumentos`, `Notificador` |
| **Nunca falla hacia afuera** | Si algo sale mal, el documento termina en revisión humana con estado de error |

### ResolverRevision

| | |
| --- | --- |
| **Propósito** | Registrar la decisión de un auditor sobre un documento pendiente |
| **Entrada** | Identificador del documento, acción (aprobar, corregir, rechazar), datos corregidos, destino elegido, auditor, comentario |
| **Salida** | `RespuestaTriaje` final |
| **Usa** | Dominio (revalida los datos corregidos), `AlmacenDocumentos`, `Notificador` |

### ConsultarHistorial

| | |
| --- | --- |
| **Propósito** | Listar y filtrar decisiones pasadas, o ver el detalle de un documento con su traza |
| **Entrada** | Filtros: estado, destino, prioridad, rango de fechas; o un identificador |
| **Salida** | Lista paginada de resultados, o un resultado con su traza paso a paso |
| **Usa** | `AlmacenDocumentos` |

### ActualizarReglas

| | |
| --- | --- |
| **Propósito** | Permitir que el gestor cambie umbrales, destinos y listas de urgencia sin tocar código |
| **Entrada** | Nuevo conjunto de reglas |
| **Salida** | Reglas vigentes con su número de versión |
| **Usa** | Dominio (valida que las reglas sean coherentes), `AlmacenDocumentos` |

---

## 7. Puertos de salida: interfaces

Las define el núcleo. Dicen **qué** necesita, nunca **cómo** ni **con qué tecnología**. Se escriben en pseudocódigo para no atarse a un lenguaje.

### ProveedorLLM

Todo lo que requiere interpretar lenguaje o imágenes.

```
interface ProveedorLLM
    clasificar(contenido: Contenido) -> Clasificacion
    extraer(contenido: Contenido, tipo: TipoDocumento) -> DatosExtraidos
    transcribir(imagenes: Lista<Imagen>) -> TextoTranscrito
```

- `Contenido` puede ser texto, imágenes o ambos.
- `extraer` devuelve cada dato con su **evidencia**: el fragmento literal del documento del que salió.
- `transcribir` marca los fragmentos ilegibles.
- Contrato: si el proveedor falla tras los reintentos, lanza un error de servicio no disponible; el núcleo lo convierte en revisión humana.

### AlmacenDocumentos

Persistencia de archivos, decisiones, historial y reglas.

```
interface AlmacenDocumentos
    guardarOriginal(id: Id, archivo: Bytes, tipo: TipoArchivo) -> Ruta
    guardarResultado(resultado: RespuestaTriaje, estado: Estado) -> Ruta
    moverResultado(id: Id, desde: Estado, hacia: Estado) -> Ruta
    obtenerResultado(id: Id) -> RespuestaTriaje
    listarResultados(filtros: Filtros) -> Lista<ResumenTriaje>
    registrarEnHistorial(entrada: EntradaHistorial)
    obtenerReglas() -> Reglas
    guardarReglas(reglas: Reglas) -> Version
```

**Organización por estado** (exigida por el reto):

```
<bucket>/
├── recibidos/<año>/<mes>/<id>/original.<ext>
├── procesados/
│   ├── rutina/<id>.json
│   └── urgentes/<id>.json
├── auditoria_humana/
│   ├── pendientes/<id>.json
│   └── resueltos/<id>.json
├── errores/<id>.json
├── historial/<fecha>.jsonl
└── config/reglas_triaje
```

### Notificador

Avisos a personas.

```
interface Notificador
    notificar(aviso: Aviso) -> ResultadoEnvio
```

- `Aviso` contiene identificador del documento, prioridad, destino, canal y mensaje.
- Contrato: un fallo al notificar **no** detiene el triaje; queda registrado en la traza y en el resultado.

---

## 8. Adaptadores

### 8.1 Adaptadores de entrada

Reciben peticiones del mundo exterior y las traducen a un caso de uso.

| Adaptador | Quién lo usa | Qué hace | Casos de uso que llama |
| --- | --- | --- | --- |
| API REST | Sistemas externos, pruebas, otras herramientas | Recibe documentos en JSON o como archivo, expone consultas y revisión | Todos |
| Interfaz web | Personal administrativo, auditores, gestor | Pantallas de envío, revisión humana, historial y reglas | Todos |
| Cliente de demo | El equipo durante la presentación | Ejecuta los 5 escenarios de prueba | `ProcesarDocumento` |

**Responsabilidades de un adaptador de entrada:**

1. Recibir la petición en su formato (HTTP, formulario, script).
2. Validar el formato y convertirlo a un modelo del dominio.
3. Llamar al caso de uso.
4. Convertir la respuesta al formato de salida.

**No deben:** contener reglas de negocio ni llamar a otros adaptadores.

### 8.2 Adaptadores de salida

Implementan los puertos de salida con una tecnología concreta.

| Puerto | Adaptador real | Adaptador de pruebas |
| --- | --- | --- |
| `ProveedorLLM` | Un LLM multimodal (por definir) | Simulado: devuelve respuestas guardadas por escenario |
| `AlmacenDocumentos` | OCI Object Storage (fijo, lo exige el reto) | Carpeta local con la misma estructura de rutas |
| `Notificador` | Webhook, correo o chat (por definir) | Simulado: solo registra el aviso |

**Responsabilidades de un adaptador de salida:**

1. Cumplir exactamente el contrato de su interfaz.
2. Traducir entre los modelos del dominio y el formato de la tecnología (JSON del proveedor, objetos del bucket).
3. Manejar reintentos, tiempos de espera y errores propios de la tecnología.

---

## 9. Flujo de decisión del agente

Vive en la capa de aplicación y orquesta `ProcesarDocumento`. Cada nodo delega en el dominio o en un puerto; el flujo solo decide el orden y las bifurcaciones.

```mermaid
flowchart TB
    START([Solicitud]) --> ING[ingestar]
    ING --> PREP[preparar_contenido]
    PREP -->|texto digital| CLA[clasificar]
    PREP -->|escaneo o imagen| VIS[transcribir_vision]
    VIS --> CLA
    CLA -->|tipo reconocido| EXT[extraer]
    CLA -->|desconocido o confianza baja| DEC
    EXT --> VALN[validar]
    VALN --> RIE[evaluar_riesgo]
    RIE --> DEC[decidir_ruta]
    DEC -->|urgente o revisión| NOT[notificar]
    DEC -->|rutina| PER[persistir]
    NOT --> PER
    PER --> FIN([RespuestaTriaje])
    ERR[manejar_error] -->|a revisión humana| PER

    classDef decision fill:#dbeafe,stroke:#2563eb,color:#111827
    class DEC decision
```

| Nodo | Qué hace | Delega en |
| --- | --- | --- |
| `ingestar` | Valida la solicitud y guarda el original en `recibidos/` | `AlmacenDocumentos` |
| `preparar_contenido` | Obtiene el texto; si es escaneo o imagen, prepara las imágenes | Dominio (decide si el texto es suficiente) |
| `transcribir_vision` | Convierte la imagen en texto y marca lo ilegible | `ProveedorLLM` |
| `clasificar` | Tipo, especialidad, señales de urgencia y confianza | `ProveedorLLM` |
| `extraer` | Datos estructurados del tipo detectado, con evidencia | `ProveedorLLM` |
| `validar` | Validadores, evidencia y cálculo del score | Dominio |
| `evaluar_riesgo` | Prioridad final | Dominio |
| `decidir_ruta` | Destino, justificación y marca de revisión humana | Dominio |
| `notificar` | Aviso al destino cuando corresponde | `Notificador` |
| `persistir` | Guarda el resultado en el prefijo de su estado y en el historial | `AlmacenDocumentos` |
| `manejar_error` | Captura cualquier fallo, guarda la traza en `errores/` y envía a revisión | `AlmacenDocumentos` |

**Bifurcaciones condicionales:**

| Después de | Condición | Siguiente |
| --- | --- | --- |
| `preparar_contenido` | Hay texto suficiente | `clasificar` |
| `preparar_contenido` | Escaneo o imagen | `transcribir_vision` |
| `clasificar` | Tipo reconocido con confianza suficiente | `extraer` |
| `clasificar` | Tipo desconocido o confianza baja | `decidir_ruta` (salta extracción) |
| `decidir_ruta` | Urgente o requiere revisión | `notificar` |
| `decidir_ruta` | Rutina | `persistir` |
| Cualquier nodo | Error tras reintentos | `manejar_error` |

**Traza:** cada nodo registra su nombre, duración y resultado. Así un auditor puede ver por qué se tomó cada decisión.

---

## 10. Recorrido de un documento de principio a fin

Ejemplo: el informe de tromboembolismo pulmonar del enunciado, enviado desde el canal `Guardia_Emergencias`.

1. **Adaptador de entrada (API REST):** recibe el JSON, lo valida y lo convierte en `SolicitudTriaje`. Llama a `ProcesarDocumento`.
2. **`ingestar`:** a través de `AlmacenDocumentos` guarda el original en `recibidos/`.
3. **`preparar_contenido`:** el contenido ya es texto; sigue a clasificar.
4. **`clasificar`:** a través de `ProveedorLLM` obtiene "Informe de Estudio por Imágenes", especialidad radiología/neumonología, confianza 0,99.
5. **`extraer`:** a través de `ProveedorLLM` obtiene paciente, médico, matrícula, estudio, diagnóstico y CIE-10 sugerido, cada uno con su evidencia.
6. **`validar`:** el dominio verifica formatos y evidencia, y calcula un score alto.
7. **`evaluar_riesgo`:** el dominio detecta "tromboembolismo" en la lista de hallazgos críticos y el canal urgente: prioridad **Urgente**.
8. **`decidir_ruta`:** destino `Cola_Emergencia_Medica`, sin revisión humana.
9. **`notificar`:** a través de `Notificador` envía la alerta a la guardia.
10. **`persistir`:** a través de `AlmacenDocumentos` guarda el resultado en `procesados/urgentes/` y añade la línea al historial.
11. **Adaptador de entrada:** convierte la `RespuestaTriaje` a JSON y la devuelve.

En ningún paso el núcleo supo qué modelo de IA, qué servicio de mensajería o qué SDK de nube se usó.

---

## 11. Composición: cómo se conecta todo

Un único punto de arranque (la **raíz de composición**) crea los adaptadores y los entrega al núcleo. Es el único lugar del código que conoce todas las piezas.

```
si entorno == "pruebas":
    llm        = ProveedorLLMSimulado(respuestas_guardadas)
    almacen    = AlmacenLocal(carpeta_temporal)
    notificador = NotificadorSimulado()
si no:
    llm        = AdaptadorLLMReal(configuracion)
    almacen    = AdaptadorOCI(configuracion)
    notificador = AdaptadorNotificaciones(configuracion)

procesar_documento = ProcesarDocumento(llm, almacen, notificador, reglas)
api               = AdaptadorAPI(procesar_documento, resolver_revision, ...)
```

Cambiar de tecnología significa escribir un adaptador nuevo y cambiar una línea aquí.

---

## 12. Estructura de carpetas

Independiente del lenguaje que se elija:

```
mediflow/
├── src/
│   ├── domain/                 # Capa de dominio: código puro
│   │   ├── models/             # SolicitudTriaje, DatosExtraidos, RespuestaTriaje, enums
│   │   ├── scoring/            # Cálculo del score y verificación de evidencia
│   │   ├── validation/         # CIE-10, matrícula, dosis, consistencia
│   │   └── routing/            # Urgencia y reglas de enrutamiento
│   ├── application/
│   │   ├── ports/
│   │   │   ├── inbound/        # Interfaces de los casos de uso
│   │   │   └── outbound/       # ProveedorLLM, AlmacenDocumentos, Notificador
│   │   ├── use_cases/          # ProcesarDocumento, ResolverRevision, ...
│   │   └── agent/              # Flujo de decisión (grafo) y sus nodos
│   ├── adapters/
│   │   ├── inbound/
│   │   │   ├── rest_api/
│   │   │   ├── web_ui/
│   │   │   └── demo_client/
│   │   └── outbound/
│   │       ├── llm/            # Adaptador real + simulado
│   │       ├── storage/        # Adaptador OCI + carpeta local
│   │       └── notifications/  # Adaptador real + simulado
│   └── bootstrap/              # Raíz de composición
├── config/
│   └── reglas_triaje           # Umbrales, destinos, listas de urgencia
├── tests/
│   ├── domain/                 # Pruebas unitarias del dominio
│   ├── application/            # Pruebas del flujo con adaptadores simulados
│   ├── adapters/               # Pruebas de integración de cada adaptador
│   └── fixtures/               # Documentos sintéticos y respuestas guardadas
├── docs/
│   ├── ARQUITECTURA.md
│   └── diagramas/
└── README.md
```

---

## 13. Estrategia de pruebas

La arquitectura permite probar cada capa por separado.

| Nivel | Qué se prueba | Con qué | Necesita IA o nube |
| --- | --- | --- | --- |
| Dominio | Validadores, score, urgencia, enrutamiento | Datos de ejemplo | No |
| Aplicación | Que cada escenario termine en el destino correcto | Adaptadores simulados | No |
| Adaptadores | Que cada adaptador cumpla su contrato | La tecnología real | Sí, pocas pruebas |
| Evaluación | Precisión de clasificación y extracción | Set de documentos sintéticos etiquetados | Sí |

**Escenarios de la demo:**

| # | Escenario | Destino esperado |
| --- | --- | --- |
| 1 | Rutina: receta digital completa | Farmacia_Hospitalaria |
| 2 | Urgencia: informe de TEP agudo | Cola_Emergencia_Medica + alerta |
| 3 | Ambiguo: orden sin matrícula y con diagnóstico ilegible | Cola_Revision_Humana |
| 4 | Manuscrito: foto de receta escrita a mano | Según la legibilidad |
| 5 | Urgente y ambiguo: epicrisis crítica sin identificación del paciente | Emergencias + revisión humana |

---

## 14. Reparto del trabajo en el equipo

| Persona | Capa | Responsabilidades |
| --- | --- | --- |
| 1 | Dominio + aplicación | Modelos, validadores, score, urgencia, enrutamiento, casos de uso y flujo del agente |
| 2 | Adaptadores de salida + nube | Adaptador de IA, adaptador de OCI, adaptador de notificaciones, despliegue |
| 3 | Adaptadores de entrada + demo | API REST, interfaz web con revisión humana, cliente de demo, documentos de prueba, README |

**Lo que se acuerda entre los tres antes de separarse:**

1. Los modelos de datos del dominio.
2. Las interfaces de los puertos de salida (sección 7).
3. Las firmas de los casos de uso (sección 6).

Con eso fijado, cada persona puede avanzar usando adaptadores simulados mientras las otras terminan su parte.

---

## 15. Decisiones pendientes

| Decisión | Restricción del reto | Opciones a evaluar |
| --- | --- | --- |
| Lenguaje principal | Python sugerido; Node.js permitido | Por definir |
| Modelo de IA multimodal | Libre (Gemini, OpenAI, Claude u otros) | Por definir |
| Orquestación del flujo | LangGraph, n8n o código propio | Por definir |
| Validación de datos | Pydantic o JSON Schema recomendados | Por definir |
| API REST | Libre | Por definir |
| Interfaz web | Streamlit o Gradio sugeridos | Por definir |
| Notificaciones | Libre (n8n sugerido para alertas) | Por definir |
| Almacenamiento | **OCI Object Storage, capa Always Free** | Fijo |
| Despliegue | OCI Compute Always Free (opcional) | Por definir |

Gracias a la arquitectura, ninguna de estas decisiones obliga a cambiar el dominio ni los casos de uso.

---

## 16. Glosario

| Término | Definición |
| --- | --- |
| Arquitectura hexagonal | Estilo que separa el núcleo del negocio de las tecnologías externas mediante puertos y adaptadores |
| Dominio | Lógica y reglas del negocio, sin dependencias externas |
| Aplicación | Capa que coordina casos de uso y define los puertos |
| Caso de uso | Acción concreta que el sistema ofrece (puerto de entrada) |
| Puerto | Interfaz que define qué ofrece o qué necesita el núcleo |
| Adaptador | Implementación concreta que conecta una tecnología a un puerto |
| Adaptador de entrada | Recibe peticiones del exterior y llama a un caso de uso |
| Adaptador de salida | Implementa un puerto de salida con una tecnología |
| Raíz de composición | Único lugar donde se crean y conectan adaptadores y núcleo |
| Inversión de dependencias | El núcleo define la interfaz y el adaptador la implementa, para que la dependencia apunte hacia adentro |
| Human-in-the-Loop (HITL) | Revisión humana de los casos que el sistema no puede resolver con confianza |
| Evidencia | Fragmento literal del documento que respalda un dato extraído |
| Traza | Registro paso a paso de lo que hizo el agente con un documento |
