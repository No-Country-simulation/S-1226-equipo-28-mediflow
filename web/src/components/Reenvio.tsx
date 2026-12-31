import { useEffect, useRef, useState, type SubmitEvent } from "react";
import Icono from "./Icono";
import { CLAVES, DESTINOS, type Destino } from "../lib/casos";

type Errores = Partial<Record<"destino" | "motivo" | "usuario", string>>;

export default function Reenvio({
  actual, alReenviar,
}: {
  actual: Destino;
  alReenviar: (destino: Destino, motivo: string, usuario: string) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [destino, setDestino] = useState<Destino | null>(null);
  const [motivo, setMotivo] = useState("");
  const [usuario, setUsuario] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const formulario = useRef<HTMLFormElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const duda = actual === "revision_humana";

  useEffect(() => {
    if (!abierto) return;
    formulario.current?.querySelector<HTMLInputElement>("input[type=radio]")?.focus({ preventScroll: true });
    formulario.current?.scrollIntoView({ block: "nearest" });
  }, [abierto]);

  function enviar(e: SubmitEvent) {
    e.preventDefault();
    const nuevos: Errores = {};
    if (!destino) nuevos.destino = "Elegí a qué área va el caso.";
    if (!motivo.trim()) nuevos.motivo = "Escribí el motivo. Lo va a leer el área que recibe el caso.";
    if (!usuario.trim()) nuevos.usuario = "Escribí tu nombre. Queda como responsable del cambio.";
    setErrores(nuevos);
    const primero = Object.keys(nuevos)[0];
    if (primero) formulario.current?.querySelector<HTMLElement>(`[name=${primero}]`)?.focus();
    else alReenviar(destino!, motivo, usuario);
  }

  if (!abierto)
    return (
      <footer className="reenvio-cerrado">
        <p>{duda ? "Compará el documento con los datos y decidí a dónde va." : "¿No corresponde a esta área?"}</p>
        <button ref={boton} className={duda ? "boton boton-tinta" : "boton"} onClick={() => setAbierto(true)}>
          {duda ? "Decidir el destino" : "Reenviar a otra área"}
        </button>
      </footer>
    );

  const error = (campo: keyof Errores) =>
    errores[campo] && <p className="error" id={`error-${campo}`}><Icono nombre="alerta" tamano={18} /> {errores[campo]}</p>;

  return (
    <form className="reenvio" ref={formulario} onSubmit={enviar} noValidate>
      <h3>{duda ? "Decidir el destino" : "Reenviar a otra área"}</h3>
      <fieldset aria-describedby={errores.destino ? "error-destino" : undefined}>
        <legend>Nuevo destino</legend>
        <div className="opciones" data-invalido={!!errores.destino || undefined}>
          {CLAVES.filter((c) => c !== actual).map((clave) => (
            <label key={clave} data-destino={clave}>
              <input type="radio" name="destino" value={clave} checked={destino === clave} onChange={() => setDestino(clave)} />
              <i aria-hidden="true" />
              {DESTINOS[clave].largo}
            </label>
          ))}
        </div>
        {error("destino")}
      </fieldset>
      <label className="campo">
        <span>Motivo</span>
        <textarea name="motivo" rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} aria-invalid={!!errores.motivo} aria-describedby={errores.motivo ? "error-motivo" : undefined} />
        {error("motivo")}
      </label>
      <label className="campo campo-corto">
        <span>Tu nombre</span>
        <input name="usuario" autoComplete="name" value={usuario} onChange={(e) => setUsuario(e.target.value)} aria-invalid={!!errores.usuario} aria-describedby={errores.usuario ? "error-usuario" : undefined} />
        {error("usuario")}
      </label>
      <div className="acciones">
        <button className="boton boton-tinta" type="submit">Registrar el cambio</button>
        <button className="boton boton-liso" type="button" onClick={() => { setAbierto(false); setErrores({}); requestAnimationFrame(() => boton.current?.focus()); }}>Cancelar</button>
      </div>
    </form>
  );
}
