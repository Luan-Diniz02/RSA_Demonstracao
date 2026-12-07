"""
Script automatizado para gerar capturas de tela (PNG) e GIF animado
da interface web do Sistema Didático de Criptografia RSA.

Uso:
    python scripts/gerar_capturas.py

Requisitos opcionais (apenas para gerar capturas):
    pip install playwright pillow
"""

import io
import socket
import sys
import threading
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright
from werkzeug.serving import make_server

RAIZ = Path(__file__).resolve().parent.parent
if str(RAIZ) not in sys.path:
    sys.path.insert(0, str(RAIZ))

import conversa_rsa  # noqa: E402

PASTA_IMAGENS = RAIZ / "docs" / "images"


def porta_livre() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def iniciar_servidor(porta: int):
    conversa_rsa.reset_estado(2048)
    conversa_rsa.estado["modo_hibrido"] = False
    servidor = make_server("127.0.0.1", porta, conversa_rsa.app)
    thread = threading.Thread(target=servidor.serve_forever, daemon=True)
    thread.start()
    return servidor


def abrir_navegador(p):
    """Tenta abrir Chromium do Playwright ou Chrome/Edge instalados no sistema."""
    for kwargs in (
        {"headless": True},
        {"headless": True, "channel": "chrome"},
        {"headless": True, "channel": "msedge"},
    ):
        try:
            return p.chromium.launch(**kwargs)
        except Exception:
            continue
    raise RuntimeError(
        "Nenhum navegador compatível encontrado. Instale com: playwright install chromium"
    )


def limpar_toasts(page):
    page.evaluate(
        "const tc = document.getElementById('toast-container'); if (tc) tc.innerHTML = '';"
    )


def capturar_frame(page) -> Image.Image:
    png_bytes = page.screenshot(full_page=False)
    return Image.open(io.BytesIO(png_bytes)).convert("RGB")


def salvar_gif(frames: list[Image.Image], destino: Path, largura: int = 1100, duracao_ms: int = 2400):
    quadros = []
    for img in frames:
        proporcao = largura / img.width
        altura = int(img.height * proporcao)
        reduzida = img.resize((largura, altura), Image.Resampling.LANCZOS)
        quadros.append(reduzida.quantize(colors=256, method=Image.Quantize.MEDIANCUT))

    quadros[0].save(
        destino,
        save_all=True,
        append_images=quadros[1:],
        duration=duracao_ms,
        loop=0,
        optimize=True,
    )


def gerar_capturas():
    PASTA_IMAGENS.mkdir(parents=True, exist_ok=True)
    porta = porta_livre()
    url = f"http://127.0.0.1:{porta}/"
    servidor = iniciar_servidor(porta)
    frames_gif: list[Image.Image] = []

    try:
        with sync_playwright() as p:
            browser = abrir_navegador(p)
            context = browser.new_context(viewport={"width": 1400, "height": 920})
            page = context.new_page()

            # 1. Tela inicial (Modo Escuro padrão)
            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(400)
            frames_gif.append(capturar_frame(page))

            # 2. Envio de mensagem no modo RSA Puro com assinatura digital
            page.fill(
                "#msg-fernanda",
                "Olá Frank! Esta mensagem foi cifrada com RSA-2048 e assinada digitalmente.",
            )
            page.click("#form-fernanda button[type='submit']")
            page.wait_for_selector(".registro")
            page.wait_for_timeout(500)
            frames_gif.append(capturar_frame(page))

            # Resposta de Frank
            page.fill(
                "#msg-frank",
                "Recebido com segurança, Fernanda! Assinatura válida e integridade preservada.",
            )
            page.click("#form-frank button[type='submit']")
            page.wait_for_timeout(600)
            frames_gif.append(capturar_frame(page))
            limpar_toasts(page)
            page.screenshot(path=str(PASTA_IMAGENS / "demo-dark.png"), full_page=True)

            # 3. Simulação de adulteração da mensagem mais recente
            page.locator(".btn-simular-adulteracao[data-tipo='mensagem']").first.click()
            page.wait_for_selector(".badge.bg-danger")
            page.wait_for_timeout(500)
            frames_gif.append(capturar_frame(page))
            limpar_toasts(page)
            page.screenshot(path=str(PASTA_IMAGENS / "demo-adulteracao.png"), full_page=True)

            # 4. Ativar Modo Híbrido (RSA + AES-256-GCM), enviar mensagem longa e rodar Benchmark
            page.click("#btn-toggle-hibrido")
            page.wait_for_timeout(300)
            mensagem_longa = (
                "No Modo Híbrido (RSA + AES-256-GCM), podemos enviar mensagens muito maiores "
                "que o limite de 214 bytes do RSA-2048 OAEP. Uma chave de sessão aleatória de "
                "256 bits cifra o conteúdo com AES-GCM, enquanto o RSA protege apenas a chave "
                "de sessão — exatamente como ocorre em protocolos modernos como TLS 1.3!"
            )
            page.fill("#msg-fernanda", mensagem_longa)
            page.click("#form-fernanda button[type='submit']")
            page.wait_for_timeout(600)

            # Expandir painel de Benchmark e executar
            page.click("button[data-bs-target='#collapse-benchmark']")
            page.wait_for_timeout(350)
            page.click("#btn-benchmark")
            page.wait_for_selector("#benchmark-resultado table", timeout=30000)
            page.wait_for_timeout(400)
            limpar_toasts(page)
            page.screenshot(
                path=str(PASTA_IMAGENS / "demo-hibrido-benchmark.png"), full_page=True
            )
            frames_gif.append(capturar_frame(page))

            # 5. Recolher benchmark e alternar para Modo Claro
            page.click("button[data-bs-target='#collapse-benchmark']")
            page.wait_for_timeout(300)
            page.click("#btn-toggle-tema")
            page.wait_for_timeout(400)
            limpar_toasts(page)
            page.screenshot(path=str(PASTA_IMAGENS / "demo-light.png"), full_page=True)
            frames_gif.append(capturar_frame(page))

            browser.close()

        salvar_gif(frames_gif, PASTA_IMAGENS / "demo.gif")
        print(f"Capturas e GIF gerados com sucesso em: {PASTA_IMAGENS}")
    finally:
        servidor.shutdown()
        time.sleep(0.1)


if __name__ == "__main__":
    gerar_capturas()
