---
name: MediFlow
description: "Cada caso lleva una etiqueta de color plano: a dónde va y quién lo decidió."
colors:
  lima: "#cdd65b"
  lima-hondo: "#b6c03f"
  urgencias: "#d9341c"
  revision: "#4a3fa6"
  farmacia: "#00786c"
  autorizaciones: "#a35f00"
  historia: "#1f659c"
  tinta: "#17191a"
  tinta-2: "#50574f"
  papel: "#ffffff"
  fondo: "#f4f6f2"
  elegido: "#e6eadf"
  linea: "#dde2d8"
  linea-control: "#7b8378"
typography:
  display:
    fontFamily: "Schibsted Grotesk Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "4.25rem"
    fontWeight: 800
    lineHeight: 0.94
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Schibsted Grotesk Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Schibsted Grotesk Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Schibsted Grotesk Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  documento:
    fontFamily: "Schibsted Grotesk Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Schibsted Grotesk Variable, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.45
rounded:
  radio: "4px"
spacing:
  "8": "8px"
  "12": "12px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
  "28": "28px"
  "32": "32px"
components:
  boton:
    textColor: "{colors.tinta}"
    rounded: "{rounded.radio}"
    padding: "9px 16px"
    height: "44px"
  boton-hover:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
  boton-tinta:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    rounded: "{rounded.radio}"
    padding: "9px 16px"
    height: "44px"
  boton-tinta-hover:
    backgroundColor: "#33383a"
    textColor: "{colors.papel}"
  campo:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.radio}"
    padding: "9px 12px"
    height: "44px"
  cola:
    textColor: "{colors.tinta}"
    rounded: "{rounded.radio}"
    padding: "6px 10px"
    height: "44px"
  cola-hover:
    backgroundColor: "{colors.lima-hondo}"
  cola-actual:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
  fila:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    padding: "14px 24px"
  fila-elegida:
    backgroundColor: "{colors.elegido}"
  fila-urgente:
    backgroundColor: "{colors.urgencias}"
    textColor: "{colors.papel}"
    padding: "24px"
  etiqueta-cara:
    textColor: "{colors.papel}"
    typography: "{typography.display}"
    padding: "22px 24px"
  etiqueta-franja:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    padding: "22px 20px"
    width: "212px"
  cita:
    backgroundColor: "{colors.lima}"
    textColor: "{colors.tinta}"
  cita-activa:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.lima}"
  mensaje-error:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    padding: "14px 18px"
---

# Design System: MediFlow

## Overview

**Creative North Star: "La caja de remedio"**

Cada caso se presenta como el frente de una caja de remedio de mediados del siglo XX: un plano de color, el destino en letra enorme y una franja de tinta con la prioridad y quién decidió. El color identifica el área y el tamaño indica la urgencia. La trama diagonal avisa que algo sigue en duda.

Es una herramienta de guardia: densa, plana y directa. La lista, el documento y los datos se ven juntos para poder compararlos. Una sola familia tipográfica y muy pocos adornos dejan que la etiqueta sea lo más fuerte de la pantalla. El sistema rechaza el panel de tarjetas blancas con un acento turquesa.

El único movimiento con peso es la reimpresión de la etiqueta cuando cambia el destino. Los demás cambios de estado son transiciones de color de 150 ms.

**Key Characteristics:**
- Planos de color sin sombras.
- Un color fijo por destino, con el nombre siempre escrito.
- Trama diagonal para la duda.
- Letra muy grande y compacta en el destino; texto chico y legible en el resto.
- Tinta para las acciones, la selección y los errores.

## Colors

Una lima ácida y una tinta casi negra sostienen la interfaz; cinco colores plenos nombran los destinos. Todos los tokens viven en `web/src/styles/app.css`.

### Primary
- **Lima** (`lima`): fondo de la barra lateral y resaltado de las citas en el documento. También es el color del texto de una cita activa sobre tinta.
- **Lima hondo** (`lima-hondo`): derivado para el paso del puntero en la barra, el subrayado de las citas que se pueden pulsar y la banda de aviso de versión de prueba en móvil.

### Secondary
Cada destino aplica su color a la etiqueta, al cuadrado de la lista y a la opción elegida al reenviar.
- **Rojo Urgencias** (`urgencias`): destino Urgencias Médicas. Es además el fondo entero de su fila en la lista.
- **Violeta Revisión** (`revision`): destino Revisión Humana, casi siempre con trama.
- **Verde Farmacia** (`farmacia`): destino Farmacia Hospitalaria.
- **Ocre Autorizaciones** (`autorizaciones`): destino Auditoría de Autorizaciones.
- **Azul Historia** (`historia`): destino Historia Clínica Electrónica.

### Neutral
- **Tinta** (`tinta`): texto principal, franja de la etiqueta, botón principal, foco, cola actual y errores.
- **Tinta suave** (`tinta-2`): texto secundario, nombres de los datos y textos de ejemplo en los campos.
- **Papel** (`papel`): lista, documento, campos y texto sobre los colores de destino.
- **Fondo** (`fondo`): fondo general y paso del puntero en las filas.
- **Elegido** (`elegido`): fila abierta, mensajes neutros y paso del puntero en las opciones.
- **Línea** (`linea`): separadores de la lista y borde de imágenes.
- **Línea de control** (`linea-control`): borde de campos y opciones, y contorno punteado de la zona de carga.

