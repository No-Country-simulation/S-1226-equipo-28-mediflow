import streamlit as st
from anthropic import APIError

st.set_page_config(page_title="MediFlow")
st.title("MediFlow")
st.write("Sube una orden ficticia para extraer sus datos.")

try:
    clave = st.secrets["CLAUDE_API_KEY"]
except (FileNotFoundError, KeyError):
    st.error("Agrega CLAUDE_API_KEY en .streamlit/secrets.toml.")
    st.stop()

if not clave.strip() or clave == "pega_aqui_tu_clave":
    st.error("Configura tu clave de Claude en .streamlit/secrets.toml.")
    st.stop()

from extractor import extraer_archivo

archivo = st.file_uploader("Documento", type=["pdf", "png", "jpg", "jpeg", "json"])

if archivo is not None and st.button("Procesar documento", type="primary"):
    try:
        with st.spinner("Extrayendo datos con Claude…"):
            salida = extraer_archivo(archivo.name, archivo.getvalue())
    except (ValueError, RuntimeError) as error:
        st.error(str(error))
    except APIError as error:
        st.error(f"Falló la llamada a Claude ({type(error).__name__}).")
    else:
        st.success("Extracción completada")
        st.json(salida)