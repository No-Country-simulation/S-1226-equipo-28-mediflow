import { useEffect, useRef, useState, type DragEvent } from "react";
import { revisarArchivo } from "../lib/archivo";
import type { Caso } from "../lib/casos";
import Icono from "./Icono";

const PASOS = ["Guardar el original", "Leer el documento con IA", "Aplicar las reglas de destino"];
const FALLA = "falla";

const EJEMPLOS = [
  { archivo: "informe_guardia_demo.pdf", titulo: "Informe con una urgencia", detalle: "Radiografía de tórax, PDF" },
  { archivo: "orden_control_demo.json", titulo: "Orden de rutina", detalle: "Ecografía de control, JSON" },
  { archivo: "orden_camila_demo.png", titulo: "Un documento ya subido", detalle: "Orden de Camila Demo, PNG" },
  { archivo: FALLA, titulo: "Una lectura que falla", detalle: "Para ver el mensaje de error" },
];

export default function Carga({ casos, alProcesar }: { casos: Caso[]; alProcesar: (id: string) => void }) {
  const [paso, setPaso] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [valido, setValido] = useState<string | null>(null);
  const [encima, setEncima] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const relojes = useRef<number[]>([]);

  useEffect(() => () => relojes.current.forEach(clearTimeout), []);

  function limpiar() {
    setError(null);
    setValido(null);
  }

  async function recibir(archivos: FileList | null) {
    limpiar();
    if (!archivos?.length) return;
    if (archivos.length > 1) return setError("Subí un documento por vez.");
    const archivo = archivos[0]; // la lista se vacía al limpiar el campo
    const problema = await revisarArchivo(archivo);
    if (problema) setError(problema);
    else setValido(archivo.name);
  }

  function probar(archivo: string) {
    limpiar();
    const caso = casos.find((c) => c.archivo === archivo);
    if (caso?.en_cola) return alProcesar(caso.documento_id);
    setNombre(caso?.archivo ?? "documento_demo.pdf");
    setPaso(0);
    const luego = (ms: number, f: () => void) => relojes.current.push(window.setTimeout(f, ms));
    luego(500, () => setPaso(1));
    if (!caso)
      return luego(1700, () => {
        setPaso(null);
        setError("La IA no devolvió todos los datos que MediFlow necesita. El caso no entró en ninguna cola. Volvé a intentarlo o avisá al área por otro medio.");
      });
    luego(1700, () => setPaso(2));
    luego(2100, () => alProcesar(caso.documento_id));
  }

  function soltar(e: DragEvent) {
    e.preventDefault();
    setEncima(false);
    if (paso === null) void recibir(e.dataTransfer.files);
  }

  return (
    <main className="carga">
      <h1>Subir documento</h1>

      {paso === null ? (
        <div
          className="zona"
          data-encima={encima || undefined}
          onDragOver={(e) => { e.preventDefault(); setEncima(true); }}
          onDragLeave={() => setEncima(false)}
          onDrop={soltar}
        >
          <div className="cara">
            <p className="llamado con-raton">Soltá el documento acá</p>
            <p className="llamado sin-raton">Elegí el documento</p>
            <button className="boton boton-tinta" onClick={() => entrada.current?.click()}>
              <Icono nombre="subir" /> Elegir archivo
            </button>
            <input ref={entrada} type="file" hidden accept=".pdf,.png,.jpg,.jpeg,.json" onChange={(e) => { void recibir(e.target.files); e.target.value = ""; }} />
          </div>
          <dl className="franja">
            <div>
              <dt>Formatos</dt>
              <dd>PDF, PNG, JPEG o JSON</dd>
            </div>
            <div>
              <dt>Tamaño</dt>
              <dd>Hasta 10 MB</dd>
              <dd className="nota">Un documento por vez</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="zona zona-activa" role="status">
          <div className="cara" data-trama="true">
            <p className="llamado">Destino por decidir</p>
            <p className="de">{nombre}</p>
          </div>
          <ol className="franja">
            {PASOS.map((texto, i) => (
              <li key={texto} data-estado={i < paso ? "hecho" : i === paso ? "ahora" : "espera"}>
                <i aria-hidden="true">{i < paso && <Icono nombre="listo" tamano={16} />}</i>
                {texto}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div role="alert">
        {error && <p className="mensaje mensaje-error"><Icono nombre="alerta" /> <span>{error}</span></p>}
      </div>
      <div role="status">
        {valido && (
          <p className="mensaje">
            <Icono nombre="listo" />
            <span><b>{valido}</b> pasó los controles de formato y tamaño. Esta versión todavía no está conectada al sistema, así que el archivo no se envió ni se leyó. Probá con un ejemplo.</span>
          </p>
        )}
      </div>

      <section className="ejemplos" aria-labelledby="titulo-ejemplos">
        <h2 id="titulo-ejemplos">Probar con un ejemplo ficticio</h2>
        <ul>
          {EJEMPLOS.map((e) => (
            <li key={e.archivo}>
              <button disabled={paso !== null} onClick={() => probar(e.archivo)}>
                <strong>{e.titulo}</strong>
                <span>{e.detalle}</span>
                <Icono nombre="seguir" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