### Named Rules
**The Lime Boundary Rule.** La lima pertenece a la barra lateral y a las citas. No se usa en botones, etiquetas, avisos ni estados.

**The One Destination, One Color Rule.** Cada destino tiene un color y ese color no significa otra cosa. El nombre del área siempre acompaña al color.

**The Red Means Urgent Rule.** El rojo queda reservado para la urgencia clínica: el destino Urgencias y el aviso «Posible urgencia», que usa un rojo más oscuro (#b32611) para leerse en letra chica. Una gestión urgente se avisa en tinta y negrita.

**The Ink Error Rule.** Un error se muestra en tinta, con ícono y texto en negrita. Nunca en rojo.

## Typography

**Display Font:** Schibsted Grotesk Variable (con Helvetica Neue, Arial)
**Body Font:** Schibsted Grotesk Variable (con Helvetica Neue, Arial)

**Character:** Una sola grotesca compacta hace todo el trabajo. El contraste sale del peso y del salto de tamaño, no de una segunda familia.

### Hierarchy
- **Display** (800, 4.25rem, 0.94): destino en la etiqueta y llamado de la zona de carga. Según el ancho del panel, el destino baja a 3.25rem y 2.875rem, y en una columna usa `clamp(2.25rem, 12cqi, 3.25rem)`.
- **Headline** (700, 1.5rem, 1.15): título de la vista o de la cola. Los títulos de sección con acción propia, como el reenvío y los ejemplos, usan 1.25rem.
- **Title** (700, 1.0625rem, 1.15): títulos dentro del caso, como «Documento» o «Por qué va ahí».
- **Body** (400, 0.9375rem, 1.45): texto general. Los motivos se limitan a 68ch.
- **Documento** (400, 1.0625rem, 1.7): texto del documento original, más grande y aireado para compararlo; máximo 60ch.
- **Label** (600, 0.8125rem, sin mayúsculas forzadas): nombre de los campos. Los datos auxiliares, como la hora o el archivo, usan el mismo tamaño en peso 400.

El nombre del paciente en la etiqueta usa 1.375rem en peso 700; los valores de la franja, 1.3125rem en peso 700. Las cantidades y horas llevan cifras tabulares.

### Named Rules
**The Size Is Urgency Rule.** En la lista, la urgencia clínica agranda el nombre y la fila: 0.9375rem para un caso común, 1.1875rem para una posible urgencia y 1.625rem para Urgencias. Ese tamaño no se usa para destacar otra cosa.

**The Heading Stands Alone Rule.** Un título no lleva una etiqueta chica encima. Un dato de apoyo va debajo. Los pares nombre y valor de la franja no son títulos.

## Layout

En escritorio hay tres columnas a la altura de la ventana, cada una con su propio desplazamiento: barra de 232px, lista de 400px y caso con el resto. Por debajo de 1440px pasan a 212px y 340px; por debajo de 1024px, a 196px y 280px. La vista de carga ocupa las dos columnas de la derecha y su contenido llega a 1080px.

El caso sigue un orden fijo: etiqueta, motivo, documento junto a los datos y reenvío. El documento y los datos se reparten 1.15 a 1 con 32px de separación. La barra de reenvío queda fija al pie del panel.

Dentro del caso manda el ancho del panel, no el de la ventana. Con 620px o menos, el documento y los datos se apilan. Con 580px o menos, la franja pasa debajo de la etiqueta y las opciones quedan en una columna.

Por debajo de 860px hay una sola columna: se ve la lista o el caso, nunca ambos. Las colas pasan a dos columnas arriba y se ocultan con un caso abierto, donde aparece el enlace para volver.

El ritmo es cerrado dentro de un grupo (8 a 12px) y más amplio entre bloques (24 a 32px). Los márgenes interiores van de 14 a 28px. Estos valores están escritos en cada regla; todavía no existen como tokens CSS. Los controles principales miden al menos 44px de alto.

## Elevation & Depth

No hay sombras. La profundidad se resuelve con planos: lima para navegar, papel para la lista y el documento, fondo para el área de trabajo y color pleno para la etiqueta. Las líneas de 1px separan elementos dentro de un mismo plano.

### Named Rules
**The Flat Plane Rule.** Ninguna superficie flota. El único `box-shadow` del código es un marco interior de tinta de 4px, sin desenfoque, que marca la fila urgente abierta; funciona como borde.

## Shapes

Los planos tienen esquinas rectas: etiqueta, franja, documento, filas, mensajes, zona de carga y cuadrados de color. Solo los controles tienen esquinas apenas suavizadas (4px): botones, campos, colas y opciones de destino.

Los bordes son finos: 1.5px de tinta en botones y 1px en campos. La zona de carga usa un contorno punteado de 2px, que pasa a tinta continua de 4px cuando hay un archivo encima.

Los íconos son trazos de 2.25 con extremos redondeados sobre una grilla de 24, siempre en el color del texto.

### Named Rules
**The Radius Is for Controls Rule.** El radio de 4px dice que algo se puede operar. Una superficie que solo informa tiene esquinas rectas.

**The Hatch Means Doubt Rule.** La trama diagonal a 135 grados, en franjas de 14px, marca lo que no está resuelto: Revisión Humana, una posible urgencia sin confirmar, una prioridad que el documento no indica con claridad o un destino que todavía se está calculando. Nunca es decoración. En los cuadrados de 14px la trama es más fina, de 3px y 2px.

## Components

### Etiqueta del caso
Es la firma del sistema.
- **Cara:** plano del color del destino, con alto mínimo de 268px. Lleva el destino en Display, el paciente y, si corresponde, la alerta con ícono. Texto en papel.
- **Franja:** columna de tinta de 212px con dos datos: la prioridad con su origen y quién decidió el destino, sea «Reglas fijas» o el nombre de una persona.
- **Trama:** la cara y el bloque de prioridad la llevan por separado. Un caso puede tener destino firme y prioridad dudosa.
- **Reimpresión:** al cambiar el destino, la etiqueta nueva se descubre de izquierda a derecha en 620ms sobre el color y la trama anteriores. En una primera carga lo hace sobre el neutro `elegido`. Se anula con movimiento reducido.

### Buttons
Rectos, firmes y sin adornos.
- **Shape:** esquinas apenas suavizadas (4px), 44px de alto mínimo.
- **Primary:** tinta con texto en papel, para la acción principal. En Revisión Humana, «Decidir el destino» toma este estilo.
- **Secondary:** borde de tinta y fondo transparente. «Reenviar a otra área» usa este estilo cuando no hay duda.
- **Ghost:** sin borde visible, para cancelar.
- **Hover / Focus:** el secundario se llena de tinta y el principal aclara a #33383a, en 150ms. El foco es un contorno de tinta de 3px, separado 2px.

### Inputs / Fields
- **Style:** papel, borde de `linea-control` de 1px y radio de 4px. El nombre del campo queda siempre visible arriba.
- **Focus:** contorno de tinta de 2px pegado al borde.
- **Error:** borde de tinta de 2.5px y mensaje debajo, con ícono y negrita. El foco pasa al primer campo con error.

### Opciones de destino
Botones de radio en filas de 48px con el cuadrado del color de cada área. La opción elegida se llena con ese color y el texto pasa a papel. El destino actual no aparece.

### Navigation
- **Style:** colas sobre lima, con nombre en peso 500 y cantidad en 1.375rem y peso 700.
- **States:** `lima-hondo` al pasar el puntero; tinta con texto en papel para la cola actual. «Subir documento» es un botón de tinta y pasa a papel cuando su vista está abierta.
- **Mobile:** dos columnas arriba, con cantidades de 1.125rem.

### Filas de caso
- **Style:** cuadrado de color de 14px, nombre, hora y tipo. Se separan con una línea de 1px.
- **Levels:** común, gestión urgente, posible urgencia y Urgencias. El orden de la lista sigue los mismos niveles.
- **States:** `fondo` al pasar el puntero y `elegido` para la fila abierta. La fila de Urgencias conserva el rojo y recibe el marco interior de tinta. En móvil no se marca la fila abierta.

### Documento y citas
El documento es un plano de papel sin borde. Las frases citadas van resaltadas en lima. En la columna de datos, la misma frase es un botón con subrayado de 3px en `lima-hondo`; al pulsarlo, el botón y la marca en el documento pasan a tinta con texto lima. Una cita que no se puede comprobar no es un botón y lo dice por escrito.

### Zona de carga
Repite la forma de la etiqueta: llamado en Display a la izquierda y franja de tinta con los límites a la derecha. Mientras se procesa, muestra «Destino por decidir» con trama neutra y la franja lista los pasos. El paso en curso late cada 900ms.

### Mensajes
Bloque recto con ícono. Un error usa tinta con texto en papel; una confirmación usa `elegido`.

## Do's and Don'ts

### Do:
- **Do** mostrar en la etiqueta el destino, la prioridad con su origen y quién decidió.
- **Do** escribir el nombre del destino junto a su color; el color solo no alcanza.
- **Do** usar la trama cuando algo siga en duda, y explicar el motivo con texto.
- **Do** agrandar la fila según la urgencia clínica.
- **Do** mostrar los errores en tinta, con ícono, y decir qué hacer.
- **Do** reimprimir la etiqueta de lado a lado solo cuando cambia el destino o entra un caso nuevo.
- **Do** respetar el movimiento reducido: el resultado aparece sin animación.

### Don't:
- **Don't** usar lima fuera de la barra lateral y las citas.
- **Don't** usar el color de un destino como adorno o como estado general.
- **Don't** usar rojo para errores, borrados o gestiones urgentes.
- **Don't** usar la trama como textura.
- **Don't** agregar sombras ni superficies flotantes.
- **Don't** redondear etiquetas, documentos, filas o mensajes.
- **Don't** poner una etiqueta chica encima de un título.
- **Don't** mostrar una cita sin verificar con el mismo tratamiento que una hallada en el documento.
