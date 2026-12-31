import crudos from "./casos.json";

export type Destino = "urgencias" | "revision_humana" | "farmacia" | "autorizaciones" | "historia_clinica";
export type Prioridad = "rutinaria" | "urgente";

/** Contrato de demo/extractor.py (DatosExtraidos). */
export interface DatosExtraidos {
  tipo_documento: string | null;
  accion_principal: string | null;
  evidencia_accion: string[];
  incidencias_criticas: string[];
  paciente_nombre: string | null;
  paciente_identificador: string | null;
  profesional_nombre: string | null;
  profesional_matricula: string | null;
  estudio_solicitado: string | null;
  medicamentos: string[];
  prioridad_documentada: Prioridad | null;
  estado_prioridad_documentada: "documentada" | "ausente" | "ilegible" | "contradictoria";
  prioridad_sugerida: Prioridad | null;
  evidencia_prioridad: string[];
  motivo_sugerencia: string | null;
  alcance_urgencia: "clinica" | "gestion" | "indeterminada" | null;
  requiere_autorizacion: "si" | "no" | "desconocido";
  estado_autorizacion: "autorizada" | "pendiente" | "rechazada" | "desconocida" | "no_aplica";
  evidencia_autorizacion: string[];
}

/** Contrato de demo/enrutador.py (construir_decision). */
export interface Decision {
  destino: Destino;
  prioridad_enrutamiento: Prioridad | null;
  motivo: string;
  alerta_urgencia: boolean;
  responsable_revision_autorizacion: Destino | null;
}

export interface Caso {
  documento_id: string;
  archivo: string;
  minutos: number;
  texto: string | null;
  en_cola: boolean;
  datos_extraidos: DatosExtraidos;
  decision_enrutamiento: Decision;
  /** Quién reenvió el caso. Sin valor, decidieron las reglas. */
  usuario?: string;
  /** Decisión original de las reglas, para no perder sus motivos al reenviar. */
  decision_reglas?: Decision;
}

export const CASOS = crudos as unknown as Caso[];

export const DESTINOS: Record<Destino, { corto: string; largo: string }> = {
  urgencias: { corto: "Urgencias", largo: "Urgencias Médicas" },
  revision_humana: { corto: "Revisión Humana", largo: "Revisión Humana" },
  farmacia: { corto: "Farmacia", largo: "Farmacia Hospitalaria" },
  autorizaciones: { corto: "Autorizaciones", largo: "Auditoría de Autorizaciones" },
  historia_clinica: { corto: "Historia Clínica", largo: "Historia Clínica Electrónica" },
};
export const CLAVES = Object.keys(DESTINOS) as Destino[];

export const TIPOS: Record<string, string> = {
  receta_medica: "Receta médica",
  orden_procedimiento: "Orden de procedimiento",
  solicitud_estudio_complementario: "Solicitud de estudio",
  documento_autorizacion: "Autorización",
  informe_medico: "Informe médico",
  informe_imagenes: "Informe de imágenes",
  informe_laboratorio: "Informe de laboratorio",
  reporte_quirurgico: "Reporte quirúrgico",
  epicrisis: "Epicrisis",
  certificado_medico: "Certificado médico",
};
export const ACCIONES: Record<string, string> = {
  dispensar_medicamento: "Entregar medicamentos",
  gestionar_orden: "Gestionar la orden",
  verificar_autorizacion: "Verificar la autorización",
  documentar_atencion: "Incorporar a la historia clínica",
};
export const AUTORIZACION: Record<string, string> = {
  autorizada: "Autorizada",
  pendiente: "Pendiente",
  rechazada: "Rechazada",
  desconocida: "Sin datos",
  no_aplica: "No la necesita",
};

export const nombreDe = (c: Caso) => c.datos_extraidos.paciente_nombre ?? "Paciente sin identificar";
export const tipoDe = (c: Caso) => TIPOS[c.datos_extraidos.tipo_documento ?? ""] ?? "Tipo sin determinar";
export const palabraPrioridad = (p: Prioridad | null) =>
  p === "urgente" ? "Urgente" : p === "rutinaria" ? "Rutinaria" : "Sin determinar";

export function haceCuanto(minutos: number): string {
  if (minutos < 1) return "Recién";
  if (minutos < 60) return `Hace ${minutos} min`;
  return `Hace ${Math.floor(minutos / 60)} h`;
}

/** Prioridad urgente sin alerta clínica: por ejemplo, una receta para entregar ya. */
export const esGestionUrgente = (c: Caso) =>
  c.decision_enrutamiento.prioridad_enrutamiento === "urgente" && !c.decision_enrutamiento.alerta_urgencia;

/** Hay una posible urgencia que nadie confirmó: la etiqueta lleva trama. */
export const sinConfirmar = (c: Caso) =>
  c.decision_enrutamiento.alerta_urgencia && c.decision_enrutamiento.destino !== "urgencias";

/** Urgencias, posibles urgencias, gestiones urgentes y el resto. En cada grupo, lo más nuevo arriba. */
export const ordenar = (a: Caso, b: Caso) => {
  const peso = (c: Caso) =>
    c.decision_enrutamiento.destino === "urgencias" ? 0 : sinConfirmar(c) ? 1 : esGestionUrgente(c) ? 2 : 3;
  return peso(a) - peso(b) || a.minutos - b.minutos;
};

/** Mismas reglas que reenviar() en demo/enrutador.py. */
export function reenviar(caso: Caso, destino: Destino, motivo: string, usuario: string): Caso {
  const actual = caso.decision_enrutamiento;
  const autorizacion = caso.datos_extraidos.estado_autorizacion;
  const revisa =
    (destino === "autorizaciones" || destino === "farmacia") &&
    autorizacion !== "autorizada" &&
    autorizacion !== "no_aplica";
  return {
    ...caso,
    usuario: usuario.trim(),
    decision_reglas: caso.decision_reglas ?? actual,
    decision_enrutamiento: {
      destino,
      prioridad_enrutamiento: destino === "urgencias" ? "urgente" : actual.prioridad_enrutamiento,
      motivo: motivo.trim(),
      alerta_urgencia: destino === "urgencias" || actual.alerta_urgencia,
      responsable_revision_autorizacion: revisa ? destino : null,
    },
  };
}
