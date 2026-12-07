const estadoScript = document.getElementById("estado-inicial");
let estadoAtual = { mensagens: [], encerrada: false, tamanho_chave: 2048, limite_bytes: 214, modo_hibrido: false };

if (estadoScript?.textContent) {
    try {
        estadoAtual = JSON.parse(estadoScript.textContent);
    } catch (erro) {
        console.error("Nao foi possivel ler o estado inicial", erro);
    }
}

const mensagensContainer = document.getElementById("mensagens");
const toastContainer = document.getElementById("toast-container");
const resetButton = document.getElementById("btn-reset");
const selectTamanhoChave = document.getElementById("select-tamanho-chave");
const toggleHibridoButton = document.getElementById("btn-toggle-hibrido");
const statusHibrido = document.getElementById("status-hibrido");
const toggleAssinaturaButton = document.getElementById("btn-toggle-assinatura");
const statusAssinatura = document.getElementById("status-assinatura");
const toggleTemaButton = document.getElementById("btn-toggle-tema");
const iconeTema = document.getElementById("icone-tema");
const textoTema = document.getElementById("texto-tema");
const benchmarkButton = document.getElementById("btn-benchmark");
const checkIncluir4096 = document.getElementById("check-incluir-4096");
const benchmarkResultado = document.getElementById("benchmark-resultado");
const infoChavesFernanda = document.getElementById("info-chaves-fernanda");
const infoChavesFrank = document.getElementById("info-chaves-frank");
const formularios = document.querySelectorAll("form[data-remetente]");
const utf8Encoder = new TextEncoder();

function aplicarTema(tema) {
    const temaFinal = tema === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-bs-theme", temaFinal);
    try {
        localStorage.setItem("rsa_tema", temaFinal);
    } catch (_) {
        // Ignora erro de storage bloqueado
    }

    if (iconeTema && toggleTemaButton) {
        if (temaFinal === "dark") {
            iconeTema.className = "bi bi-sun-fill";
            toggleTemaButton.title = "Mudar para modo claro";
            toggleTemaButton.setAttribute("aria-label", "Mudar para modo claro");
        } else {
            iconeTema.className = "bi bi-moon-stars-fill";
            toggleTemaButton.title = "Mudar para modo escuro";
            toggleTemaButton.setAttribute("aria-label", "Mudar para modo escuro");
        }
    }
}

function inicializarTema() {
    let temaSalvo = "dark";
    try {
        temaSalvo = localStorage.getItem("rsa_tema") || "dark";
    } catch (_) {
        temaSalvo = "dark";
    }
    aplicarTema(temaSalvo);
}

