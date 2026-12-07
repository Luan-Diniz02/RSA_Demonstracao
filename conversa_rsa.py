import binascii
import time
from datetime import datetime
from flask import Flask, render_template, request, jsonify
from rsa_utils import (
    gerar_par_chaves, criptografar, descriptografar,
    criptografar_hibrido, descriptografar_hibrido,
    assinar_mensagem, verificar_assinatura, calcular_hash,
    executar_benchmark,
)


app = Flask(__name__)


TAMANHOS_CHAVE_PERMITIDOS = {1024, 2048, 4096}
TAMANHO_CHAVE_PADRAO = 2048

estado = {}


def limite_bytes_oaep(tamanho_bits):
    """Retorna o limite máximo em bytes para RSA PKCS1_OAEP (SHA-1 padrão)."""
    return (tamanho_bits // 8) - 42


def reset_estado(tamanho_chave=None):
    bits = tamanho_chave if tamanho_chave is not None else estado.get("tamanho_chave", TAMANHO_CHAVE_PADRAO)
    if bits not in TAMANHOS_CHAVE_PERMITIDOS:
        raise ValueError("Tamanho de chave invalido. Use 1024, 2048 ou 4096 bits.")

    estado["tamanho_chave"] = bits
    estado["chave_frank"] = gerar_par_chaves(bits)
    estado["chave_fernanda"] = gerar_par_chaves(bits)
    estado["chave_publica_frank"] = estado["chave_frank"].publickey()
    estado["chave_publica_fernanda"] = estado["chave_fernanda"].publickey()
    estado["mensagens"] = []
    estado["encerrada"] = False
    estado["modo_assinatura"] = True  # Assinatura digital ativada por padrão
    estado["modo_hibrido"] = estado.get("modo_hibrido", False)


reset_estado()


def estado_publico():
    bits = estado.get("tamanho_chave", TAMANHO_CHAVE_PADRAO)
    return {
        "mensagens": estado["mensagens"],
        "encerrada": estado["encerrada"],
        "modo_assinatura": estado.get("modo_assinatura", True),
        "modo_hibrido": estado.get("modo_hibrido", False),
        "tamanho_chave": bits,
        "limite_bytes": limite_bytes_oaep(bits),
    }


def registrar_saida(remetente):
    estado["encerrada"] = True
    estado["mensagens"].append({
        "remetente": remetente,
        "evento": "sair",
    })
    return {"encerrada": True}


def registrar_envio(remetente, mensagem):
    destinatario = "frank" if remetente == "fernanda" else "fernanda"

    if remetente == "fernanda":
        chave_publica_destino = estado["chave_publica_frank"]
        chave_privada_destino = estado["chave_frank"]
        chave_privada_remetente = estado["chave_fernanda"]
        chave_publica_remetente = estado["chave_publica_fernanda"]
    else:
        chave_publica_destino = estado["chave_publica_fernanda"]
        chave_privada_destino = estado["chave_fernanda"]
        chave_privada_remetente = estado["chave_frank"]
        chave_publica_remetente = estado["chave_publica_frank"]

    # Criptografar mensagem (RSA puro ou Híbrido RSA + AES-256-GCM)
    modo_hibrido = estado.get("modo_hibrido", False)

    if modo_hibrido:
        t0 = time.perf_counter()
        pacote = criptografar_hibrido(mensagem, chave_publica_destino)
        tempo_cripto_ms = round((time.perf_counter() - t0) * 1000, 3)

        t0 = time.perf_counter()
        plaintext_destino = descriptografar_hibrido(pacote, chave_privada_destino)
        tempo_decripto_ms = round((time.perf_counter() - t0) * 1000, 3)

        registro = {
            "remetente": remetente,
            "destinatario": destinatario,
            "modo_cripto": "hibrido",
            "plaintext": mensagem,
            "ciphertext": binascii.hexlify(pacote["ciphertext_aes"]).decode(),
            "chave_aes_cifrada": binascii.hexlify(pacote["chave_aes_cifrada"]).decode(),
            "nonce": binascii.hexlify(pacote["nonce"]).decode(),
            "tag": binascii.hexlify(pacote["tag"]).decode(),
            "decrypted": plaintext_destino,
            "hash_original": calcular_hash(mensagem),
            "timestamp": datetime.now().strftime("%H:%M:%S"),
            "tempo_cripto_ms": tempo_cripto_ms,
            "tempo_decripto_ms": tempo_decripto_ms,
        }
    else:
        try:
            t0 = time.perf_counter()
            ciphertext = criptografar(mensagem, chave_publica_destino)
            tempo_cripto_ms = round((time.perf_counter() - t0) * 1000, 3)
        except ValueError:
            bits = estado.get("tamanho_chave", TAMANHO_CHAVE_PADRAO)
            limite = limite_bytes_oaep(bits)
            return {
                "erro": f"Mensagem muito longa para RSA-{bits} com padding PKCS1_OAEP (limite de {limite} bytes em UTF-8). Ative o Modo Híbrido (RSA + AES) para mensagens maiores."
            }

        t0 = time.perf_counter()
        plaintext_destino = descriptografar(ciphertext, chave_privada_destino)
        tempo_decripto_ms = round((time.perf_counter() - t0) * 1000, 3)

        registro = {
            "remetente": remetente,
            "destinatario": destinatario,
            "modo_cripto": "rsa",
            "plaintext": mensagem,
            "ciphertext": binascii.hexlify(ciphertext).decode(),
            "decrypted": plaintext_destino,
            "hash_original": calcular_hash(mensagem),
            "timestamp": datetime.now().strftime("%H:%M:%S"),
            "tempo_cripto_ms": tempo_cripto_ms,
            "tempo_decripto_ms": tempo_decripto_ms,
        }

    # Adicionar assinatura digital se o modo estiver ativado
    if estado.get("modo_assinatura", True):
        assinatura = assinar_mensagem(mensagem, chave_privada_remetente)
        registro["assinatura"] = binascii.hexlify(assinatura).decode()
        
        # Verificar assinatura sobre a mensagem recebida pelo destinatário
        assinatura_valida = verificar_assinatura(plaintext_destino, assinatura, chave_publica_remetente)
        registro["assinatura_valida"] = assinatura_valida
        
        # Verificar integridade comparando hash
        hash_recebido = calcular_hash(plaintext_destino)
        registro["hash_recebido"] = hash_recebido
        registro["integridade"] = registro["hash_original"] == hash_recebido
    
    estado["mensagens"].append(registro)
    return {"mensagem": registro, "encerrada": False}


def processar_mensagem(remetente, mensagem):
    if estado["encerrada"]:
        return {"erro": "Conversa encerrada."}

    if mensagem.strip().lower() == "sair":
        return registrar_saida(remetente)

    return registrar_envio(remetente, mensagem)


@app.route("/")
def index():
    return render_template("index.html", estado=estado_publico())


@app.route("/mensagem", methods=["POST"])
def nova_mensagem():
    data = request.get_json(force=True) or {}
    remetente = (data.get("remetente") or "").lower()
    mensagem = data.get("mensagem") or ""

    if remetente not in {"fernanda", "frank"}:
        resposta = {"erro": "Remetente invalido.", "estado": estado_publico()}
        return jsonify(resposta), 400

    resultado = processar_mensagem(remetente, mensagem)
    resultado["estado"] = estado_publico()

    status = 200 if "erro" not in resultado else 400
    return jsonify(resultado), status


@app.route("/reset", methods=["POST"])
def resetar():
    data = request.get_json(silent=True) or {}
    tamanho_chave = data.get("tamanho_chave")

    if tamanho_chave is not None:
        try:
            tamanho_chave = int(tamanho_chave)
        except (TypeError, ValueError):
            return jsonify({
                "erro": "Tamanho de chave invalido. Use 1024, 2048 ou 4096 bits.",
                "estado": estado_publico(),
            }), 400

        if tamanho_chave not in TAMANHOS_CHAVE_PERMITIDOS:
            return jsonify({
                "erro": "Tamanho de chave invalido. Use 1024, 2048 ou 4096 bits.",
                "estado": estado_publico(),
            }), 400

    reset_estado(tamanho_chave)
    return jsonify({"estado": estado_publico()})


@app.route("/toggle-assinatura", methods=["POST"])
def toggle_assinatura():
    estado["modo_assinatura"] = not estado.get("modo_assinatura", True)
    return jsonify({"estado": estado_publico()})


@app.route("/toggle-hibrido", methods=["POST"])
def toggle_hibrido():
    estado["modo_hibrido"] = not estado.get("modo_hibrido", False)
    return jsonify({"estado": estado_publico()})


@app.route("/benchmark", methods=["POST"])
def benchmark():
    data = request.get_json(silent=True) or {}
    incluir_4096 = bool(data.get("incluir_4096", False))
    tamanhos = (1024, 2048, 4096) if incluir_4096 else (1024, 2048)
    resultados = executar_benchmark(tamanhos=tamanhos)
    return jsonify({"resultados": resultados})


@app.route("/info-chaves", methods=["GET"])
def info_chaves():
    """Retorna informações educacionais sobre as chaves públicas"""
    def metadados_chave(chave_publica):
        pem_texto = chave_publica.export_key().decode("utf-8")
        return {
            "modulo": str(chave_publica.n)[:50] + "...",
            "expoente": str(chave_publica.e),
            "tamanho_bits": chave_publica.size_in_bits(),
            "fingerprint": calcular_hash(pem_texto)[:16],
        }

    return jsonify({
        "frank": metadados_chave(estado["chave_publica_frank"]),
        "fernanda": metadados_chave(estado["chave_publica_fernanda"]),
    })


def simular_adulteracao_registro(indice, tipo="mensagem", texto_adulterado=None):
    mensagens = estado["mensagens"]
    if not isinstance(indice, int) or indice < 0 or indice >= len(mensagens):
        return {"erro": "Indice de mensagem invalido."}

    registro = mensagens[indice]
    if registro.get("evento") == "sair":
        return {"erro": "Nao e possivel adulterar um evento de encerramento."}

    if tipo not in {"mensagem", "ciphertext"}:
        return {"erro": "Tipo de adulteracao invalido. Use 'mensagem' ou 'ciphertext'."}

    remetente = registro["remetente"]
    if remetente == "fernanda":
        chave_privada_destino = estado["chave_frank"]
        chave_publica_remetente = estado["chave_publica_fernanda"]
    else:
        chave_privada_destino = estado["chave_fernanda"]
        chave_publica_remetente = estado["chave_publica_frank"]

    if tipo == "mensagem":
        novo_texto = texto_adulterado if texto_adulterado else f"{registro['plaintext']} [ADULTERADA]"
        registro["decrypted"] = novo_texto
        registro["adulterada"] = True
        registro["tipo_adulteracao"] = "mensagem"
        registro.pop("erro_descriptografia", None)

        hash_recebido = calcular_hash(novo_texto)
        registro["hash_recebido"] = hash_recebido
        registro["integridade"] = registro["hash_original"] == hash_recebido

        if "assinatura" in registro:
            assinatura_bytes = binascii.unhexlify(registro["assinatura"])
            registro["assinatura_valida"] = verificar_assinatura(
                novo_texto, assinatura_bytes, chave_publica_remetente
            )
    else:
        ciphertext_bytes = bytearray(binascii.unhexlify(registro["ciphertext"]))
        ciphertext_bytes[0] ^= 0xFF
        ciphertext_adulterado = bytes(ciphertext_bytes)

        registro["ciphertext"] = binascii.hexlify(ciphertext_adulterado).decode()
        registro["adulterada"] = True
        registro["tipo_adulteracao"] = "ciphertext"

        try:
            if registro.get("modo_cripto") == "hibrido":
                pacote_adulterado = {
                    "chave_aes_cifrada": binascii.unhexlify(registro["chave_aes_cifrada"]),
                    "nonce": binascii.unhexlify(registro["nonce"]),
                    "tag": binascii.unhexlify(registro["tag"]),
                    "ciphertext_aes": ciphertext_adulterado,
                }
                texto_decifrado = descriptografar_hibrido(pacote_adulterado, chave_privada_destino)
            else:
                texto_decifrado = descriptografar(ciphertext_adulterado, chave_privada_destino)
            registro["decrypted"] = texto_decifrado
            registro.pop("erro_descriptografia", None)
        except ValueError:
            if registro.get("modo_cripto") == "hibrido":
                registro["erro_descriptografia"] = (
                    "Falha na autenticação AES-256-GCM: a tag de integridade rejeitou o ciphertext adulterado."
                )
            else:
                registro["erro_descriptografia"] = (
                    "Falha na descriptografia RSA-OAEP: o ciphertext foi corrompido/adulterado em trânsito."
                )
            registro["decrypted"] = "[Falha ao descriptografar — ciphertext adulterado]"

        hash_recebido = calcular_hash(registro["decrypted"])
        registro["hash_recebido"] = hash_recebido
        registro["integridade"] = registro["hash_original"] == hash_recebido

        if "assinatura" in registro:
            assinatura_bytes = binascii.unhexlify(registro["assinatura"])
            registro["assinatura_valida"] = verificar_assinatura(
                registro["decrypted"], assinatura_bytes, chave_publica_remetente
            )

    return {"mensagem": registro}


@app.route("/simular-adulteracao", methods=["POST"])
def simular_adulteracao():
    data = request.get_json(force=True) or {}
    indice = data.get("indice")
    tipo = (data.get("tipo") or "mensagem").lower()
    texto_adulterado = data.get("texto_adulterado")

    resultado = simular_adulteracao_registro(indice, tipo, texto_adulterado)
    resultado["estado"] = estado_publico()

    status = 200 if "erro" not in resultado else 400
    return jsonify(resultado), status


@app.route("/estado", methods=["GET"])
def obter_estado():
    return jsonify({"estado": estado_publico()})


if __name__ == "__main__":
    app.run(debug=True)