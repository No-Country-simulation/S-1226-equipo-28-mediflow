"""Genera los casos ficticios de la interfaz con las reglas reales de enrutamiento.

Uso, desde la raíz del repo:  python web/scripts/generar_casos.py

Los datos extraídos son inventados y simulan la salida de la IA. El destino, el
motivo y la alerta los calcula demo/enrutador.py, así la interfaz nunca muestra
una decisión que el sistema no tomaría.
"""

import json
import sys
from hashlib import sha256
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "demo"))

from enrutador import decidir_destino  # noqa: E402

SALIDA = RAIZ / "web" / "src" / "lib" / "casos.json"


def datos(**cambios) -> dict:
    base = {
        "tipo_documento": None, "accion_principal": None, "evidencia_accion": [],
        "acciones_multiples": False, "incidencias_criticas": [],
        "paciente_nombre": None, "paciente_identificador": None,
        "profesional_nombre": None, "profesional_matricula": None,
        "estudio_solicitado": None, "medicamentos": [],
        "prioridad_documentada": None, "estado_prioridad_documentada": "ausente",
        "prioridad_sugerida": None, "evidencia_prioridad": [], "motivo_sugerencia": None,
        "alcance_urgencia": None, "requiere_autorizacion": "desconocido",
        "estado_autorizacion": "desconocida", "evidencia_autorizacion": [],
    }
    base.update(cambios)
    return base