function escaparHtml(texto) {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function formatarMensagem(texto) {
    return escaparHtml(texto).replace(/\n/g, "<br>");
}

function capitalizar(nome) {
    return nome.charAt(0).toUpperCase() + nome.slice(1);
}

function mostrarAlerta(tipo, mensagem) {
    if (!mensagem || !toastContainer) {
        return;
    }

    const mapaCores = {
        success: "text-bg-success",
        danger: "text-bg-danger",
        warning: "text-bg-warning",
        info: "text-bg-info",
    };
    const classeCor = mapaCores[tipo] || "text-bg-secondary";

    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center ${classeCor} border-0`;
    toastEl.setAttribute("role", "alert");
    toastEl.setAttribute("aria-live", "assertive");
    toastEl.setAttribute("aria-atomic", "true");
    toastEl.innerHTML = `
        <div class="d-flex">
            <div class="toast-body small">${escaparHtml(mensagem)}</div>
            <button type="button" class="btn-close ${tipo === "warning" || tipo === "info" ? "" : "btn-close-white"} me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button>
        </div>
    `;

    toastContainer.appendChild(toastEl);

    if (window.bootstrap?.Toast) {
        const toast = new window.bootstrap.Toast(toastEl, { delay: 4500 });
        toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
        toast.show();
    } else {
        setTimeout(() => toastEl.remove(), 4500);
    }
}

function copiarTexto(texto, botao) {
    if (!navigator.clipboard) {
        mostrarAlerta("warning", "Seu navegador não suporta cópia automática.");
        return;
    }

    navigator.clipboard.writeText(texto)
        .then(() => {
            const htmlOriginal = botao.innerHTML;
            botao.innerHTML = '<i class="bi bi-check-lg"></i> Copiado!';
            botao.disabled = true;
            setTimeout(() => {
                botao.innerHTML = htmlOriginal;
                botao.disabled = false;
            }, 1500);
        })
        .catch(() => {
            mostrarAlerta("danger", "Não foi possível copiar o texto.");
        });
}

function atualizarContadoresBytes() {
    const hibrido = Boolean(estadoAtual.modo_hibrido);
    const bits = estadoAtual.tamanho_chave || 2048;
    const limite = estadoAtual.limite_bytes || 214;

    formularios.forEach((form) => {
        const remetente = form.dataset.remetente;
        const textarea = form.querySelector("textarea");
        const contador = form.querySelector(`.contador-bytes[data-contador="${remetente}"]`);
        const infoModo = form.querySelector(".info-modo-campo");

        if (contador && textarea) {
            const bytes = utf8Encoder.encode(textarea.value).length;
            if (hibrido) {
                contador.textContent = `${bytes} bytes • sem limite`;
                contador.className = "contador-bytes small text-info";
            } else {
                contador.textContent = `${bytes} / ${limite} bytes`;
                if (bytes > limite) {
                    contador.className = "contador-bytes small text-danger fw-bold";
                } else if (bytes >= Math.floor(limite * 0.85)) {
                    contador.className = "contador-bytes small text-warning fw-semibold";
                } else {
                    contador.className = "contador-bytes small text-body-secondary";
                }
            }
        }

        if (infoModo) {
            const destino = infoModo.dataset.destino || "";
            infoModo.innerHTML = hibrido
                ? `<i class="bi bi-layers-fill text-info"></i> RSA-${bits} + AES-256-GCM (chave pública de ${destino})`
                : `<i class="bi bi-info-circle"></i> RSA-${bits} puro com a chave pública de ${destino}`;
        }
    });
}

function criarRegistroHTML(registro, indice) {
    const wrapper = document.createElement("div");
    wrapper.className = registro.adulterada
        ? "registro shadow-sm border border-danger rounded p-3"
        : "registro shadow-sm border rounded p-3";

    if (registro.evento === "sair") {
        wrapper.innerHTML = `
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-start gap-2">
                <span class="badge text-bg-secondary">${capitalizar(registro.remetente)}</span>
                <span class="text-body-secondary small">Conversa encerrada</span>
            </div>
            <p class="mb-0 mt-2">${capitalizar(registro.remetente)} digitou <code>sair</code>.</p>
        `;
        return wrapper;
    }

    const corRemetente = registro.remetente === "fernanda" ? "primary" : "success";
    const iconeRemetente = '<i class="bi bi-person-circle"></i>';
    const iconeDestino = '<i class="bi bi-person-fill"></i>';
    const badgeAdulterada = registro.adulterada
        ? `<span class="badge bg-danger"><i class="bi bi-exclamation-triangle-fill"></i> Adulteração Simulada (${escaparHtml(registro.tipo_adulteracao || "mensagem")})</span>`
        : "";

    const corCardDecifrado = registro.adulterada ? "danger" : "success";
    const alertaErroDecifrar = registro.erro_descriptografia
        ? `<div class="alert alert-danger py-2 px-2 small mt-2 mb-0"><i class="bi bi-x-octagon-fill"></i> ${escaparHtml(registro.erro_descriptografia)}</div>`
        : "";

    let htmlAssinatura = "";
    if (registro.assinatura) {
        const iconeAssinatura = registro.assinatura_valida
            ? '<i class="bi bi-check-circle-fill text-success"></i>'
            : '<i class="bi bi-x-circle-fill text-danger"></i>';
        const statusAssinaturaHtml = registro.assinatura_valida
            ? '<span class="badge bg-success">Válida</span>'
            : '<span class="badge bg-danger">Inválida</span>';

        const iconeIntegridade = registro.integridade
            ? '<i class="bi bi-shield-check text-success"></i>'
            : '<i class="bi bi-shield-x text-danger"></i>';
        const statusIntegridadeHtml = registro.integridade
            ? '<span class="badge bg-success">Preservada</span>'
            : '<span class="badge bg-danger">Comprometida</span>';

        const corCardAssinatura = registro.assinatura_valida ? "success" : "danger";
        const corCardIntegridade = registro.integridade ? "warning" : "danger";

        htmlAssinatura = `
            <div class="row mt-3 pt-3 border-top">
                <div class="col-md-6 mb-3 mb-md-0">
                    <div class="card border-${corCardAssinatura} h-100">
                        <div class="card-header bg-${corCardAssinatura} bg-opacity-10 d-flex justify-content-between align-items-center">
                            <span><i class="bi bi-pen-fill"></i> <strong>Assinatura Digital</strong></span>
                            <button type="button" class="btn btn-outline-secondary btn-copiar" data-copiar="${escaparHtml(registro.assinatura)}">
                                <i class="bi bi-clipboard"></i> Copiar
                            </button>
                        </div>
                        <div class="card-body">
                            <p class="small mb-2">
                                ${iconeAssinatura} <strong>Status:</strong> ${statusAssinaturaHtml}
                            </p>
                            <ul class="small mb-2">
                                <li><strong>Autenticidade:</strong> ${registro.assinatura_valida ? `Confirma que ${capitalizar(registro.remetente)} enviou a mensagem` : "Falhou — assinatura não corresponde à mensagem recebida"}</li>
                                <li><strong>Não-repúdio:</strong> ${registro.assinatura_valida ? `${capitalizar(registro.remetente)} não pode negar o envio` : "Comprometido devido à adulteração detectada"}</li>
                            </ul>
                            <details>
                                <summary class="text-body-secondary small" style="cursor: pointer;">Ver assinatura (hex)</summary>
                                <code class="texto-cifrado d-block mt-2">${registro.assinatura}</code>
                            </details>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card border-${corCardIntegridade} h-100">
                        <div class="card-header bg-${corCardIntegridade} bg-opacity-10">
                            <i class="bi bi-check2-circle"></i> <strong>Verificação de Integridade</strong>
                        </div>
                        <div class="card-body">
                            <p class="small mb-2">
                                ${iconeIntegridade} <strong>Status:</strong> ${statusIntegridadeHtml}
                            </p>
                            <div class="small mb-2">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <strong>Hash SHA-256 Original:</strong>
                                    <button type="button" class="btn btn-outline-secondary btn-copiar" data-copiar="${escaparHtml(registro.hash_original)}">
                                        <i class="bi bi-clipboard"></i>
                                    </button>
                                </div>
                                <code class="hash-display">${registro.hash_original}</code>
                            </div>
                            <div class="small mb-0">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <strong>Hash SHA-256 Recebido:</strong>
                                    <button type="button" class="btn btn-outline-secondary btn-copiar" data-copiar="${escaparHtml(registro.hash_recebido)}">
                                        <i class="bi bi-clipboard"></i>
                                    </button>
                                </div>
                                <code class="hash-display">${registro.hash_recebido}</code>
                            </div>
                            ${registro.integridade
                                ? '<p class="small text-success mt-2 mb-0"><i class="bi bi-check-lg"></i> Hashes idênticos = mensagem não foi alterada</p>'
                                : '<p class="small text-danger mt-2 mb-0"><i class="bi bi-x-lg"></i> Hashes diferentes = mensagem foi modificada</p>'
                            }
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else if (registro.adulterada) {
        htmlAssinatura = `
            <div class="alert alert-warning mt-3 mb-0 small">
                <i class="bi bi-exclamation-triangle-fill"></i>
                <strong>Adulteração detectada (modo sem assinatura):</strong>
                ${registro.erro_descriptografia
                    ? "A proteção criptográfica (OAEP/GCM) rejeitou o ciphertext modificado."
                    : `Sem assinatura digital ativa, o destinatário não possui verificação de autenticidade. Hash original: <code class="d-inline">${registro.hash_original}</code> | Hash recebido: <code class="d-inline">${registro.hash_recebido}</code>.`
                }
            </div>
        `;
    }

    const botoesAdulteracao = !registro.adulterada ? `
        <div class="d-flex flex-wrap gap-2 mt-3 pt-2 border-top">
            <button type="button" class="btn btn-sm btn-adulterar-mensagem btn-simular-adulteracao" data-indice="${indice}" data-tipo="mensagem">
                <i class="bi bi-bug-fill"></i> Simular adulteração da mensagem
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger btn-simular-adulteracao" data-indice="${indice}" data-tipo="ciphertext">
                <i class="bi bi-shield-exclamation"></i> Simular adulteração do ciphertext
            </button>
        </div>
    ` : "";

    const badgeModo = registro.modo_cripto === "hibrido"
        ? '<span class="badge text-bg-info"><i class="bi bi-layers-fill"></i> Híbrido (RSA + AES-256-GCM)</span>'
        : '<span class="badge bg-body-tertiary text-body border"><i class="bi bi-lock"></i> RSA Puro</span>';
    const badgeTempos = (registro.tempo_cripto_ms !== undefined && registro.tempo_decripto_ms !== undefined)
        ? `<span class="badge bg-body-tertiary text-body border"><i class="bi bi-stopwatch"></i> Cifrar: ${registro.tempo_cripto_ms} ms | Decifrar: ${registro.tempo_decripto_ms} ms</span>`
        : "";
    const detalhesHibrido = registro.modo_cripto === "hibrido" ? `
        <details class="mt-2">
            <summary class="text-body-secondary small" style="cursor: pointer;">Ver envelope híbrido (chave AES, nonce e tag GCM)</summary>
            <div class="mt-2 small">
                <strong>Chave de sessão AES-256 cifrada com RSA (hex):</strong>
                <code class="texto-cifrado d-block mt-1 mb-2">${registro.chave_aes_cifrada}</code>
                <strong>Nonce GCM:</strong> <code class="d-inline">${registro.nonce}</code><br>
                <strong>Tag GCM:</strong> <code class="d-inline">${registro.tag}</code>
            </div>
        </details>
    ` : "";

    wrapper.innerHTML = `
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-start gap-2 mb-3">
            <div class="d-flex align-items-center flex-wrap gap-2">
                <span class="badge text-bg-${corRemetente}">${iconeRemetente} ${capitalizar(registro.remetente)}</span>
                <i class="bi bi-arrow-right"></i>
                <span class="text-body-secondary small">${iconeDestino} ${capitalizar(registro.destinatario)}</span>
                ${badgeModo}
                ${badgeAdulterada}
            </div>
            <div class="d-flex align-items-center flex-wrap gap-2">
                ${badgeTempos}
                <span class="badge bg-secondary"><i class="bi bi-clock"></i> ${registro.timestamp || new Date().toLocaleTimeString("pt-BR")}</span>
            </div>
        </div>

        <div class="row g-3">
            <div class="col-md-4">
                <div class="card h-100 border-info">
                    <div class="card-header bg-info bg-opacity-10">
                        <i class="bi bi-file-text"></i> <strong>1. Mensagem Original</strong>
                    </div>
                    <div class="card-body">
                        <p class="mb-0">${formatarMensagem(registro.plaintext)}</p>
                        <small class="text-body-secondary d-block mt-2">
                            <i class="bi bi-info-circle"></i> Texto em claro antes da criptografia
                        </small>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card h-100 border-danger">
                    <div class="card-header bg-danger bg-opacity-10 d-flex justify-content-between align-items-center">
                        <span><i class="bi bi-lock-fill"></i> <strong>2. Texto Cifrado</strong></span>
                        <button type="button" class="btn btn-outline-secondary btn-copiar" data-copiar="${escaparHtml(registro.ciphertext)}">
                            <i class="bi bi-clipboard"></i> Copiar
                        </button>
                    </div>
                    <div class="card-body">
                        <code class="texto-cifrado d-block">${registro.ciphertext}</code>
                        <small class="text-body-secondary d-block mt-2">
                            <i class="bi bi-shield-lock"></i> ${registro.modo_cripto === "hibrido" ? `Mensagem cifrada com AES-256-GCM; chave AES protegida pela chave pública de ${capitalizar(registro.destinatario)}` : `Criptografado com a chave pública de ${capitalizar(registro.destinatario)}`}
                        </small>
                        ${detalhesHibrido}
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card h-100 border-${corCardDecifrado}">
                    <div class="card-header bg-${corCardDecifrado} bg-opacity-10">
                        <i class="bi bi-unlock-fill"></i> <strong>3. Mensagem Descriptografada</strong>
                    </div>
                    <div class="card-body">
                        <p class="mb-0">${formatarMensagem(registro.decrypted)}</p>
                        ${alertaErroDecifrar}
                        <small class="text-body-secondary d-block mt-2">
                            <i class="bi bi-key"></i> Descriptografado com a chave privada de ${capitalizar(registro.destinatario)}
                        </small>
                    </div>
                </div>
            </div>
        </div>
        ${htmlAssinatura}
        ${botoesAdulteracao}
    `;

    wrapper.querySelectorAll(".btn-simular-adulteracao").forEach((botao) => {
        botao.addEventListener("click", () => {
            simularAdulteracao(Number(botao.dataset.indice), botao.dataset.tipo);
        });
    });

    wrapper.querySelectorAll(".btn-copiar").forEach((botao) => {
        botao.addEventListener("click", () => {
            copiarTexto(botao.dataset.copiar || "", botao);
        });
    });

    return wrapper;
}

async function lerJsonSeguro(resposta, mensagemPadrao) {
    const contentType = resposta.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        if (resposta.status === 404) {
            throw new Error(
                "Rota não encontrada no servidor (HTTP 404). Reinicie o servidor Flask (python conversa_rsa.py) e recarregue a página."
            );
        }
        throw new Error(`${mensagemPadrao} (HTTP ${resposta.status}).`);
    }

    const dados = await resposta.json();
    if (!resposta.ok) {
        throw new Error(dados.erro || mensagemPadrao);
    }
    return dados;
}

