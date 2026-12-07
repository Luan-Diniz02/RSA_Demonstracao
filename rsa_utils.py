import time

from Crypto.PublicKey import RSA
from Crypto.Cipher import AES, PKCS1_OAEP
from Crypto.Random import get_random_bytes
from Crypto.Signature import pkcs1_15
from Crypto.Hash import SHA256


def gerar_par_chaves(bits=2048):
    """Gera um par de chaves RSA com o tamanho informado."""
    return RSA.generate(bits)


def criptografar(mensagem, chave_publica):
    """Criptografa a mensagem usando a chave pública fornecida."""
    cipher = PKCS1_OAEP.new(chave_publica)
    return cipher.encrypt(mensagem.encode("utf-8"))


def descriptografar(ciphertext, chave_privada):
    """Descriptografa o ciphertext com a chave privada correspondente."""
    cipher = PKCS1_OAEP.new(chave_privada)
    return cipher.decrypt(ciphertext).decode("utf-8")


def assinar_mensagem(mensagem, chave_privada):
    """
    Assina uma mensagem usando a chave privada do remetente.
    Retorna a assinatura digital.
    """
    hash_msg = SHA256.new(mensagem.encode("utf-8"))
    assinatura = pkcs1_15.new(chave_privada).sign(hash_msg)
    return assinatura


def verificar_assinatura(mensagem, assinatura, chave_publica):
    """
    Verifica a assinatura de uma mensagem usando a chave pública do remetente.
    Retorna True se a assinatura for válida, False caso contrário.
    """
    try:
        hash_msg = SHA256.new(mensagem.encode("utf-8"))
        pkcs1_15.new(chave_publica).verify(hash_msg, assinatura)
        return True
    except (ValueError, TypeError):
        return False


def calcular_hash(mensagem):
    """Calcula o hash SHA-256 de uma mensagem."""
    return SHA256.new(mensagem.encode("utf-8")).hexdigest()


def criptografar_hibrido(mensagem, chave_publica):
    """
    Criptografa uma mensagem de qualquer tamanho usando criptografia híbrida:
    - Gera uma chave de sessão aleatória AES-256 (32 bytes)
    - Cifra a mensagem com AES-256-GCM (confidencialidade + integridade)
    - Cifra a chave de sessão AES com RSA PKCS1_OAEP
    """
    chave_aes = get_random_bytes(32)
    cipher_aes = AES.new(chave_aes, AES.MODE_GCM)
    ciphertext_aes, tag = cipher_aes.encrypt_and_digest(mensagem.encode("utf-8"))

    cipher_rsa = PKCS1_OAEP.new(chave_publica)
    chave_aes_cifrada = cipher_rsa.encrypt(chave_aes)

    return {
        "chave_aes_cifrada": chave_aes_cifrada,
        "nonce": cipher_aes.nonce,
        "tag": tag,
        "ciphertext_aes": ciphertext_aes,
    }


def descriptografar_hibrido(pacote, chave_privada):
    """
    Descriptografa um pacote híbrido (RSA-OAEP + AES-256-GCM).
    Lança ValueError se a chave RSA for inválida ou se o ciphertext/tag GCM tiver sido adulterado.
    """
    cipher_rsa = PKCS1_OAEP.new(chave_privada)
    chave_aes = cipher_rsa.decrypt(pacote["chave_aes_cifrada"])

    cipher_aes = AES.new(chave_aes, AES.MODE_GCM, nonce=pacote["nonce"])
    plaintext_bytes = cipher_aes.decrypt_and_verify(pacote["ciphertext_aes"], pacote["tag"])
    return plaintext_bytes.decode("utf-8")


def executar_benchmark(tamanhos=(1024, 2048), mensagem_teste="Benchmark didático RSA vs Híbrido AES-256-GCM"):
    """Mede o tempo (em ms) de geração, cifragem, decifragem e assinatura para cada tamanho de chave."""
    resultados = []
    for bits in tamanhos:
        t0 = time.perf_counter()
        chave = gerar_par_chaves(bits)
        geracao_ms = (time.perf_counter() - t0) * 1000
        chave_pub = chave.publickey()

        t0 = time.perf_counter()
        ct_rsa = criptografar(mensagem_teste, chave_pub)
        rsa_cripto_ms = (time.perf_counter() - t0) * 1000

        t0 = time.perf_counter()
        descriptografar(ct_rsa, chave)
        rsa_decripto_ms = (time.perf_counter() - t0) * 1000

        t0 = time.perf_counter()
        pacote = criptografar_hibrido(mensagem_teste, chave_pub)
        hibrido_cripto_ms = (time.perf_counter() - t0) * 1000

        t0 = time.perf_counter()
        descriptografar_hibrido(pacote, chave)
        hibrido_decripto_ms = (time.perf_counter() - t0) * 1000

        t0 = time.perf_counter()
        assinatura = assinar_mensagem(mensagem_teste, chave)
        assinar_ms = (time.perf_counter() - t0) * 1000

        t0 = time.perf_counter()
        verificar_assinatura(mensagem_teste, assinatura, chave_pub)
        verificar_ms = (time.perf_counter() - t0) * 1000

        resultados.append({
            "bits": bits,
            "limite_rsa_bytes": (bits // 8) - 42,
            "geracao_ms": round(geracao_ms, 2),
            "rsa_cripto_ms": round(rsa_cripto_ms, 3),
            "rsa_decripto_ms": round(rsa_decripto_ms, 3),
            "hibrido_cripto_ms": round(hibrido_cripto_ms, 3),
            "hibrido_decripto_ms": round(hibrido_decripto_ms, 3),
            "assinar_ms": round(assinar_ms, 3),
            "verificar_ms": round(verificar_ms, 3),
        })

    return resultados
