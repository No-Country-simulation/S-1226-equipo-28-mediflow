import { useEffect, useRef, type ReactNode } from "react";
import type { Caso } from "../lib/casos";

const posicion = (texto: string, frase: string) => texto.toLocaleLowerCase("es").indexOf(frase.toLocaleLowerCase("es"));
export const estaEnTexto = (texto: string, frase: string) => posicion(texto, frase) >= 0;

export default function Documento({
  caso, citas, activa,
}: {
  caso: Caso;
  citas: { frases: string[] }[];
  activa: string | null;
}) {
  const marca = useRef<HTMLElement>(null);

  useEffect(() => {
    if (activa) marca.current?.scrollIntoView({ block: "nearest" });
  }, [activa]);

  let cuerpo: ReactNode;
  if (caso.texto === null) {
    cuerpo = (
      <>
        <img src={`/${caso.archivo}`} width={520} height={180} alt="Orden de procedimiento. Paciente: Camila Demo. Estudio solicitado: ecografía abdominal." />
        <p className="limite">Es una imagen: el sistema no puede comprobar las frases que citó la IA. Comparalas a ojo.</p>
      </>
    );
  } else {
    const texto = caso.texto;
    const tramos = citas
      .flatMap((c) => c.frases)
      .map((frase) => ({ frase, inicio: posicion(texto, frase) }))
      .filter((t) => t.inicio >= 0)
      .sort((a, b) => a.inicio - b.inicio);
    const partes: ReactNode[] = [];
    let desde = 0;
    for (const { frase, inicio } of tramos) {
      if (inicio < desde) continue;
      const fin = inicio + frase.length;
      partes.push(
        texto.slice(desde, inicio),
        <mark key={inicio} ref={activa === frase ? marca : undefined} data-activa={activa === frase || undefined}>{texto.slice(inicio, fin)}</mark>,
      );
      desde = fin;
    }
    partes.push(texto.slice(desde));
    cuerpo = <p className="texto">{partes}</p>;
  }

  return (
    <section className="documento" aria-labelledby="titulo-documento">
      <h3 id="titulo-documento">Documento</h3>
      <p className="archivo">{caso.archivo}</p>
      {cuerpo}
    </section>
  );
}
