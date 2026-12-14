"""Pruebas de los controles de seguridad del almacenamiento (sin credenciales de OCI).

Se usa un cliente falso que imita al de OCI, así cualquiera del equipo puede correrlas.
Correr con:  python -m pytest -q
"""

import json
import logging
from types import SimpleNamespace

import pytest

from src.storage import (
    AlmacenamientoSeguro,
    ErrorDeIntegridad,
    ErrorDeSeguridad,
    construir_nombre_objeto,
    huella_sha256,
)
from src.storage import almacenamiento as modulo

DATOS = json.dumps({"documento_id": "DOC-PRUEBA-0001", "paciente": "Paciente Ficticio Uno"}).encode()


class ClienteFalso:
    """Imita las llamadas de oci.object_storage.ObjectStorageClient que usamos."""

    def __init__(self, acceso_publico="NoPublicAccess"):
        self.objetos = {}
        self.acceso_publico = acceso_publico
        self.enlaces = []

    def get_bucket(self, espacio, bucket):
        return SimpleNamespace(data=SimpleNamespace(public_access_type=self.acceso_publico))

    def put_object(self, espacio, bucket, nombre, datos, **kwargs):
        self.objetos[nombre] = datos

    def get_object(self, espacio, bucket, nombre):
        return SimpleNamespace(data=SimpleNamespace(content=self.objetos[nombre]))

    def create_preauthenticated_request(self, espacio, bucket, detalles):
        self.enlaces.append(detalles)
        return SimpleNamespace(data=SimpleNamespace(access_uri="/p/token-secreto/n/ns/b/bk/o/x"))


@pytest.fixture(autouse=True)
def sin_sdk_de_oci(monkeypatch):
    """Las pruebas no dependen del SDK de OCI: reemplazamos el modelo por uno simple."""
    monkeypatch.setattr(modulo, "_crear_detalles_enlace", lambda **campos: SimpleNamespace(**campos))


@pytest.fixture
def cliente():
    return ClienteFalso()


@pytest.fixture
def almacen(cliente):
    return AlmacenamientoSeguro(cliente, "ns", "mediflow-docs", "sa-saopaulo-1")


# Criterios 1 y 2: subir, descargar y verificar la huella
def test_subida_y_descarga_conservan_la_integridad(almacen):
    subida = almacen.subir("resultados", "prueba.json", DATOS)
    assert subida.nombre_objeto == "resultados/prueba.json"
    assert subida.sha256 == huella_sha256(DATOS)
    assert almacen.descargar_y_verificar(subida.nombre_objeto, subida.sha256) == DATOS


def test_objeto_alterado_se_detecta(almacen, cliente):
    subida = almacen.subir("resultados", "prueba.json", DATOS)
    cliente.objetos[subida.nombre_objeto] = DATOS + b" alterado"
    with pytest.raises(ErrorDeIntegridad):
        almacen.descargar_y_verificar(subida.nombre_objeto, subida.sha256)


# Criterio 3: si el bucket es público, no se opera
def test_bucket_publico_bloquea_la_subida():
    cliente = ClienteFalso(acceso_publico="ObjectRead")
    almacen = AlmacenamientoSeguro(cliente, "ns", "mediflow-docs", "sa-saopaulo-1")
    with pytest.raises(ErrorDeSeguridad):
        almacen.subir("resultados", "prueba.json", DATOS)
    assert cliente.objetos == {}


# Criterio 4: el enlace vence y tiene tope
def test_enlace_temporal_es_de_solo_lectura_y_vence(almacen, cliente):
    enlace = almacen.crear_enlace_temporal("resultados/prueba.json", minutos=5)
    assert enlace.startswith("https://objectstorage.sa-saopaulo-1.oraclecloud.com/p/")
    detalles = cliente.enlaces[0]
    assert detalles.access_type == "ObjectRead"
    assert detalles.object_name == "resultados/prueba.json"
    assert detalles.time_expires is not None


@pytest.mark.parametrize("minutos", [0, 61, 1440])
def test_enlace_con_vencimiento_fuera_de_rango_se_rechaza(almacen, minutos):
    with pytest.raises(ErrorDeSeguridad):
        almacen.crear_enlace_temporal("resultados/prueba.json", minutos=minutos)


# Criterio 6: el registro guarda metadatos y nunca el contenido ni el enlace
def test_registro_sin_contenido_ni_enlace(almacen, caplog):
    caplog.set_level(logging.INFO, logger="mediflow.almacenamiento")
    subida = almacen.subir("resultados", "prueba.json", DATOS)
    almacen.descargar_y_verificar(subida.nombre_objeto, subida.sha256)
    almacen.crear_enlace_temporal(subida.nombre_objeto)
    texto = caplog.text
    assert "Paciente Ficticio Uno" not in texto
    assert "token-secreto" not in texto
    assert '"operacion": "subir"' in texto


# Controles extra: rutas manipuladas, carpetas no previstas y tamaño
@pytest.mark.parametrize("nombre", ["../secreto.json", "a/b.json", ".oculto", "", "x" * 200])
def test_nombres_manipulados_se_rechazan(nombre):
    with pytest.raises(ErrorDeSeguridad):
        construir_nombre_objeto("resultados", nombre)


def test_carpeta_no_prevista_se_rechaza():
    with pytest.raises(ErrorDeSeguridad):
        construir_nombre_objeto("publico", "prueba.json")


def test_objeto_demasiado_grande_se_rechaza(almacen, cliente, monkeypatch):
    monkeypatch.setattr(modulo, "TAMANIO_MAXIMO_BYTES", 10)
    with pytest.raises(ErrorDeSeguridad):
        almacen.subir("resultados", "prueba.json", DATOS)
    assert cliente.objetos == {}
