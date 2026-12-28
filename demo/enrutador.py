import re
from datetime import datetime, timezone


DESTINOS = {
    "urgencias": "Cola de Urgencias Médicas",
    "autorizaciones": "Auditoría de Autorizaciones",
    "farmacia": "Farmacia Hospitalaria",
    "historia_clinica": "Historia Clínica Electrónica",
    "revision_humana": "Revisión Humana",
}

ACCIONES_POR_TIPO = {
    "receta_medica": "dispensar_medicamento",
    "orden_procedimiento": "gestionar_orden",
    "solicitud_estudio_complementario": "gestionar_orden",
    "documento_autorizacion": "verificar_autorizacion",
    "informe_medico": "documentar_atencion",
    "informe_imagenes": "documentar_atencion",
    "informe_laboratorio": "documentar_atencion",
    "reporte_quirurgico": "documentar_atencion",
    "epicrisis": "documentar_atencion",
    "certificado_medico": "documentar_atencion",
}

RUTAS = {
    "dispensar_medicamento": ("farmacia", "Receta activa para dispensar medicamentos."),
    "gestionar_orden": ("autorizaciones", "Orden o solicitud para gestión programable."),
    "verificar_autorizacion": ("autorizaciones", "Documento para verificar la autorización."),
    "documentar_atencion": ("historia_clinica", "Documento para incorporar al expediente."),
}


def texto_seguro(texto: str) -> str:
    """Quita enlaces y direcciones web del texto que escribe la IA (H-05, PB-12)."""
    texto = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", texto)
    return re.sub(r"(?i)\b(?:https?://|www\.)\S+", "[enlace quitado]", texto)


def construir_decision(
    datos: dict, destino: str, prioridad: str | None, motivo: str, alerta: bool
) -> dict:
    responsable = None
    if (
        destino in {"autorizaciones", "farmacia"}
        and datos.get("estado_autorizacion") not in {"autorizada", "no_aplica"}
    ):
        responsable = destino

    return {
        "destino": destino,
        "prioridad_enrutamiento": prioridad,
        "motivo": motivo,
        "alerta_urgencia": alerta,
        "responsable_revision_autorizacion": responsable,
    }


def decidir_destino(datos: dict) -> dict:
    tipo = datos.get("tipo_documento")
    accion = datos.get("accion_principal")
    orden_anterior = tipo == "orden_procedimiento" and "accion_principal" not in datos
    if orden_anterior:
        accion = "gestionar_orden"

    documentada = datos.get("prioridad_documentada")
    sugerida = datos.get("prioridad_sugerida")
    estado = datos.get("estado_prioridad_documentada")
    alcance = datos.get("alcance_urgencia")
    prioridad = documentada or sugerida
    escala_clinica = documentada == "urgente" and alcance == "clinica"
    alerta = alcance in {"clinica", "indeterminada"} or (
        prioridad == "urgente" and alcance != "gestion"
    )
    if alerta:
        prioridad = "urgente"

    motivos = [texto_seguro(m) for m in datos.get("incidencias_criticas", [])]

    if datos.get("acciones_multiples"):
        motivos.append("Hay gestiones independientes en un mismo archivo.")

    if tipo not in ACCIONES_POR_TIPO:
        motivos.append("El tipo de documento requiere confirmación.")
    elif accion != ACCIONES_POR_TIPO[tipo]:
        motivos.append("La acción principal requiere confirmación para ese tipo de documento.")
    elif not orden_anterior and not any(
        frase.strip() for frase in datos.get("evidencia_accion", [])
    ):
        motivos.append("Falta evidencia de la acción principal.")

    nombre = (datos.get("paciente_nombre") or "").strip()
    identificador = (datos.get("paciente_identificador") or "").strip()
    if not (nombre or identificador):
        motivos.append("Faltan datos para identificar al paciente.")

    if accion == "gestionar_orden":
        if not (datos.get("estudio_solicitado") or "").strip():
            motivos.append("Falta el estudio o procedimiento solicitado.")
        if prioridad is None and estado == "ausente":
            motivos.append("La orden no indica una prioridad ni aporta evidencia para sugerirla.")

    if accion == "dispensar_medicamento" and not any(
        medicamento.strip() for medicamento in datos.get("medicamentos", [])
    ):
        motivos.append("Falta identificar el medicamento que se pide dispensar.")

    if accion == "documentar_atencion" and not escala_clinica and not identificador:
        motivos.append("Falta el identificador del paciente para vincular el expediente.")

    if estado == "ilegible":
        motivos.append("La indicación de prioridad es ilegible.")
    elif estado == "contradictoria":
        motivos.append("El documento contiene prioridades contradictorias.")

    if sugerida == "urgente":
        motivos.append("La urgencia sugerida requiere confirmación.")
    elif alerta and not escala_clinica and estado != "contradictoria":
        motivos.append("El alcance clínico de la urgencia requiere confirmación.")

    if motivos:
        return construir_decision(
            datos, "revision_humana", prioridad, " ".join(dict.fromkeys(motivos)), alerta
        )

    if escala_clinica:
        return construir_decision(
            datos, "urgencias", "urgente", "Actuación clínica inmediata documentada.", True
        )

    destino, motivo = RUTAS[accion]
    return construir_decision(datos, destino, prioridad, motivo, False)


def registrar_decision(
    salida: dict, decision: dict, origen: str, usuario: str | None = None
) -> None:
    anterior = salida.get("decision_enrutamiento")
    salida.setdefault("historial_enrutamiento", []).append(
        {
            "fecha": datetime.now(timezone.utc).isoformat(),
            "origen": origen,
            "usuario": usuario if origen == "manual" else "sistema",
            "destino_anterior": anterior["destino"] if anterior else None,
            **decision,
        }
    )
    salida["decision_enrutamiento"] = decision


def reenviar(salida: dict, destino: str, motivo: str, usuario: str = "") -> None:
    actual = salida["decision_enrutamiento"]
    if destino not in DESTINOS or destino == actual["destino"]:
        raise ValueError("Selecciona un destino distinto y válido.")
    if not motivo.strip():
        raise ValueError("Escribe el motivo del reenvío.")
    if not (usuario or "").strip():  # H-06: cada cambio humano tiene responsable
        raise ValueError("Indica quién hace el reenvío.")

    decision = construir_decision(
        salida["datos_extraidos"],
        destino,
        "urgente" if destino == "urgencias" else actual["prioridad_enrutamiento"],
        motivo.strip(),
        destino == "urgencias" or actual["alerta_urgencia"],
    )
    registrar_decision(salida, decision, "manual", usuario.strip())


CAMPOS_AUDITORIA = ("fecha", "origen", "usuario", "destino_anterior", "destino",
                    "prioridad_enrutamiento", "alerta_urgencia")


def evento_auditoria(salida: dict) -> dict:
    """Registro de la última decisión sin datos del paciente (PB-12).

    Solo lleva el identificador técnico del documento (hash), el tipo y la
    decisión. Nunca nombre, identificador, profesional, medicamentos ni motivo
    (el motivo puede citar texto del documento).
    """
    ultimo = salida["historial_enrutamiento"][-1]
    return {
        "documento_id": salida.get("documento_id"),
        "tipo_documento": salida["datos_extraidos"].get("tipo_documento"),
        **{campo: ultimo.get(campo) for campo in CAMPOS_AUDITORIA},
    }