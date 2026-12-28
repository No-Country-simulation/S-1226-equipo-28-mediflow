import json
import logging

import streamlit as st
from anthropic import APIError
from oci.exceptions import RequestException, ServiceError
from pydantic import ValidationError

from enrutador import DESTINOS, evento_auditoria, reenviar

registro = logging.getLogger("mediflow.auditoria")
from integracion_oci import procesar_en_oci
from src.storage.almacenamiento import ErrorDeSeguridad


st.set_page_config(page_title="MediFlow")
st.title("MediFlow")
st.write("Sube un documento ficticio para extraer los datos y simular su envío.")


def limpiar_resultado() -> None:
    st.session_state.pop("resultado", None)
    st.session_state.pop("recuperado_de_oci", None)


try:
    clave = st.secrets["CLAUDE_API_KEY"]
except (FileNotFoundError, KeyError):
    st.error("Agrega CLAUDE_API_KEY en .streamlit/secrets.toml.")
    st.stop()

if not isinstance(clave, str) or clave.strip() in {"", "pega_aqui_tu_clave"}:
    st.error("Configura tu clave de Claude en .streamlit/secrets.toml.")
    st.stop()

archivo = st.file_uploader(
    "Documento",
    type=["pdf", "png", "jpg", "jpeg", "json"],
    on_change=limpiar_resultado,
)

procesar = st.button("Procesar documento", type="primary", disabled=archivo is None)
if procesar and archivo is not None:
    limpiar_resultado()
    try:
        with st.spinner("Consultando OCI y procesando el documento…"):
            salida, recuperado = procesar_en_oci(archivo.name, archivo.getvalue())

    except ValidationError:
        st.error("La extracción de Claude no cumple el contrato de MediFlow.")
    except APIError as error:
        st.error(f"Falló la llamada a Claude ({type(error).__name__}).")
    except ServiceError as error:
        st.error(f"OCI devolvió HTTP {error.status} ({error.code}).")
    except RequestException:
        st.error("No se pudo conectar con OCI.")
    except (ValueError, RuntimeError, ErrorDeSeguridad) as error:
        st.error(str(error))
    else:
        st.session_state["resultado"] = salida
        st.session_state["recuperado_de_oci"] = recuperado


salida = st.session_state.get("resultado")
if salida is not None:
    decision = salida["decision_enrutamiento"]
    destino = decision["destino"]
    datos = salida["datos_extraidos"]

    if st.session_state.get("recuperado_de_oci"):
        st.success("Resultado recuperado de OCI. Claude no fue llamado.")
    else:
        st.success("Original y resultado guardados en OCI.")

    st.subheader(DESTINOS[destino])
    st.text(decision["motivo"])  # texto plano: no interpreta enlaces (H-05)

    prioridad = decision["prioridad_enrutamiento"]
    st.write(f"**Prioridad de la cola** · {prioridad or 'sin determinar'}")
    if decision["alerta_urgencia"]:
        st.warning("Alerta de posible urgencia clínica.")

    estado = datos["estado_autorizacion"].replace("_", " ")
    st.write(f"**Estado de autorización** · {estado}")

    responsable = decision["responsable_revision_autorizacion"]
    if responsable:
        st.write(f"Revisión de autorización a cargo de {DESTINOS[responsable]}.")

    st.json(salida)

    numero_eventos = len(salida["historial_enrutamiento"])
    with st.form(key=f"reenviar_{salida['documento_id']}_{numero_eventos}"):
        opciones = [codigo for codigo in DESTINOS if codigo != destino]
        nuevo_destino = st.selectbox(
            "Reenviar a", opciones, format_func=DESTINOS.__getitem__, index=None
        )
        motivo = st.text_area("Motivo del reenvío")
        usuario = st.text_input("Quién hace el reenvío")
        enviado = st.form_submit_button("Registrar reenvío")

    if enviado:
        if nuevo_destino is None:
            st.error("Selecciona el nuevo destino.")
        else:
            try:
                reenviar(salida, nuevo_destino, motivo, usuario)
                registro.info(json.dumps(evento_auditoria(salida), ensure_ascii=False))
            except ValueError as error:
                st.error(str(error))
            else:
                st.rerun()