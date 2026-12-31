const MAXIMO = 10 * 1024 * 1024;

const empiezaCon = (bytes: Uint8Array, firma: number[]) => firma.every((b, i) => bytes[i] === b);

/** Repite en el navegador los controles de preparar_documento(). Devuelve el error, o null. */
export async function revisarArchivo(archivo: File): Promise<string | null> {
  const extension = archivo.name.toLowerCase().split(".").pop() ?? "";
  if (!["pdf", "png", "jpg", "jpeg", "json"].includes(extension))
    return "Ese formato no se puede leer. Subí un PDF, PNG, JPEG o JSON.";
  if (archivo.size === 0) return "El archivo está vacío. Volvé a exportarlo o escanearlo.";
  if (archivo.size > MAXIMO)
    return `El archivo pesa ${(archivo.size / 1048576).toFixed(1).replace(".", ",")} MB y el máximo es 10 MB. Escanealo con menos resolución.`;

  if (extension === "json") {
    try {
      const doc = JSON.parse(await archivo.text());
      for (const campo of ["documento_id", "documento_texto"])
        if (typeof doc?.[campo] !== "string" || !doc[campo].trim())
          return `Al JSON le falta el campo ${campo}, o está vacío.`;
      return null;
    } catch {
      return "El JSON está mal formado. Revisá que esté completo y en UTF-8.";
    }
  }
  const bytes = new Uint8Array(await archivo.slice(0, 8).arrayBuffer());
  const valido =
    extension === "pdf"
      ? empiezaCon(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])
      : empiezaCon(bytes, [0x89, 0x50, 0x4e, 0x47]) || empiezaCon(bytes, [0xff, 0xd8, 0xff]);
  return valido ? null : `El contenido no corresponde a un ${extension.toUpperCase()}. Puede estar dañado o tener la extensión cambiada.`;
}
