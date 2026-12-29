"""Almacenamiento seguro de MediFlow en OCI Object Storage.

Spec: docs/specs/oci-almacenamiento.md

Controles de seguridad que implementa este módulo:
- Confidencialidad: se niega a operar si el bucket no es privado.
- Integridad: calcula la huella SHA-256 al subir y la verifica al descargar.
- Disponibilidad: rechaza objetos que superen un tamaño máximo.
- Trazabilidad: deja un registro de cada operación con metadatos, nunca con contenido.
- Enlaces que vencen: el enlace de descarga tiene vencimiento corto y con tope.

Las credenciales viven en ~/.oci/config y la configuración en .env: nunca en el repositorio.
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

# Carpetas lógicas del bucket (pendiente de confirmar en la daily: spec, pregunta 4).
CARPETAS_PERMITIDAS = ("entrada", "resultados", "revision-humana")

TAMANIO_MAXIMO_BYTES = 10 * 1024 * 1024  # 10 MB por objeto
VENCIMIENTO_MAXIMO_MINUTOS = 60  # ningún enlace puede durar más de 1 hora
VENCIMIENTO_POR_DEFECTO_MINUTOS = 15

_NOMBRE_VALIDO = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$")

registro = logging.getLogger("mediflow.almacenamiento")


class ErrorDeSeguridad(Exception):
    """Una operación violó un control de seguridad y se bloqueó."""


class ErrorDeIntegridad(ErrorDeSeguridad):
    """El objeto descargado no coincide con la huella original."""


@dataclass(frozen=True)
class ResultadoSubida:
    nombre_objeto: str
    sha256: str
    tamanio_bytes: int


def huella_sha256(datos: bytes) -> str:
    return hashlib.sha256(datos).hexdigest()


def construir_nombre_objeto(carpeta: str, nombre: str) -> str:
    """Arma la ruta del objeto y bloquea carpetas no previstas y rutas manipuladas."""
    if carpeta not in CARPETAS_PERMITIDAS:
        raise ErrorDeSeguridad(f"Carpeta no permitida: {carpeta!r}")
    if not _NOMBRE_VALIDO.match(nombre) or ".." in nombre:
        raise ErrorDeSeguridad("Nombre de objeto inválido")
    return f"{carpeta}/{nombre}"


def _registrar(operacion: str, nombre_objeto: str, resultado: str, **extra: object) -> None:
    """Registro de auditoría: solo metadatos. Nunca recibe el contenido del documento."""
    evento = {
        "fecha": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "operacion": operacion,
        "objeto": nombre_objeto,
        "resultado": resultado,
        **extra,
    }
    registro.info(json.dumps(evento, ensure_ascii=False))


def _crear_detalles_enlace(**campos):
    """Arma la solicitud de enlace con el modelo oficial de OCI.

    Está separada para que las pruebas puedan reemplazarla sin instalar el SDK.
    """
    from oci.object_storage.models import CreatePreauthenticatedRequestDetails

    return CreatePreauthenticatedRequestDetails(**campos)


class AlmacenamientoSeguro:
    """Envoltorio del cliente de OCI con los controles de seguridad de MediFlow."""

    def __init__(self, cliente, espacio_nombres: str, bucket: str, region: str):
        self._cliente = cliente
        self._espacio = espacio_nombres
        self._bucket = bucket
        self._region = region

    @classmethod
    def desde_entorno(cls) -> "AlmacenamientoSeguro":
        """Crea el almacenamiento con ~/.oci/config y las variables de .env."""
        import oci  # importación diferida: las pruebas no necesitan credenciales

        perfil = os.environ.get("OCI_PERFIL", "DEFAULT")
        config = oci.config.from_file(profile_name=perfil)
        cliente = oci.object_storage.ObjectStorageClient(config)
        espacio = cliente.get_namespace().data
        bucket = os.environ.get("OCI_BUCKET", "mediflow-docs")
        return cls(cliente, espacio, bucket, config["region"])

    def verificar_bucket_privado(self) -> None:
        """Criterio 3: si el bucket no es privado, no se opera."""
        datos = self._cliente.get_bucket(self._espacio, self._bucket).data
        if datos.public_access_type != "NoPublicAccess":
            _registrar("verificar_bucket", self._bucket, "bloqueado",
                       motivo="bucket_publico")
            raise ErrorDeSeguridad("El bucket es público: operación bloqueada")
        _registrar("verificar_bucket", self._bucket, "ok")

    def subir(self, carpeta: str, nombre: str, datos: bytes,
              tipo_contenido: str = "application/json", *,
              solo_crear: bool = False) -> ResultadoSubida:
        """Criterio 1: sube el objeto y guarda su huella como metadato."""
        nombre_objeto = construir_nombre_objeto(carpeta, nombre)
        if len(datos) > TAMANIO_MAXIMO_BYTES:
            _registrar("subir", nombre_objeto, "bloqueado",
                       motivo="tamanio_excedido", tamanio_bytes=len(datos))
            raise ErrorDeSeguridad("El objeto supera el tamaño máximo permitido")

        self.verificar_bucket_privado()
        huella = huella_sha256(datos)
        self._cliente.put_object(
            self._espacio, self._bucket, nombre_objeto, datos,
            content_type=tipo_contenido,
            opc_meta={"sha256": huella},
            **({"if_none_match": "*"} if solo_crear else {}),
        )
        _registrar("subir", nombre_objeto, "ok", sha256=huella, tamanio_bytes=len(datos))
        return ResultadoSubida(nombre_objeto, huella, len(datos))

    def leer_si_existe(self, carpeta: str, nombre: str) -> bytes | None:
        """Recupera un objeto con su huella y distingue su ausencia de otros fallos."""
        from oci.exceptions import ServiceError

        nombre_objeto = construir_nombre_objeto(carpeta, nombre)
        try:
            respuesta = self._cliente.get_object(self._espacio, self._bucket, nombre_objeto)
        except ServiceError as error:
            if error.status == 404 and error.code == "ObjectNotFound":
                return None
            raise

        datos = respuesta.data.content
        if respuesta.headers.get("opc-meta-sha256") != huella_sha256(datos):
            raise ErrorDeIntegridad(f"La huella de {nombre_objeto} no coincide")
        _registrar("descargar", nombre_objeto, "ok")
        return datos

    def descargar_y_verificar(self, nombre_objeto: str, sha256_esperado: str) -> bytes:
        """Criterio 2: descarga y compara la huella. Si no coincide, no devuelve nada."""
        respuesta = self._cliente.get_object(self._espacio, self._bucket, nombre_objeto)
        datos = respuesta.data.content
        huella = huella_sha256(datos)
        if huella != sha256_esperado:
            _registrar("descargar", nombre_objeto, "error_integridad",
                       sha256_esperado=sha256_esperado, sha256_obtenido=huella)
            raise ErrorDeIntegridad(f"La huella de {nombre_objeto} no coincide")
        _registrar("descargar", nombre_objeto, "ok", sha256=huella)
        return datos

    def crear_enlace_temporal(self, nombre_objeto: str,
                              minutos: int = VENCIMIENTO_POR_DEFECTO_MINUTOS) -> str:
        """Criterio 4: enlace de solo lectura, para un único objeto, que vence."""
        # Primero se valida: el control no depende de que el SDK esté instalado.
        if not 1 <= minutos <= VENCIMIENTO_MAXIMO_MINUTOS:
            raise ErrorDeSeguridad(
                f"El vencimiento debe estar entre 1 y {VENCIMIENTO_MAXIMO_MINUTOS} minutos")
        vence = datetime.now(timezone.utc) + timedelta(minutes=minutos)
        detalles = _crear_detalles_enlace(
            name=f"mediflow-{huella_sha256(nombre_objeto.encode())[:12]}",
            object_name=nombre_objeto,
            access_type="ObjectRead",
            time_expires=vence,
        )
        respuesta = self._cliente.create_preauthenticated_request(
            self._espacio, self._bucket, detalles)
        # El enlace es una credencial: no se registra, solo su vencimiento.
        _registrar("crear_enlace", nombre_objeto, "ok",
                   vence=vence.isoformat(timespec="seconds"))
        return f"https://objectstorage.{self._region}.oraclecloud.com{respuesta.data.access_uri}"
