import { useEffect, useRef, useState } from "react";
import {
  ACCIONES, AUTORIZACION, DESTINOS, nombreDe, palabraPrioridad, sinConfirmar, tipoDe, type Caso, type Destino,
} from "../lib/casos";
import type { Cola } from "./App";
import Documento, { estaEnTexto } from "./Documento";
import Icono from "./Icono";
import Reenvio from "./Reenvio";

export interface Aviso {
  texto: string;
  accion: { texto: string; href: string };
}

function origenPrioridad(caso: Caso): string {
  const d = caso.datos_extraidos;
  if (caso.usuario && caso.decision_enrutamiento.destino === "urgencias") return "Definida en el reenvío";
  if (d.estado_prioridad_documentada === "contradictoria") return "El documento se contradice";
  if (d.estado_prioridad_documentada === "ilegible") return "Ilegible en el documento";
  if (d.prioridad_documentada) return d.alcance_urgencia === "gestion" ? "Escrita en el documento, para la entrega" : "Escrita en el documento";
  if (d.prioridad_sugerida) return "Sugerida por la IA";
  if (caso.decision_enrutamiento.alerta_urgencia) return "Por alerta de los controles";
  return "El documento no la indica";
}

const conTrama = (c: Caso) => c.decision_enrutamiento.destino === "revision_humana" || sinConfirmar(c);

/** La prioridad no sale clara del documento: la sugirió la IA, falta o se contradice. */
const prioridadDudosa = (c: Caso) =>
  c.datos_extraidos.estado_prioridad_documentada !== "documentada" && !(c.usuario && c.decision_enrutamiento.destino === "urgencias");

const enFrases = (motivo: string) => motivo.split(/(?<=\.)\s+/);

function Motivos({ frases }: { frases: string[] }) {
  return frases.length > 1 ? <ul>{frases.map((f) => <li key={f}>{f}</li>)}</ul> : <p>{frases[0]}</p>;
}

function Etiqueta({ caso, desde }: { caso: Caso; desde: Caso | null | undefined }) {
  const { destino, prioridad_enrutamiento, alerta_urgencia } = caso.decision_enrutamiento;
  const segura = destino === "urgencias";
  return (
    <div className="impresora" data-destino={desde?.decision_enrutamiento.destino} data-trama={(desde && conTrama(desde)) || undefined}>
      <header
        key={`${destino}-${caso.usuario ?? ""}`}
        className="etiqueta"
        data-destino={destino}
        data-imprimir={desde === undefined ? undefined : "si"}
      >
        <div className="cara" data-trama={conTrama(caso) || undefined}>
          <h2 tabIndex={-1}>{DESTINOS[destino].largo}</h2>
          <p className="de">{nombreDe(caso)}</p>
          {alerta_urgencia && (
            <p className="alerta">
              <Icono nombre="alerta" tamano={22} /> {segura ? "Alerta de urgencia clínica" : "Posible urgencia clínica, sin confirmar"}
            </p>
          )}
        </div>
        <dl className="franja">
          <div data-trama={prioridadDudosa(caso) || undefined}>
            <dt>Prioridad</dt>
            <dd>{palabraPrioridad(prioridad_enrutamiento)}</dd>
            <dd className="nota">{origenPrioridad(caso)}</dd>
          </div>
          <div>
            <dt>Destino decidido por</dt>
            <dd>{caso.usuario ?? "Reglas fijas"}</dd>
          </div>
        </dl>
      </header>
    </div>
  );
}