function simularAdulteracao(indice, tipo) {
    fetch("/simular-adulteracao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ indice, tipo }),
    })
        .then((resposta) => lerJsonSeguro(resposta, "Nao foi possivel simular a adulteracao."))
        .then((dados) => {
            atualizarEstado(dados.estado);
            const descricao = tipo === "ciphertext"
                ? "Adulteração do ciphertext simulada! O algoritmo rejeitou o bloco corrompido."
                : "Adulteração da mensagem simulada! Observe a falha na assinatura e integridade.";
            mostrarAlerta("warning", descricao);
        })
        .catch((erro) => {
            mostrarAlerta("danger", erro.message);
        });
}

function renderizarMensagens() {
    mensagensContainer.innerHTML = "";

    if (!estadoAtual.mensagens.length) {
        const vazio = document.createElement("p");
        vazio.className = "text-body-secondary mb-0 small";
        vazio.textContent = "Nenhuma mensagem enviada ainda. Envie uma mensagem acima para visualizar o fluxo criptográfico.";
        mensagensContainer.appendChild(vazio);
        return;
    }

    // Exibe as mensagens mais recentes no topo preservando o índice real no backend
    for (let i = estadoAtual.mensagens.length - 1; i >= 0; i--) {
        mensagensContainer.appendChild(criarRegistroHTML(estadoAtual.mensagens[i], i));
    }
}

