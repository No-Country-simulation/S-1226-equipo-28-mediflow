import json
from pathlib import Path

from oci.exceptions import ServiceError

from enrutador import decidir_destino, registrar_decision
from extractor import (
    aplicar_controles, extraer_preparado, generar_documento_id, preparar_documento
)
from src.storage.almacenamiento import AlmacenamientoSeguro, ErrorDeIntegridad


TIPOS_CONTENIDO = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".json": "application/json",
}


def leer_resultado(
    almacen: AlmacenamientoSeguro, documento_id: str, nombre_resultado: str
) -> dict | None:
    guardado = almacen.leer_si_existe("resultados", nombre_resultado)
    if guardado is None:
        return None

    salida = json.loads(guardado)
    if (
        not isinstance(salida, dict)
        or salida.get("documento_id") != documento_id
        or not isinstance(salida.get("datos_extraidos"), dict)
        or not isinstance(salida.get("decision_enrutamiento"), dict)
        or not isinstance(salida.get("historial_enrutamiento"), list)
    ):
        raise ErrorDeIntegridad("El resultado guardado en OCI no coincide con el caso.")
    return salida


def reevaluar(salida: dict, bloques: list[dict]) -> dict:
    """Pasa un resultado guardado por los controles y las reglas vigentes (H-07).

    No llama a Claude ni reescribe el objeto en OCI. Si la decisión cambia, la
    anterior queda en el historial.
    """
    aplicar_controles(salida["datos_extraidos"], bloques)
    decision = decidir_destino(salida["datos_extraidos"])
    if decision != salida["decision_enrutamiento"]:
        registrar_decision(salida, decision, "automatico")
    return salida


def procesar_en_oci(nombre_archivo: str, contenido: bytes) -> tuple[dict, bool]:
    origen, bloques = preparar_documento(nombre_archivo, contenido)
    documento_id = generar_documento_id(contenido)
    nombre_resultado = f"{documento_id}.json"
    almacen = AlmacenamientoSeguro.desde_entorno()
    almacen.verificar_bucket_privado()

    guardado = leer_resultado(almacen, documento_id, nombre_resultado)
    if guardado is not None:
        return reevaluar(guardado, bloques), True

    extension = Path(nombre_archivo).suffix.lower()
    nombre_original = f"{documento_id}{extension}"
    ruta_original = f"entrada/{nombre_original}"
    try:
        almacen.subir(
            "entrada", nombre_original, contenido, TIPOS_CONTENIDO[extension],
            solo_crear=True,
        )
    except ServiceError as error:
        if error.status != 412:
            raise
        almacen.descargar_y_verificar(ruta_original, documento_id.removeprefix("mf-"))

    salida = extraer_preparado(documento_id, origen, bloques)
    registrar_decision(salida, decidir_destino(salida["datos_extraidos"]), "automatico")
    salida["almacenamiento_oci"] = {
        "original": ruta_original,
        "resultado": f"resultados/{nombre_resultado}",
    }

    datos = json.dumps(salida, ensure_ascii=False).encode("utf-8")
    try:
        almacen.subir("resultados", nombre_resultado, datos, solo_crear=True)
    except ServiceError as error:
        if error.status != 412:
            raise
        guardado = leer_resultado(almacen, documento_id, nombre_resultado)
        if guardado is None:
            raise
        # Esta solicitud ya llamó al extractor. La extracción persistida es la canónica.
        return reevaluar(guardado, bloques), False

    return salida, False
