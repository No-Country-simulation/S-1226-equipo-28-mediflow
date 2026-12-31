import { useState } from "react";
import { DESTINOS, esGestionUrgente, haceCuanto, nombreDe, sinConfirmar, tipoDe, type Caso } from "../lib/casos";
import type { Cola } from "./App";
import Icono from "./Icono";

const sinTildes = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default function Lista({ cola, casos, abierto }: { cola: Cola; casos: Caso[]; abierto: string | null }) {
  const [busqueda, setBusqueda] = useState("");
  const [prioridad, setPrioridad] = useState("todas");

  const filtrados = casos.filter((c) => {
    const p = c.decision_enrutamiento.prioridad_enrutamiento ?? "sin_determinar";
    if (prioridad !== "todas" && p !== prioridad) return false;
    const donde = sinTildes([nombreDe(c), c.datos_extraidos.paciente_identificador, tipoDe(c), c.archivo].join(" "));
    return donde.includes(sinTildes(busqueda.trim()));
  });

  return (
    <section className="lista" aria-labelledby="titulo-lista">
      <h1 id="titulo-lista">{cola === "todos" ? "Todos los casos" : DESTINOS[cola].corto}</h1>
      <div className="filtros">
        <label>
          <span>Buscar</span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Paciente o tipo" />
        </label>
        <label>
          <span>Prioridad</span>
          <select value={prioridad} onChange={(e) => setPrioridad(e.target.value)}>
            <option value="todas">Todas</option>
            <option value="urgente">Urgente</option>
            <option value="rutinaria">Rutinaria</option>
            <option value="sin_determinar">Sin determinar</option>
          </select>
        </label>
      </div>

      {filtrados.length > 0 ? (
        <ul className="casos">
          {filtrados.map((c) => {
            const { destino, alerta_urgencia } = c.decision_enrutamiento;
            const nivel = destino === "urgencias" ? "urgente" : alerta_urgencia ? "posible" : esGestionUrgente(c) ? "gestion" : "comun";
            return (
              <li key={c.documento_id}>
                <a
                  className="fila"
                  data-destino={destino}
                  data-nivel={nivel}
                  href={`#/${cola}/${c.documento_id}`}
                  aria-current={c.documento_id === abierto ? "true" : undefined}
                >
                  <i aria-hidden="true" data-duda={destino === "revision_humana" || sinConfirmar(c) || undefined} />
                  <strong>{nombreDe(c)}</strong>
                  <small>{haceCuanto(c.minutos)}</small>
                  <span>
                    {tipoDe(c)}
                    {cola === "todos" && <>, {DESTINOS[destino].corto}</>}
                  </span>
                  {nivel === "posible" && (
                    <em>
                      <Icono nombre="alerta" tamano={16} /> Posible urgencia
                    </em>
                  )}
                  {nivel === "gestion" && <em>{destino === "farmacia" ? "Urgente para la entrega" : "Trámite urgente"}</em>}
                </a>
              </li>
            );
          })}
        </ul>
      ) : casos.length > 0 ? (
        <div className="vacio">
          <p>Ningún caso coincide con la búsqueda y la prioridad elegidas.</p>
          <button className="boton" onClick={() => { setBusqueda(""); setPrioridad("todas"); }}>Quitar filtros</button>
        </div>
      ) : (
        <div className="vacio">
          <p>
            {cola === "revision_humana"
              ? "No quedan casos por revisar. Cuando el sistema dude, el caso aparece acá con el motivo."
              : "No hay casos en esta cola. Los documentos que subas aparecen acá según su destino."}
          </p>
        </div>
      )}
    </section>
  );
}
