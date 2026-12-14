# Cómo trabajamos en el repositorio

Esta guía es para los tres. Si algo no funciona o se puede mejorar, se propone con un pull request, como cualquier otro cambio.

## La regla principal

**Nadie sube directo a `main`.** Cada tarea se hace en su propia rama y entra a `main` por un pull request que aprueba otra persona del equipo. GitHub lo hace cumplir: `main` está protegida y nadie puede aprobar su propio pull request.

> **Pull request (PR):** es el pedido para sumar los cambios de una rama a `main`. GitHub muestra qué cambió, el equipo lo revisa y, si está bien, se une a `main` (eso es el *merge*).
> **Lo que no es:** no es subir directo a `main` y no se aprueba solo.

## Una vez: preparar tu computadora

```bash
git clone https://github.com/No-Country-simulation/S-1226-equipo-28-mediflow.git
cd S-1226-equipo-28-mediflow
cp .env.example .env   # completá tus valores. El .env nunca se sube
```

## Cada tarea: el flujo

### 1. Arrancá desde `main` actualizado

```bash
git checkout main
git pull
```

### 2. Creá una rama para la tarea

```bash
git checkout -b feat/extraccion-json
```

| Prefijo | Para qué | Ejemplo |
|---|---|---|
| `feat/` | Algo nuevo | `feat/oci-guardado-json` |
| `fix/` | Corregir un error | `fix/validacion-tamano` |
| `docs/` | Documentación | `docs/arquitectura-v1` |
| `test/` | Pruebas | `test/documentos-trampa` |

Una rama por tarea. Las ramas se nombran en minúsculas y con guiones.

### 3. Trabajá y guardá avances

```bash
git add .
git status            # revisá que no aparezca ningún .env ni ninguna clave
git commit -m "feat: sube JSON ficticio al bucket privado"
```

Los commits llevan un mensaje corto que dice qué cambió, con el mismo prefijo de la rama (`feat:`, `fix:`, `docs:`, `test:`).

### 4. Subí la rama

```bash
git push -u origin feat/extraccion-json
```

### 5. Abrí el pull request

En GitHub aparece el botón **Compare & pull request**. Completá la plantilla y asigná a un compañero como **Reviewer**.

### 6. Revisión

- **Quien revisa** comprueba tres cosas: que funcione, que cumpla los criterios de aceptación de la tarea y que no haya claves ni datos reales.
- **Si pide cambios**, los hacés en la misma rama y los subís con `git push`. El pull request se actualiza solo.

### 7. Merge

Con la aprobación, usá **Squash and merge**: junta todos los commits de la rama en uno solo dentro de `main`. Después borrá la rama desde el botón que ofrece GitHub.

### 8. Volvé a `main`

```bash
git checkout main
git pull
```

Y arrancás la siguiente tarea desde el paso 2.

## Buenas prácticas

- **Pull requests chicos.** Uno por tarea. Son más fáciles de revisar.
- **Revisá dentro de las 24 horas** los pull requests que te asignen. Si no llegás, avisá en la daily.
- **Si `main` cambió mientras trabajabas**, traé esos cambios a tu rama:
  ```bash
  git checkout main && git pull
  git checkout tu-rama
  git merge main
  ```
- **Antes de empezar una tarea**, buscala en Monday y pasala a *En curso*.

## Seguridad

- **Nunca subas** archivos `.env`, claves de API, la configuración de OCI (`~/.oci/`) ni archivos `.pem`. El `.gitignore` los bloquea; igual revisá `git status` antes de cada commit.
- **Nunca uses datos reales de pacientes**, ni siquiera en pruebas o capturas de pantalla.
- **Si subiste una clave por error,** avisá enseguida en el grupo y anulá esa clave en el servicio que la generó. Borrarla del repositorio no alcanza, porque queda en el historial.

## Trabajo con IA

Cada uno puede usar su asistente de IA. Las especificaciones de cada componente van en `docs/specs/`, para que todos (y todos los asistentes) trabajemos sobre las mismas definiciones. Si el código se aleja de la spec, se corrige el código o se actualiza la spec, nunca se deja una diferencia sin resolver.
