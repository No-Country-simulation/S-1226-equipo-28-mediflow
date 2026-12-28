# MediFlow

Sistema que recibe documentos clínicos y administrativos, extrae sus datos en un formato fijo, los clasifica por prioridad y los envía al área que corresponde. Cuando el sistema no está seguro, el documento pasa a revisión humana.

> **Simulación No Country** · Diciembre 2026 · Equipo S-1226-28
> **Solo usamos documentos ficticios.** Este repositorio no contiene datos reales de pacientes, y nunca va a contenerlos.

**Estado:** Sprint 0 en cierre (organización del equipo). El Sprint 1 arranca el lunes 14 de diciembre.

---

## Contenido

1. [El problema](#el-problema)
2. [Alcance del MVP](#alcance-del-mvp)
3. [Cómo funciona](#cómo-funciona)
4. [Seguridad desde el diseño](#seguridad-desde-el-diseño)
5. [Equipo y roles](#equipo-y-roles)
6. [Cómo trabajamos](#cómo-trabajamos)
7. [Plan de sprints](#plan-de-sprints)
8. [Reglas del repositorio](#reglas-del-repositorio)
9. [Estructura del repositorio](#estructura-del-repositorio)
10. [Decisiones](#decisiones)

---

## El problema

En una guardia, el triage y la revisión de documentos se hacen a mano: alguien lee, escribe en un formulario y decide a dónde va cada caso. Es lento y depende de quién esté de turno. MediFlow automatiza la lectura y la clasificación, y deja la decisión final en manos de una persona cuando hay dudas.

## Alcance del MVP

**Entra en la entrega:**

- Una interfaz donde el personal (por ejemplo, enfermería) sube documentos.
- La extracción del contenido a un JSON con estructura fija.
- La clasificación con un modelo de lenguaje: tipo de documento, prioridad (urgente, rutina o revisión humana) y área de destino.
- Colas de trabajo visibles en la interfaz: urgentes, rutina y casos para revisión humana.
- El guardado de cada resultado en OCI Object Storage, con registro de cada decisión.
- Las validaciones y pruebas de seguridad descritas más abajo.

**Queda para después del MVP:**

- Una interfaz para médicos, con su propio inicio de sesión y permisos.
- Paneles de indicadores (Power BI o Looker).
- La integración con sistemas hospitalarios existentes.

El MVP se construye para que estas partes se puedan sumar después sin rehacerlo.

## Cómo funciona

> **Arquitectura propuesta, versión 0.** La arquitectura oficial la documenta Mario durante el Sprint 1, y este diagrama se actualizará con ella.

```mermaid
flowchart LR
    A[Interfaz de carga] --> B[API]
    B --> C{Validación de entrada}
    C -- rechazado --> R[Revisión humana]
    C -- ok --> D[Extracción a JSON]
    D --> E[Modelo de lenguaje: clasificación]
    E --> F{Validación de salida}
    F -- falla o baja confianza --> R
    F -- ok --> G[Enrutador]
    G --> U[Cola urgente]
    G --> N[Cola rutina]
    G --> S[(OCI Object Storage · bucket privado)]
    R --> S
```

1. **Recibir.** La persona sube el documento desde la interfaz. La API controla el tipo y el tamaño del archivo, y que no traiga texto oculto.
2. **Extraer.** El contenido pasa a un JSON con una etiqueta y el texto del documento.
3. **Clasificar.** Un modelo de lenguaje devuelve un JSON con estructura fija: tipo de documento, prioridad, área de destino y nivel de confianza.
4. **Validar.** Controles fijos revisan el formato, que las dosis estén en rangos razonables y que no haya links ni instrucciones en la respuesta. Si algo falla, el documento va a revisión humana.
5. **Enrutar y guardar.** El caso entra en la cola correspondiente y se guarda en OCI con el registro de la decisión.

**Dónde decide la IA y dónde no.** La subida y el guardado de archivos son un flujo de pasos fijos, sin IA. El modelo interviene solo en la clasificación. En un sistema con datos de salud, cuantas menos decisiones automáticas, más control.

**Modelo.** Las primeras pruebas usan la API de un modelo comercial. En paralelo evaluamos correr un modelo abierto con Ollama dentro de OCI, para que los documentos no salgan de la nube del proyecto.

## Seguridad desde el diseño

Partimos de una regla: **todo documento que entra es no confiable.** Un PDF puede traer instrucciones escondidas que intentan engañar al modelo.

| Capa | Qué hacemos |
|---|---|
| Entrada | Validamos tipo real del archivo, tamaño y caracteres ocultos. |
| Instrucciones | El prompt separa nuestras instrucciones del contenido del documento. El texto del documento nunca funciona como una orden. |
| Salida | El resultado pasa por controles fijos: formato, rangos de dosis, sin links ni instrucciones. |
| Revisión humana | Si un control falla o el modelo tiene baja confianza, decide una persona. |
| Datos | Al modelo le enviamos lo mínimo necesario. Los logs no guardan datos de pacientes. |
| Almacenamiento | Bucket privado, enlaces que vencen y permisos mínimos: cada componente escribe solo en su destino. |
| Auditoría | Cada decisión queda registrada con su motivo. |
| Repositorio | Controles automáticos que frenan claves expuestas, código inseguro y librerías vulnerables. |

**Cómo lo vamos a demostrar.** Armamos un set de documentos trampa: intentos de cambiar la clasificación, de sacar datos o de colar dosis peligrosas. Medimos cuántos ataques pasan sin defensas y cuántos con defensas, y comprobamos que los documentos normales se sigan procesando bien. Las pruebas corren con cada cambio. En el demo presentamos el informe con el antes y el después.

**Marcos de referencia:** OWASP Top 10 para aplicaciones con LLM y NIST AI RMF. En protección de datos personales: Ley 25.326 (Argentina) y Ley 1581 de 2012 (Colombia).

**Documentación de seguridad** (actualizada al 28/12) · empezá por el [🛡️ tablero de seguridad](docs/seguridad/tablero-seguridad.md), con matrices y diagramas:

- [Spec de seguridad de la IA](docs/specs/seguridad-ia.md): principios, requisitos, criterios de aceptación y estado.
- [Mapa de riesgos](docs/seguridad/marco-y-riesgos.md) y [modelo de amenazas](docs/seguridad/modelo-amenazas.md).
- [Plan y resultados de las pruebas](docs/seguridad/plan-pruebas-ia.md): 12 controles, 6 hallazgos corregidos y 9 ataques listos para el modelo real.

## Equipo y roles

| Persona | Rol en Scrum | Especialidad |
|---|---|---|
| Jerónimo Núñez | Product Owner | Cybersecurity Engineer |
| Andrés Sereno | Scrum Master | AI Engineer |
| Mario Mendoza | Equipo de desarrollo | AI Engineer |

Los tres formamos el equipo de desarrollo.

- **Product Owner:** mantiene el backlog ordenado por prioridad, escribe las historias de usuario con sus criterios de aceptación y acepta o no lo que se entrega.
- **Scrum Master:** cuida que el proceso funcione, facilita las reuniones y ayuda a destrabar obstáculos.
- **Equipo de desarrollo:** elige y se asigna las tareas de cada sprint.

**Conocimiento compartido.** Cada uno se enfoca en su parte, pero en las reuniones mostramos cómo la resolvimos. Así, si alguien falta a una reunión o a un demo, otro puede continuar su trabajo.

## Cómo trabajamos

| Qué | Cuándo y dónde |
|---|---|
| Metodología | Scrum, con sprints de una semana. El lunes cerramos un sprint y abrimos el siguiente |
| Daily | Todos los días, 15 minutos, a las **10:00 de Colombia / 12:00 de Argentina**: qué hice, qué voy a hacer y si algo me traba |
| Planning | Lunes, al inicio de cada sprint |
| Review y retro | Lunes, antes de la planning del sprint siguiente |
| Tareas | GitHub Projects: [MediFlow \| Scrum](https://github.com/orgs/No-Country-simulation/projects/624) (desde el 28/12; antes Monday, que pasó a ser pago) |
| Documentación de trabajo | Notion: requerimientos, historias de usuario y actas |
| Código y documentación técnica | Este repositorio |
| Seguimiento de No Country | Checkpoint (feedback semanal) y canal general del equipo |

### Definition of Done

Una tarea está terminada cuando:

1. Cumple sus criterios de aceptación.
2. Tiene al menos una prueba que pasa.
3. Entró por un pull request que revisó otra persona.
4. Usa solo datos ficticios.
5. No expone claves ni datos sensibles en el código ni en los logs.
6. Su documentación está actualizada.

## Plan de sprints

Plan acordado el 10 de diciembre. Se ajusta en cada review si hace falta.

| Sprint | Fechas (tentativas) | Objetivo |
|---|---|---|
| 0 | 9 al 13 de diciembre | Organización: roles, herramientas, repositorio y backlog inicial |
| 1 | 14 al 20 de diciembre | Probar cada componente por separado: arquitectura, extracción a JSON y guardado en OCI |
| 2 | 21 al 27 de diciembre | Integrar los componentes, primer demo completo, interfaz y pruebas de seguridad sobre el sistema funcionando |
| 3 | 28 de diciembre al 3 de enero | Documentos de prueba más realistas (ficticios), todo el proceso desde la interfaz e informe final |

> Las fiestas caen en los sprints 2 y 3. Confirmamos la disponibilidad de cada uno en la planning.

### Sprint 1: tareas

| Tarea | Responsable |
|---|---|
| Diagrama de flujo básico de la arquitectura general | Mario |
| Primera prueba de extracción a JSON y validación de lo que entra y lo que sale | Andres |
| Guardar objetos en OCI: subir JSON ficticios de forma automática a un bucket privado, descargarlos y comprobar que coincidan con el original | Jerónimo |
| Tablero de Monday con el backlog e invitaciones | Andres |
| Repositorio, README e invitaciones | Jerónimo |
| Requerimientos funcionales y no funcionales, e historias de usuario | Jerónimo (Product Owner) |

## Reglas del repositorio

El flujo completo, paso a paso, está en [`CONTRIBUTING.md`](CONTRIBUTING.md).

- **Nadie sube directo a `main`.** Todo entra por pull request revisado por otra persona.
- **Ramas:** `feat/…` para funciones nuevas, `fix/…` para correcciones, `docs/…` para documentación y `test/…` para pruebas. Ejemplo: `feat/extraccion-json`.
- **Commits:** mensajes cortos que digan qué cambió. Ejemplo: `feat: valida tamaño del archivo en la carga`.
- **Claves y tokens:** nunca en el código. Van en un archivo `.env`, que no se sube. En el repositorio se comparte `.env.example`, con los nombres de las variables y sin valores.
- **Datos:** nunca datos reales de pacientes, ni siquiera en pruebas o capturas.
- **Trabajo con IA:** cada uno puede usar su asistente de IA. Las especificaciones que usemos van en `docs/specs/` para que todos trabajemos sobre las mismas definiciones.

## Estructura del repositorio

La estructura crece a medida que avanzamos:

```
mediflow/
├── README.md
├── docs/
│   ├── actas/         Resúmenes de reuniones
│   ├── arquitectura/  Diagramas y decisiones técnicas
│   ├── seguridad/     Mapa de riesgos, pruebas y resultados
│   └── specs/         Especificaciones de cada componente
└── src/               Código (a partir del Sprint 1)
```

## Decisiones

| Fecha | Decisión |
|---|---|
| 10/12 | Trabajamos con Scrum, sprints de una semana y daily de 15 minutos. |
| 10/12 | El MVP es el triage con todas sus validaciones. La interfaz para médicos queda para después. |
| 10/12 | Las primeras pruebas usan documentos JSON simples. Después pasamos a PDF y aumentamos la complejidad de a poco, porque cada prueba con la API tiene costo. |
| 10/12 | La IA solo interviene en la clasificación. El resto es un flujo de pasos fijos. |
| 10/12 | Guardamos en OCI Object Storage, que es un requisito del proyecto. |
| 10/12 | La seguridad se aplica en cada etapa, con filtros de entrada y de salida y revisión humana como última capa. |
| 10/12 | Tratamos el proyecto como el pedido de un cliente, con requerimientos e historias de usuario. |

El detalle está en [`docs/actas/`](docs/actas/).