function bloquearInterface(bloquear) {
    formularios.forEach((form) => {
        const textarea = form.querySelector("textarea");
        const botao = form.querySelector("button[type='submit']");

        textarea.disabled = bloquear;
        botao.disabled = bloquear;
    });
}

function atualizarEstado(estado) {
    estadoAtual = estado;

    if (statusAssinatura && toggleAssinaturaButton) {
        statusAssinatura.textContent = estadoAtual.modo_assinatura ? "ON" : "OFF";
        toggleAssinaturaButton.className = estadoAtual.modo_assinatura
            ? "btn btn-sm btn-outline-success"
            : "btn btn-sm btn-outline-secondary";
    }
    if (statusHibrido && toggleHibridoButton) {
        const hibrido = Boolean(estadoAtual.modo_hibrido);
        statusHibrido.textContent = hibrido ? "Híbrido (RSA + AES)" : "RSA Puro";
        toggleHibridoButton.className = hibrido
            ? "btn btn-sm btn-info text-dark"
            : "btn btn-sm btn-outline-info";
    }
    if (selectTamanhoChave && estadoAtual.tamanho_chave) {
        selectTamanhoChave.value = String(estadoAtual.tamanho_chave);
    }

    atualizarContadoresBytes();
    renderizarMensagens();
    bloquearInterface(estadoAtual.encerrada);
}