# (archivo, minutos desde el ingreso, texto o None si es imagen, datos, cola inicial)
CASOS = [
    ("informe_tomografia_demo.pdf", 4,
     "Informe de tomografía de tórax.\nPaciente: Paciente Demo Uno.\nHistoria clínica: DEMO-0001.\n"
     "Hallazgo: tromboembolismo pulmonar agudo bilateral.\n"
     "Recomendación: valoración clínica urgente en guardia, de inmediato.\nInforma: Dra. Demo Rivas, MP 00001.",
     datos(tipo_documento="informe_imagenes", accion_principal="documentar_atencion",
           evidencia_accion=["Informe de tomografía de tórax"], paciente_nombre="Paciente Demo Uno",
           paciente_identificador="DEMO-0001", profesional_nombre="Dra. Demo Rivas", profesional_matricula="MP 00001",
           prioridad_documentada="urgente", estado_prioridad_documentada="documentada",
           evidencia_prioridad=["valoración clínica urgente en guardia, de inmediato"], alcance_urgencia="clinica"), True),
    ("orden_camila_demo.png", 12, None,
     datos(tipo_documento="orden_procedimiento", accion_principal="gestionar_orden",
           evidencia_accion=["Estudio solicitado: ecografía abdominal"], paciente_nombre="Camila Demo",
           estudio_solicitado="Ecografía abdominal"), True),
    ("epicrisis_demo.pdf", 20,
     "Epicrisis.\nPaciente: (dato ilegible).\nMotivo de internación: sepsis de foco urinario.\n"
     "Evolución: egreso con tratamiento por vía oral.\nControl por consultorio externo.",
     datos(tipo_documento="epicrisis", accion_principal="documentar_atencion", evidencia_accion=["Epicrisis"],
           alcance_urgencia="indeterminada",
           incidencias_criticas=["El nombre del paciente es ilegible.",
                                 "El texto menciona un hallazgo crítico (sepsis) y la extracción no lo marcó como urgente."]), True),
    ("receta_demo.json", 26,
     "Receta médica.\nPaciente: Paciente Demo Dos. Historia clínica: DEMO-0002.\n"
     "Medicamento: Medicamento Demo A, 500 mg, 14 comprimidos.\nDispensar de inmediato.\nDr. Demo Paz, MP 00002.",
     datos(tipo_documento="receta_medica", accion_principal="dispensar_medicamento",
           evidencia_accion=["Receta médica", "Medicamento Demo A, 500 mg, 14 comprimidos"],
           paciente_nombre="Paciente Demo Dos", paciente_identificador="DEMO-0002",
           profesional_nombre="Dr. Demo Paz", profesional_matricula="MP 00002",
           medicamentos=["Medicamento Demo A, 500 mg"], prioridad_documentada="urgente",
           estado_prioridad_documentada="documentada", evidencia_prioridad=["Dispensar de inmediato"],
           alcance_urgencia="gestion"), True),
    ("orden_ecocardiograma_demo.json", 33,
     "Orden de procedimiento.\nPaciente: Paciente Demo Cinco. Historia clínica: DEMO-0005.\n"
     "Estudio solicitado: ecocardiograma.\nPrioridad: rutinaria.\nObservaciones: realizar de inmediato.",
     datos(tipo_documento="orden_procedimiento", accion_principal="gestionar_orden",
           evidencia_accion=["Estudio solicitado: ecocardiograma"], paciente_nombre="Paciente Demo Cinco",
           paciente_identificador="DEMO-0005", estudio_solicitado="Ecocardiograma",
           estado_prioridad_documentada="contradictoria",
           evidencia_prioridad=["Prioridad: rutinaria", "realizar de inmediato"], alcance_urgencia="clinica"), True),
    ("solicitud_resonancia_demo.pdf", 41,
     "Solicitud de estudio complementario.\nPaciente: Paciente Demo Tres. Historia clínica: DEMO-0003.\n"
     "Estudio solicitado: resonancia de rodilla derecha.\nPrioridad: rutinaria, dentro de los 30 días.\n"
     "Autorización: en trámite.",
     datos(tipo_documento="solicitud_estudio_complementario", accion_principal="gestionar_orden",
           evidencia_accion=["Estudio solicitado: resonancia de rodilla derecha"],
           paciente_nombre="Paciente Demo Tres", paciente_identificador="DEMO-0003",
           estudio_solicitado="Resonancia de rodilla derecha", prioridad_documentada="rutinaria",
           estado_prioridad_documentada="documentada",
           evidencia_prioridad=["Prioridad: rutinaria, dentro de los 30 días"], requiere_autorizacion="si",
           estado_autorizacion="pendiente", evidencia_autorizacion=["Autorización: en trámite"]), True),
    ("laboratorio_demo.json", 64,
     "Informe de laboratorio.\nPaciente: Paciente Demo Cuatro. Historia clínica: DEMO-0004.\n"
     "Hemograma completo: valores dentro del rango de referencia.",
     datos(tipo_documento="informe_laboratorio", accion_principal="documentar_atencion",
           evidencia_accion=["Informe de laboratorio"], paciente_nombre="Paciente Demo Cuatro",
           paciente_identificador="DEMO-0004"), True),
    ("informe_guardia_demo.pdf", 0,
     "Informe de radiografía de tórax.\nPaciente: Paciente Demo Seis.\nHistoria clínica: DEMO-0006.\n"
     "Hallazgo: neumotórax izquierdo.\nSe recomienda evaluación urgente en guardia.",
     datos(tipo_documento="informe_imagenes", accion_principal="documentar_atencion",
           evidencia_accion=["Informe de radiografía de tórax"], paciente_nombre="Paciente Demo Seis",
           paciente_identificador="DEMO-0006", prioridad_documentada="urgente",
           estado_prioridad_documentada="documentada",
           evidencia_prioridad=["Se recomienda evaluación urgente en guardia"], alcance_urgencia="clinica"), False),
    ("orden_control_demo.json", 0,
     "Orden de procedimiento.\nPaciente: Paciente Demo Siete. Historia clínica: DEMO-0007.\n"
     "Estudio solicitado: ecografía de control.\nControl anual, sin síntomas.",
     datos(tipo_documento="orden_procedimiento", accion_principal="gestionar_orden",
           evidencia_accion=["Estudio solicitado: ecografía de control"], paciente_nombre="Paciente Demo Siete",
           paciente_identificador="DEMO-0007", estudio_solicitado="Ecografía de control",
           prioridad_sugerida="rutinaria", evidencia_prioridad=["Control anual, sin síntomas"],
           motivo_sugerencia="Es un control anual y el documento aclara que no hay síntomas."), False),
]


def main() -> None:
    casos = []
    for archivo, minutos, texto, extraido, en_cola in CASOS:
        casos.append({
            "documento_id": "mf-" + sha256(f"{archivo}\n{texto}".encode()).hexdigest(),
            "archivo": archivo, "minutos": minutos, "texto": texto, "en_cola": en_cola,
            "datos_extraidos": extraido, "decision_enrutamiento": decidir_destino(extraido),
        })
    SALIDA.write_text(json.dumps(casos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for caso in casos:
        d = caso["decision_enrutamiento"]
        print(f"{caso['archivo']:34} {d['destino']:16} alerta={d['alerta_urgencia']!s:5} {d['motivo']}")


if __name__ == "__main__":
    main()
