import unittest

import conversa_rsa
from rsa_utils import (
    assinar_mensagem,
    calcular_hash,
    criptografar,
    criptografar_hibrido,
    descriptografar,
    descriptografar_hibrido,
    executar_benchmark,
    gerar_par_chaves,
    verificar_assinatura,
)


class TestRsaUtils(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.chave_a = gerar_par_chaves(2048)
        cls.chave_b = gerar_par_chaves(2048)

    def test_gerar_par_chaves_tamanho(self):
        self.assertEqual(self.chave_a.size_in_bits(), 2048)
        self.assertTrue(self.chave_a.has_private())
        self.assertFalse(self.chave_a.publickey().has_private())

    def test_criptografar_e_descriptografar_sucesso(self):
        mensagem = "Olá Frank! Mensagem com acentuação e símbolos: R$ 100,00."
        ciphertext = criptografar(mensagem, self.chave_b.publickey())

        self.assertEqual(len(ciphertext), 256)
        self.assertEqual(descriptografar(ciphertext, self.chave_b), mensagem)

    def test_descriptografar_com_chave_errada_falha(self):
        ciphertext = criptografar("Segredo", self.chave_b.publickey())
        with self.assertRaises(ValueError):
            descriptografar(ciphertext, self.chave_a)

    def test_criptografar_mensagem_maior_que_limite_oaep_falha(self):
        mensagem_longa = "A" * 215  # Limite do RSA-2048 PKCS1_OAEP (SHA-1) é 214 bytes
        with self.assertRaises(ValueError):
            criptografar(mensagem_longa, self.chave_b.publickey())

    def test_assinar_e_verificar_assinatura_valida(self):
        mensagem = "Confirmo a transação."
        assinatura = assinar_mensagem(mensagem, self.chave_a)
        self.assertTrue(verificar_assinatura(mensagem, assinatura, self.chave_a.publickey()))

    def test_verificar_assinatura_detecta_adulteracao(self):
        mensagem = "Transfira R$ 100"
        assinatura = assinar_mensagem(mensagem, self.chave_a)
        self.assertFalse(
            verificar_assinatura("Transfira R$ 1000", assinatura, self.chave_a.publickey())
        )

    def test_verificar_assinatura_detecta_chave_errada(self):
        mensagem = "Mensagem autêntica"
        assinatura = assinar_mensagem(mensagem, self.chave_a)
        self.assertFalse(verificar_assinatura(mensagem, assinatura, self.chave_b.publickey()))

    def test_calcular_hash_sha256(self):
        hash1 = calcular_hash("teste")
        hash2 = calcular_hash("teste")
        hash3 = calcular_hash("Teste")

        self.assertEqual(len(hash1), 64)
        self.assertEqual(hash1, hash2)
        self.assertNotEqual(hash1, hash3)

    def test_criptografia_hibrida_mensagem_longa_sucesso(self):
        mensagem_longa = "Parágrafo longo com acentuação! " * 40  # > 1200 bytes
        pacote = criptografar_hibrido(mensagem_longa, self.chave_b.publickey())
        self.assertEqual(descriptografar_hibrido(pacote, self.chave_b), mensagem_longa)

    def test_criptografia_hibrida_rejeita_ciphertext_adulterado(self):
        pacote = criptografar_hibrido("Mensagem protegida por GCM", self.chave_b.publickey())
        ct_alterado = bytearray(pacote["ciphertext_aes"])
        ct_alterado[0] ^= 0xFF
        pacote["ciphertext_aes"] = bytes(ct_alterado)

        with self.assertRaises(ValueError):
            descriptografar_hibrido(pacote, self.chave_b)

    def test_executar_benchmark_retorna_metricas(self):
        resultados = executar_benchmark(tamanhos=(1024,))
        self.assertEqual(len(resultados), 1)
        r = resultados[0]
        self.assertEqual(r["bits"], 1024)
        self.assertEqual(r["limite_rsa_bytes"], 86)
        self.assertGreater(r["geracao_ms"], 0)


class TestConversaRsaApi(unittest.TestCase):
    def setUp(self):
        conversa_rsa.app.config["TESTING"] = True
        self.client = conversa_rsa.app.test_client()
        conversa_rsa.reset_estado()

    def test_enviar_mensagem_com_assinatura(self):
        resp = self.client.post(
            "/mensagem",
            json={"remetente": "fernanda", "mensagem": "Olá Frank!"},
        )
        self.assertEqual(resp.status_code, 200)
        dados = resp.get_json()
        msg = dados["mensagem"]

        self.assertEqual(msg["plaintext"], "Olá Frank!")
        self.assertEqual(msg["decrypted"], "Olá Frank!")
        self.assertTrue(msg["assinatura_valida"])
        self.assertTrue(msg["integridade"])
        self.assertIn("timestamp", msg)

    def test_toggle_assinatura_desativa_campos_de_assinatura(self):
        resp_toggle = self.client.post("/toggle-assinatura")
        self.assertEqual(resp_toggle.status_code, 200)
        self.assertFalse(resp_toggle.get_json()["estado"]["modo_assinatura"])

        resp_msg = self.client.post(
            "/mensagem",
            json={"remetente": "frank", "mensagem": "Sem assinatura"},
        )
        self.assertEqual(resp_msg.status_code, 200)
        msg = resp_msg.get_json()["mensagem"]
        self.assertNotIn("assinatura", msg)
        self.assertNotIn("assinatura_valida", msg)

    def test_mensagem_muito_longa_retorna_400(self):
        resp = self.client.post(
            "/mensagem",
            json={"remetente": "fernanda", "mensagem": "X" * 300},
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("erro", resp.get_json())

    def test_remetente_invalido_retorna_400(self):
        resp = self.client.post(
            "/mensagem",
            json={"remetente": "eve", "mensagem": "Invasão"},
        )
        self.assertEqual(resp.status_code, 400)

    def test_comando_sair_encerra_conversa(self):
        resp = self.client.post(
            "/mensagem",
            json={"remetente": "fernanda", "mensagem": "sair"},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.get_json()["encerrada"])

        resp_depois = self.client.post(
            "/mensagem",
            json={"remetente": "frank", "mensagem": "Ainda aí?"},
        )
        self.assertEqual(resp_depois.status_code, 400)

    def test_info_chaves_e_estado(self):
        resp_info = self.client.get("/info-chaves")
        self.assertEqual(resp_info.status_code, 200)
        info = resp_info.get_json()
        self.assertEqual(info["fernanda"]["tamanho_bits"], 2048)
        self.assertEqual(info["frank"]["tamanho_bits"], 2048)
        self.assertEqual(len(info["fernanda"]["fingerprint"]), 16)
        self.assertEqual(len(info["frank"]["fingerprint"]), 16)

        resp_reset = self.client.post("/reset")
        self.assertEqual(resp_reset.status_code, 200)
        info_nova = self.client.get("/info-chaves").get_json()
        self.assertNotEqual(info["fernanda"]["fingerprint"], info_nova["fernanda"]["fingerprint"])
        self.assertNotEqual(info["frank"]["fingerprint"], info_nova["frank"]["fingerprint"])

        resp_estado = self.client.get("/estado")
        self.assertEqual(resp_estado.status_code, 200)
        self.assertIn("estado", resp_estado.get_json())

    def test_pagina_inicial_exibe_painel_chaves_publicas(self):
        resp = self.client.get("/")
        self.assertEqual(resp.status_code, 200)
        html = resp.get_data(as_text=True)
        self.assertIn("info-chaves-fernanda", html)
        self.assertIn("info-chaves-frank", html)

    def test_simular_adulteracao_mensagem_invalida_assinatura_e_integridade(self):
        self.client.post(
            "/mensagem",
            json={"remetente": "fernanda", "mensagem": "Transfira R$ 100"},
        )
        resp = self.client.post(
            "/simular-adulteracao",
            json={"indice": 0, "tipo": "mensagem", "texto_adulterado": "Transfira R$ 1000"},
        )
        self.assertEqual(resp.status_code, 200)
        msg = resp.get_json()["mensagem"]
        self.assertTrue(msg["adulterada"])
        self.assertEqual(msg["tipo_adulteracao"], "mensagem")
        self.assertEqual(msg["decrypted"], "Transfira R$ 1000")
        self.assertFalse(msg["assinatura_valida"])
        self.assertFalse(msg["integridade"])

    def test_simular_adulteracao_ciphertext_falha_oaep(self):
        self.client.post(
            "/mensagem",
            json={"remetente": "frank", "mensagem": "Mensagem secreta"},
        )
        resp = self.client.post(
            "/simular-adulteracao",
            json={"indice": 0, "tipo": "ciphertext"},
        )
        self.assertEqual(resp.status_code, 200)
        msg = resp.get_json()["mensagem"]
        self.assertTrue(msg["adulterada"])
        self.assertEqual(msg["tipo_adulteracao"], "ciphertext")
        self.assertIn("erro_descriptografia", msg)
        self.assertFalse(msg["assinatura_valida"])
        self.assertFalse(msg["integridade"])

    def test_simular_adulteracao_indice_invalido_retorna_400(self):
        resp = self.client.post(
            "/simular-adulteracao",
            json={"indice": 99, "tipo": "mensagem"},
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("erro", resp.get_json())

    def test_reset_com_tamanho_chave_1024_e_limite_dinamico(self):
        resp = self.client.post("/reset", json={"tamanho_chave": 1024})
        self.assertEqual(resp.status_code, 200)
        estado = resp.get_json()["estado"]
        self.assertEqual(estado["tamanho_chave"], 1024)
        self.assertEqual(estado["limite_bytes"], 86)

        info = self.client.get("/info-chaves").get_json()
        self.assertEqual(info["fernanda"]["tamanho_bits"], 1024)
        self.assertEqual(info["frank"]["tamanho_bits"], 1024)

        resp_longa = self.client.post(
            "/mensagem",
            json={"remetente": "fernanda", "mensagem": "A" * 87},
        )
        self.assertEqual(resp_longa.status_code, 400)
        self.assertIn("86 bytes", resp_longa.get_json()["erro"])

        # Restaura para 2048 ao final
        self.client.post("/reset", json={"tamanho_chave": 2048})

    def test_reset_com_tamanho_chave_invalido_retorna_400(self):
        resp = self.client.post("/reset", json={"tamanho_chave": 512})
        self.assertEqual(resp.status_code, 400)
        self.assertIn("erro", resp.get_json())

    def test_limites_oaep_por_tamanho_chave(self):
        self.assertEqual(conversa_rsa.TAMANHOS_CHAVE_PERMITIDOS, {1024, 2048, 4096})
        self.assertEqual(conversa_rsa.limite_bytes_oaep(1024), 86)
        self.assertEqual(conversa_rsa.limite_bytes_oaep(2048), 214)
        self.assertEqual(conversa_rsa.limite_bytes_oaep(4096), 470)

    def test_modo_hibrido_permite_mensagem_longa_e_detecta_adulteracao_gcm(self):
        resp_toggle = self.client.post("/toggle-hibrido")
        self.assertEqual(resp_toggle.status_code, 200)
        self.assertTrue(resp_toggle.get_json()["estado"]["modo_hibrido"])

        mensagem_longa = "Texto longo no modo híbrido! " * 30
        resp_msg = self.client.post(
            "/mensagem",
            json={"remetente": "fernanda", "mensagem": mensagem_longa},
        )
        self.assertEqual(resp_msg.status_code, 200)
        msg = resp_msg.get_json()["mensagem"]
        self.assertEqual(msg["modo_cripto"], "hibrido")
        self.assertEqual(msg["decrypted"], mensagem_longa)
        self.assertIn("chave_aes_cifrada", msg)
        self.assertIn("nonce", msg)
        self.assertIn("tag", msg)

        resp_adult = self.client.post(
            "/simular-adulteracao",
            json={"indice": 0, "tipo": "ciphertext"},
        )
        self.assertEqual(resp_adult.status_code, 200)
        msg_adult = resp_adult.get_json()["mensagem"]
        self.assertIn("AES-256-GCM", msg_adult["erro_descriptografia"])
        self.assertFalse(msg_adult["integridade"])

        # Restaura modo RSA puro ao final
        self.client.post("/toggle-hibrido")

    def test_endpoint_benchmark(self):
        resp = self.client.post("/benchmark", json={"incluir_4096": False})
        self.assertEqual(resp.status_code, 200)
        resultados = resp.get_json()["resultados"]
        self.assertEqual([r["bits"] for r in resultados], [1024, 2048])


if __name__ == "__main__":
    unittest.main()