function enviarMensagem(remetente, mensagem, formulario) {
    const botao = formulario.querySelector("button[type='submit']");
    const textarea = formulario.querySelector("textarea");

    botao.disabled = true;
    textarea.disabled = true;

    fetch("/mensagem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remetente, mensagem }),
    })
        .then((resposta) => lerJsonSeguro(resposta, "Erro ao enviar mensagem."))
        .then((dados) => {
            textarea.value = "";
            atualizarEstado(dados.estado);

            if (dados.encerrada) {
                mostrarAlerta("info", "Conversa encerrada. Use Nova conversa para reiniciar.");
            } else {
                mostrarAlerta("success", "Mensagem criptografada e registrada com sucesso.");
            }
        })
        .catch((erro) => {
            mostrarAlerta("danger", erro.message);
        })
        .finally(() => {
            if (!estadoAtual.encerrada) {
                botao.disabled = false;
                textarea.disabled = false;
                textarea.focus();
            }
        });
}

formularios.forEach((formulario) => {
    const textarea = formulario.querySelector("textarea");

    textarea?.addEventListener("input", () => {
        atualizarContadoresBytes();
    });

    textarea?.addEventListener("keydown", (evento) => {
        if (evento.ctrlKey && evento.key === "Enter") {
            evento.preventDefault();
            formulario.requestSubmit();
        }
    });

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const remetente = formulario.dataset.remetente;
        const mensagem = textarea.value.trim();

        if (!mensagem) {
            mostrarAlerta("warning", "Digite uma mensagem antes de enviar.");
            return;
        }

        enviarMensagem(remetente, mensagem, formulario);
    });
});