export default function CasoAbierto({
  caso, cola, aviso, impresion, alReenviar,
}: {
  caso: Caso | null;
  cola: Cola;
  aviso: Aviso | null;
  impresion: { desde: Caso | null } | null;
  alReenviar: (destino: Destino, motivo: string, usuario: string) => void;
}) {
  const [cita, setCita] = useState<string | null>(null);
  const accionAviso = useRef<HTMLAnchorElement>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!aviso) return;
    panel.current?.scrollTo({ top: 0 });
    if (window.matchMedia("(max-width: 859px)").matches) window.scrollTo(0, 0);
    accionAviso.current?.focus({ preventScroll: true });
  }, [aviso]);

  if (!caso)
    return (
      <main className="caso caso-vacio">
        <p>Elegí un caso de otra cola, o subí un documento para empezar.</p>
      </main>
    );

  const d = caso.datos_extraidos;
  const { motivo, destino, responsable_revision_autorizacion: responsable } = caso.decision_enrutamiento;
  const reglas = caso.decision_reglas;
  const citas = [
    { tema: "Prioridad", frases: d.evidencia_prioridad },
    { tema: "Acción", frases: d.evidencia_accion },
    { tema: "Autorización", frases: d.evidencia_autorizacion },
  ].filter((c) => c.frases.length > 0);

  const campos: [string, string | null][] = [
    ["Paciente", d.paciente_nombre],
    ["Identificador", d.paciente_identificador],
    ["Tipo", d.tipo_documento && tipoDe(caso)],
    ["Qué pide", d.accion_principal && ACCIONES[d.accion_principal]],
    ...(d.estudio_solicitado ? [["Estudio solicitado", d.estudio_solicitado] as [string, string]] : []),
    ...(d.medicamentos.length ? [["Medicamentos", d.medicamentos.join("; ")] as [string, string]] : []),
    ["Profesional", d.profesional_nombre && [d.profesional_nombre, d.profesional_matricula].filter(Boolean).join(", ")],
    ["Autorización", d.estado_autorizacion === "desconocida" ? null : AUTORIZACION[d.estado_autorizacion]],
  ];

  return (
    <main className="caso" ref={panel}>
      <a className="volver" href={`#/${cola}`}>
        <Icono nombre="volver" /> {cola === "todos" ? "Todos los casos" : DESTINOS[cola].corto}
      </a>

      <div role="status">
        {aviso && (
          <div className="aviso">
            <p><Icono nombre="listo" /> {aviso.texto}</p>
            <a className="boton" ref={accionAviso} href={aviso.accion.href}>{aviso.accion.texto} <Icono nombre="seguir" tamano={18} /></a>
          </div>
        )}
      </div>

      <Etiqueta caso={caso} desde={impresion ? impresion.desde : undefined} />

      <section className="motivo" aria-labelledby="titulo-motivo">
        <h3 id="titulo-motivo">{caso.usuario ? `Motivo de ${caso.usuario}` : destino === "revision_humana" ? "Qué hay que resolver" : "Por qué va ahí"}</h3>
        <Motivos frases={caso.usuario ? [motivo] : enFrases(motivo)} />
        {responsable && responsable !== destino && <p>La autorización la revisa {DESTINOS[responsable].largo}.</p>}
        {responsable === destino && <p>Esta área también revisa la autorización.</p>}
        {reglas && (
          <>
            <h3>{reglas.destino === "revision_humana" ? "Por qué dudaron las reglas" : `Por qué las reglas lo enviaron a ${DESTINOS[reglas.destino].largo}`}</h3>
            <Motivos frases={enFrases(reglas.motivo)} />
          </>
        )}
      </section>

      <div className="comparar">
        <Documento caso={caso} citas={citas} activa={cita} />
        <section className="datos" aria-labelledby="titulo-datos">
          <h3 id="titulo-datos">Lo que leyó la IA</h3>
          <dl>
            {campos.map(([nombre, valor]) => (
              <div key={nombre}>
                <dt>{nombre}</dt>
                <dd className={valor ? undefined : "falta"}>{valor || "No figura"}</dd>
              </div>
            ))}
          </dl>
          {d.motivo_sugerencia && <p className="sugerencia">La IA sugiere prioridad {d.prioridad_sugerida}: {d.motivo_sugerencia}</p>}

          {citas.length > 0 && (
            <>
              <h3>Frases en las que se apoya</h3>
              <ul className="citas">
                {citas.flatMap(({ tema, frases }) =>
                  frases.map((frase) => {
                    const hallada = caso.texto !== null && estaEnTexto(caso.texto, frase);
                    return (
                      <li key={tema + frase}>
                        <span>{tema}</span>
                        {hallada ? (
                          <button aria-pressed={cita === frase} onClick={() => setCita(cita === frase ? null : frase)}>«{frase}»</button>
                        ) : (
                          <p>«{frase}» <small>Sin verificar: comparala con la imagen</small></p>
                        )}
                      </li>
                    );
                  }),
                )}
              </ul>
            </>
          )}
        </section>
      </div>

      <Reenvio key={destino} actual={destino} alReenviar={alReenviar} />
    </main>
  );
}
