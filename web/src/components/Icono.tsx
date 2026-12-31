const TRAZOS = {
  subir: "M12 16V4m-5 5 5-5 5 5M4 20h16",
  volver: "M20 12H4m6-6-6 6 6 6",
  seguir: "M4 12h16m-6-6 6 6-6 6",
  alerta: "M12 4 2.5 20h19L12 4Zm0 6v4.5m0 2.6v.1",
  listo: "m4 12.5 5.5 5.5L20 6.5",
} as const;

export default function Icono({ nombre, tamano = 20 }: { nombre: keyof typeof TRAZOS; tamano?: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