function reiniciarConversa(tamanhoChave) {
    const bits = Number(tamanhoChave || selectTamanhoChave?.value || 2048);

    resetButton.disabled = true;
    if (selectTamanhoChave) {
        selectTamanhoChave.disabled = true;
    }
    resetButton.innerHTML = `<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Gerando RSA-${bits}...`;
    mostrarAlerta("info", `Gerando novas chaves RSA de ${bits} bits. Aguarde...`);

    fetch("/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tamanho_chave: bits }),
    })
        .then((resposta) => lerJsonSeguro(resposta, "Nao foi possivel reiniciar a conversa."))
        .then((dados) => {
            atualizarEstado(dados.estado);
            carregarInfoChaves();
            const limite = dados.estado.limite_bytes;
            mostrarAlerta(
                "success",
                `Chaves RSA-${dados.estado.tamanho_chave} regeneradas (limite OAEP: ${limite} bytes).`
            );
        })
        .catch((erro) => {
            mostrarAlerta("danger", erro.message);
            if (selectTamanhoChave && estadoAtual.tamanho_chave) {
                selectTamanhoChave.value = String(estadoAtual.tamanho_chave);
            }
        })
        .finally(() => {
            resetButton.disabled = false;
            if (selectTamanhoChave) {
                selectTamanhoChave.disabled = false;
            }
            resetButton.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Nova conversa';

            if (!estadoAtual.encerrada) {
                formularios.forEach((formulario) => {
                    const textarea = formulario.querySelector("textarea");
                    const botao = formulario.querySelector("button[type='submit']");
                    textarea.disabled = false;
                    botao.disabled = false;
                });
            }
        });
}

resetButton?.addEventListener("click", () => {
    reiniciarConversa(selectTamanhoChave?.value);
});

selectTamanhoChave?.addEventListener("change", () => {
    reiniciarConversa(selectTamanhoChave.value);
});

toggleTemaButton?.addEventListener("click", () => {
    const temaAtual = document.documentElement.getAttribute("data-bs-theme") || "dark";
    aplicarTema(temaAtual === "dark" ? "light" : "dark");
});

toggleHibridoButton?.addEventListener("click", () => {
    fetch("/toggle-hibrido", { method: "POST" })
        .then((resposta) => lerJsonSeguro(resposta, "Nao foi possivel alterar o modo de criptografia."))
        .then((dados) => {
            atualizarEstado(dados.estado);
            const msg = dados.estado.modo_hibrido
                ? "Modo Híbrido (RSA + AES-256-GCM) ativado! Mensagens de qualquer tamanho liberadas."
                : `Modo RSA Puro ativado (limite OAEP atual: ${dados.estado.limite_bytes} bytes).`;
            mostrarAlerta("info", msg);
        })
        .catch((erro) => {
            mostrarAlerta("danger", erro.message);
        });
});

