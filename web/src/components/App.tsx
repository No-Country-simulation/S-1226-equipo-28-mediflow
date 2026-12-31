import { useEffect, useMemo, useRef, useState } from "react";
import { CASOS, CLAVES, DESTINOS, nombreDe, ordenar, reenviar, type Caso, type Destino } from "../lib/casos";
import Carga from "./Carga";
import CasoAbierto, { type Aviso } from "./CasoAbierto";
import Icono from "./Icono";
import Lista from "./Lista";

export type Cola = Destino | "todos";

interface Ruta {
  vista: "casos" | "subir";
  cola: Cola;
  id: string | null;
}

const INICIO: Ruta = { vista: "casos", cola: "todos", id: null };

function leerRuta(): Ruta {
  const [cola, id] = window.location.hash.replace(/^#\/?/, "").split("/");
  if (cola === "subir") return { ...INICIO, vista: "subir" };
  return { ...INICIO, cola: CLAVES.includes(cola as Destino) ? (cola as Destino) : "todos", id: id || null };
}

export default function App() {
  const [casos, setCasos] = useState<Caso[]>(CASOS);
  const [ruta, setRuta] = useState<Ruta>(INICIO);
  const [aviso, setAviso] = useState<(Aviso & { id: string }) | null>(null);
  const [impresion, setImpresion] = useState<{ id: string; desde: Caso | null } | null>(null);
  const navegado = useRef(false);

  useEffect(() => {
    const alCambiar = () => {
      navegado.current = true;
      const nueva = leerRuta();
      setRuta(nueva);
      // El aviso y la reimpresión valen solo mientras el caso sigue abierto.
      setAviso((a) => (a?.id === nueva.id ? a : null));
      setImpresion((i) => (i?.id === nueva.id ? i : null));
    };
    setRuta(leerRuta());
    window.addEventListener("hashchange", alCambiar);
    return () => window.removeEventListener("hashchange", alCambiar);
  }, []);

  const enCola = useMemo(() => casos.filter((c) => c.en_cola).sort(ordenar), [casos]);
  const visibles = ruta.cola === "todos" ? enCola : enCola.filter((c) => c.decision_enrutamiento.destino === ruta.cola);
  const abierto = enCola.find((c) => c.documento_id === ruta.id) ?? visibles[0] ?? null;
  const siguiente = visibles.find((c) => c.documento_id !== abierto?.documento_id) ?? null;

  useEffect(() => {
    document.title =
      ruta.vista === "subir" ? "Subir documento · MediFlow" : ruta.id && abierto ? `${nombreDe(abierto)} · MediFlow` : "MediFlow";
    if (navegado.current && window.matchMedia("(max-width: 859px)").matches) window.scrollTo(0, 0);
  }, [ruta, abierto]);

  function alProcesar(id: string) {
    const caso = casos.find((c) => c.documento_id === id)!;
    const repetido = caso.en_cola;
    if (!repetido) setCasos((lista) => lista.map((c) => (c.documento_id === id ? { ...c, en_cola: true } : c)));
    setImpresion(repetido ? null : { id, desde: null });
    setAviso({
      id,
      texto: repetido
        ? "Este archivo ya se había subido. Se muestra el resultado guardado, sin volver a usar la IA."
        : "Documento procesado.",
      accion: { texto: "Subir otro documento", href: "#/subir" },
    });
    window.location.hash = `#/todos/${id}`;
  }

  function alReenviar(destino: Destino, motivo: string, usuario: string) {
    if (!abierto) return;
    const id = abierto.documento_id;
    setImpresion({ id, desde: abierto });
    setCasos((lista) => lista.map((c) => (c.documento_id === id ? reenviar(c, destino, motivo, usuario) : c)));
    setAviso({
      id,
      texto: `${nombreDe(abierto)} pasó a ${DESTINOS[destino].largo}.`,
      accion: siguiente
        ? { texto: `Abrir el siguiente: ${nombreDe(siguiente)}`, href: `#/${ruta.cola}/${siguiente.documento_id}` }
        : { texto: "Ver todos los casos", href: "#/todos" },
    });
    // Mantiene el caso a la vista aunque ya no pertenezca a esta cola.
    window.location.hash = `#/${ruta.cola}/${id}`;
  }

  return (
    <div className="app" data-vista={ruta.vista} data-abierto={ruta.id ? "si" : "no"}>
      <nav className="barra" aria-label="Colas de trabajo">
        <a className="marca" href="#/todos">MediFlow</a>
        <a className="boton boton-tinta subir" href="#/subir" aria-current={ruta.vista === "subir" ? "page" : undefined}>
          <Icono nombre="subir" /> Subir documento
        </a>
        <ul className="colas">
          {(["todos", ...CLAVES] as Cola[]).map((clave) => {
            const cantidad = clave === "todos" ? enCola.length : enCola.filter((c) => c.decision_enrutamiento.destino === clave).length;
            return (
              <li key={clave}>
                <a href={`#/${clave}`} aria-current={ruta.vista === "casos" && ruta.cola === clave ? "page" : undefined}>
                  <span>{clave === "todos" ? "Todos los casos" : DESTINOS[clave].corto}</span>
                  <b>{cantidad}</b>
                </a>
              </li>
            );
          })}
        </ul>
        <p className="prueba">Versión de prueba con datos ficticios. Los cambios se pierden al recargar.</p>
      </nav>

      {ruta.vista === "subir" ? (
        <Carga casos={casos} alProcesar={alProcesar} />
      ) : (
        <>
          <Lista key={ruta.cola} cola={ruta.cola} casos={visibles} abierto={abierto?.documento_id ?? null} />
          <CasoAbierto
            key={abierto?.documento_id ?? "ninguno"}
            caso={abierto}
            cola={ruta.cola}
            aviso={aviso && aviso.id === abierto?.documento_id ? aviso : null}
            impresion={impresion && impresion.id === abierto?.documento_id ? impresion : null}
            alReenviar={alReenviar}
          />
        </>
      )}
    </div>
  );
}