benchmarkButton?.addEventListener("click", () => {
    const incluir4096 = Boolean(checkIncluir4096?.checked);
    benchmarkButton.disabled = true;
    benchmarkButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Executando...';
    if (benchmarkResultado) {
        benchmarkResultado.innerHTML = `<span class="text-body-secondary">Medindo tempos${incluir4096 ? " (incluindo 4096 bits, aguarde alguns segundos)" : ""}...</span>`;
    }

    fetch("/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ incluir_4096: incluir4096 }),
    })
        .then((resposta) => lerJsonSeguro(resposta, "Nao foi possivel executar o benchmark."))
        .then((dados) => {
            if (!benchmarkResultado) {
                return;
            }
            const linhas = dados.resultados.map((r) => `
                <tr>
                    <td><strong>RSA-${r.bits}</strong></td>
                    <td>${r.limite_rsa_bytes} bytes</td>
                    <td>${r.geracao_ms} ms</td>
                    <td>${r.rsa_cripto_ms} ms</td>
                    <td>${r.rsa_decripto_ms} ms</td>
                    <td>${r.hibrido_cripto_ms} ms</td>
                    <td>${r.hibrido_decripto_ms} ms</td>
                    <td>${r.assinar_ms} ms</td>
                    <td>${r.verificar_ms} ms</td>
                </tr>
            `).join("");

            benchmarkResultado.innerHTML = `
                <div class="table-responsive">
                    <table class="table table-sm table-striped table-bordered mb-0 align-middle">
                        <thead>
                            <tr>
                                <th>Chave</th>
                                <th>Limite RSA Puro</th>
                                <th>Gerar Par</th>
                                <th>RSA Cifrar</th>
                                <th>RSA Decifrar</th>
                                <th>Híbrido Cifrar</th>
                                <th>Híbrido Decifrar</th>
                                <th>Assinar</th>
                                <th>Verificar</th>
                            </tr>
                        </thead>
                        <tbody>${linhas}</tbody>
                    </table>
                </div>
            `;
        })
        .catch((erro) => {
            mostrarAlerta("danger", erro.message);
            if (benchmarkResultado) {
                benchmarkResultado.textContent = "Erro ao executar o benchmark.";
            }
        })
        .finally(() => {
            benchmarkButton.disabled = false;
            benchmarkButton.innerHTML = '<i class="bi bi-play-fill"></i> Executar Benchmark';
        });
});

toggleAssinaturaButton?.addEventListener("click", () => {
    fetch("/toggle-assinatura", { method: "POST" })
        .then((resposta) => lerJsonSeguro(resposta, "Nao foi possivel alterar o modo de assinatura."))
        .then((dados) => {
            atualizarEstado(dados.estado);
            const status = dados.estado.modo_assinatura ? "ativada" : "desativada";
            mostrarAlerta("info", `Assinatura digital ${status}.`);
        })
        .catch((erro) => {
            mostrarAlerta("danger", erro.message);
        });
});

function renderizarInfoChave(container, dados) {
    if (!container || !dados) {
        return;
    }

    container.innerHTML = `
        <div class="d-flex flex-wrap gap-2 mb-2">
            <span class="badge text-bg-secondary"><i class="bi bi-cpu"></i> ${escaparHtml(String(dados.tamanho_bits))} bits</span>
            <span class="badge text-bg-secondary"><i class="bi bi-superscript"></i> Expoente (e): ${escaparHtml(String(dados.expoente))}</span>
            ${dados.fingerprint ? `<span class="badge text-bg-info"><i class="bi bi-fingerprint"></i> ID: ${escaparHtml(String(dados.fingerprint))}</span>` : ""}
        </div>
        <div>
            <strong>Módulo (n):</strong>
            <code class="chave-modulo d-block mt-1">${escaparHtml(String(dados.modulo))}</code>
        </div>
    `;
}

function carregarInfoChaves() {
    fetch("/info-chaves")
        .then((resposta) => lerJsonSeguro(resposta, "Nao foi possivel carregar metadados das chaves."))
        .then((dados) => {
            renderizarInfoChave(infoChavesFernanda, dados.fernanda);
            renderizarInfoChave(infoChavesFrank, dados.frank);
        })
        .catch((erro) => {
            console.error(erro);
            if (infoChavesFernanda) {
                infoChavesFernanda.textContent = "Erro ao carregar metadados da chave.";
            }
            if (infoChavesFrank) {
                infoChavesFrank.textContent = "Erro ao carregar metadados da chave.";
            }
        });
}

inicializarTema();
atualizarEstado(estadoAtual);
carregarInfoChaves();
