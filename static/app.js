const estadoScript = document.getElementById("estado-inicial");
let estadoAtual = { mensagens: [], encerrada: false };

if (estadoScript?.textContent) {
    try {
        estadoAtual = JSON.parse(estadoScript.textContent);
    } catch (erro) {
        console.error("Nao foi possivel ler o estado inicial", erro);
    }
}

const mensagensContainer = document.getElementById("mensagens");
const alerta = document.getElementById("alerta");
const resetButton = document.getElementById("btn-reset");
const selectTamanhoChave = document.getElementById("select-tamanho-chave");
const toggleHibridoButton = document.getElementById("btn-toggle-hibrido");
const statusHibrido = document.getElementById("status-hibrido");
const toggleAssinaturaButton = document.getElementById("btn-toggle-assinatura");
const statusAssinatura = document.getElementById("status-assinatura");
const benchmarkButton = document.getElementById("btn-benchmark");
const checkIncluir4096 = document.getElementById("check-incluir-4096");
const benchmarkResultado = document.getElementById("benchmark-resultado");
const infoChavesFernanda = document.getElementById("info-chaves-fernanda");
const infoChavesFrank = document.getElementById("info-chaves-frank");
const formularios = document.querySelectorAll("form[data-remetente]");

function escaparHtml(texto) {
    return texto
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
    alerta.textContent = "";
    alerta.className = "alert d-none";

    if (!mensagem) {
        return;
    }

    alerta.classList.remove("d-none");
    alerta.classList.add(`alert-${tipo}`);
    alerta.textContent = mensagem;
}

function criarRegistroHTML(registro, indice) {
    const wrapper = document.createElement("div");
    wrapper.className = registro.adulterada
        ? "registro shadow border border-danger rounded p-3 bg-white"
        : "registro shadow border rounded p-3 bg-white";

    if (registro.evento === "sair") {
        wrapper.innerHTML = `
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-start gap-2">
                <span class="badge text-bg-secondary">${capitalizar(registro.remetente)}</span>
                <span class="text-muted small">Conversa encerrada</span>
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
    
    let htmlAssinatura = '';
    if (registro.assinatura) {
        const iconeAssinatura = registro.assinatura_valida 
            ? '<i class="bi bi-check-circle-fill text-success"></i>' 
            : '<i class="bi bi-x-circle-fill text-danger"></i>';
        const statusAssinatura = registro.assinatura_valida 
            ? '<span class="badge bg-success">Válida</span>' 
            : '<span class="badge bg-danger">Inválida</span>';
        
        const iconeIntegridade = registro.integridade 
            ? '<i class="bi bi-shield-check text-success"></i>' 
            : '<i class="bi bi-shield-x text-danger"></i>';
        const statusIntegridade = registro.integridade 
            ? '<span class="badge bg-success">Preservada</span>' 
            : '<span class="badge bg-danger">Comprometida</span>';

        const corCardAssinatura = registro.assinatura_valida ? "success" : "danger";
        const corCardIntegridade = registro.integridade ? "warning" : "danger";

        htmlAssinatura = `
            <div class="row mt-3 pt-3 border-top">
                <div class="col-md-6 mb-3 mb-md-0">
                    <div class="card border-${corCardAssinatura}">
                        <div class="card-header bg-${corCardAssinatura} bg-opacity-10">
                            <i class="bi bi-pen-fill"></i> <strong>Assinatura Digital</strong>
                        </div>
                        <div class="card-body">
                            <p class="small mb-2">
                                ${iconeAssinatura} <strong>Status:</strong> ${statusAssinatura}
                            </p>
                            <p class="small mb-2">
                                <strong>Garantias:</strong>
                            </p>
                            <ul class="small mb-2">
                                <li><strong>Autenticidade:</strong> ${registro.assinatura_valida ? `Confirma que ${capitalizar(registro.remetente)} enviou a mensagem` : "Falhou — assinatura não corresponde à mensagem recebida"}</li>
                                <li><strong>Não-repúdio:</strong> ${registro.assinatura_valida ? `${capitalizar(registro.remetente)} não pode negar o envio` : "Comprometido devido à adulteração detectada"}</li>
                            </ul>
                            <details>
                                <summary class="text-muted small" style="cursor: pointer;">Ver assinatura (hex)</summary>
                                <code class="texto-cifrado d-block mt-2">${registro.assinatura}</code>
                            </details>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card border-${corCardIntegridade}">
                        <div class="card-header bg-${corCardIntegridade} bg-opacity-10">
                            <i class="bi bi-check2-circle"></i> <strong>Verificação de Integridade</strong>
                        </div>
                        <div class="card-body">
                            <p class="small mb-2">
                                ${iconeIntegridade} <strong>Status:</strong> ${statusIntegridade}
                            </p>
                            <p class="small mb-2">
                                <strong>Hash SHA-256 Original:</strong><br>
                                <code class="hash-display">${registro.hash_original}</code>
                            </p>
                            <p class="small mb-0">
                                <strong>Hash SHA-256 Recebido:</strong><br>
                                <code class="hash-display">${registro.hash_recebido}</code>
                            </p>
                            ${registro.integridade ? 
                                '<p class="small text-success mt-2 mb-0"><i class="bi bi-check-lg"></i> Hashes idênticos = mensagem não foi alterada</p>' : 
                                '<p class="small text-danger mt-2 mb-0"><i class="bi bi-x-lg"></i> Hashes diferentes = mensagem foi modificada</p>'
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
                    ? "O padding RSA-OAEP rejeitou o ciphertext modificado."
                    : `Sem assinatura digital ativa, o destinatário não possui verificação de autenticidade. Hash original: <code>${registro.hash_original}</code> | Hash recebido: <code>${registro.hash_recebido}</code>.`
                }
            </div>
        `;
    }

    const botoesAdulteracao = !registro.adulterada ? `
        <div class="d-flex flex-wrap gap-2 mt-3 pt-2 border-top">
            <button type="button" class="btn btn-sm btn-outline-warning btn-simular-adulteracao" data-indice="${indice}" data-tipo="mensagem">
                <i class="bi bi-bug-fill"></i> Simular adulteração da mensagem
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger btn-simular-adulteracao" data-indice="${indice}" data-tipo="ciphertext">
                <i class="bi bi-shield-exclamation"></i> Simular adulteração do ciphertext
            </button>
        </div>
    ` : "";

    const badgeModo = registro.modo_cripto === "hibrido"
        ? '<span class="badge text-bg-info"><i class="bi bi-layers-fill"></i> Híbrido (RSA + AES-256-GCM)</span>'
        : '<span class="badge text-bg-light border text-dark"><i class="bi bi-lock"></i> RSA Puro</span>';
    const badgeTempos = (registro.tempo_cripto_ms !== undefined && registro.tempo_decripto_ms !== undefined)
        ? `<span class="badge bg-light text-dark border"><i class="bi bi-stopwatch"></i> Cifrar: ${registro.tempo_cripto_ms} ms | Decifrar: ${registro.tempo_decripto_ms} ms</span>`
        : "";
    const detalhesHibrido = registro.modo_cripto === "hibrido" ? `
        <details class="mt-2">
            <summary class="text-muted small" style="cursor: pointer;">Ver envelope híbrido (chave AES cifrada, nonce e tag GCM)</summary>
            <div class="mt-2 small">
                <strong>Chave de sessão AES-256 cifrada com RSA (hex):</strong>
                <code class="texto-cifrado d-block mt-1 mb-2">${registro.chave_aes_cifrada}</code>
                <strong>Nonce GCM (hex):</strong> <code class="d-inline">${registro.nonce}</code><br>
                <strong>Tag GCM (hex):</strong> <code class="d-inline">${registro.tag}</code>
            </div>
        </details>
    ` : "";

    wrapper.innerHTML = `
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-start gap-2 mb-3">
            <div class="d-flex align-items-center flex-wrap gap-2">
                <span class="badge text-bg-${corRemetente}">${iconeRemetente} ${capitalizar(registro.remetente)}</span>
                <i class="bi bi-arrow-right"></i>
                <span class="text-muted small">${iconeDestino} ${capitalizar(registro.destinatario)}</span>
                ${badgeModo}
                ${badgeAdulterada}
            </div>
            <div class="d-flex align-items-center flex-wrap gap-2">
                ${badgeTempos}
                <span class="badge bg-secondary"><i class="bi bi-clock"></i> ${registro.timestamp || new Date().toLocaleTimeString('pt-BR')}</span>
            </div>
        </div>
        
        <div class="row">
            <div class="col-md-4 mb-3 mb-md-0">
                <div class="card h-100 border-info">
                    <div class="card-header bg-info bg-opacity-10">
                        <i class="bi bi-file-text"></i> <strong>1. Mensagem Original</strong>
                    </div>
                    <div class="card-body">
                        <p class="mb-0">${formatarMensagem(registro.plaintext)}</p>
                        <small class="text-muted d-block mt-2">
                            <i class="bi bi-info-circle"></i> Texto em claro antes da criptografia
                        </small>
                    </div>
                </div>
            </div>
            <div class="col-md-4 mb-3 mb-md-0">
                <div class="card h-100 border-danger">
                    <div class="card-header bg-danger bg-opacity-10">
                        <i class="bi bi-lock-fill"></i> <strong>2. Texto Cifrado</strong>
                    </div>
                    <div class="card-body">
                        <code class="texto-cifrado d-block">${registro.ciphertext}</code>
                        <small class="text-muted d-block mt-2">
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
                        <small class="text-muted d-block mt-2">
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
                ? "Adulteração do ciphertext simulada! O padding RSA-OAEP rejeitou o bloco corrompido."
                : "Adulteração da mensagem simulada! Observe a falha na verificação de assinatura e integridade.";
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
        vazio.className = "text-muted mb-0";
        vazio.textContent = "Nenhuma mensagem enviada ainda.";
        mensagensContainer.appendChild(vazio);
        return;
    }

    estadoAtual.mensagens.forEach((registro, indice) => {
        mensagensContainer.appendChild(criarRegistroHTML(registro, indice));
    });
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
    
    // Atualizar status da assinatura digital
    if (statusAssinatura) {
        statusAssinatura.textContent = estadoAtual.modo_assinatura ? "ON" : "OFF";
        toggleAssinaturaButton.className = estadoAtual.modo_assinatura 
            ? "btn btn-outline-success" 
            : "btn btn-outline-secondary";
    }
    if (statusHibrido && toggleHibridoButton) {
        const hibrido = Boolean(estadoAtual.modo_hibrido);
        statusHibrido.textContent = hibrido ? "Híbrido (RSA + AES)" : "RSA Puro";
        toggleHibridoButton.className = hibrido
            ? "btn btn-info text-dark"
            : "btn btn-outline-dark";
    }
    if (selectTamanhoChave && estadoAtual.tamanho_chave) {
        selectTamanhoChave.value = String(estadoAtual.tamanho_chave);
    }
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
        .then(async (resposta) => {
            const dados = await resposta.json();
            if (!resposta.ok) {
                throw new Error(dados.erro || "Erro ao enviar mensagem.");
            }
            return dados;
        })
        .then((dados) => {
            atualizarEstado(dados.estado);
            textarea.value = "";

            if (dados.encerrada) {
                mostrarAlerta("info", "Conversa encerrada. Use Nova conversa para reiniciar.");
            } else {
                mostrarAlerta("success", "Mensagem registrada com sucesso.");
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
    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const remetente = formulario.dataset.remetente;
        const textarea = formulario.querySelector("textarea");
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
    mostrarAlerta("info", `Gerando novas chaves RSA de ${bits} bits. Isso pode levar alguns segundos...`);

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
                `Nova conversa iniciada! Chaves RSA de ${dados.estado.tamanho_chave} bits regeneradas (limite OAEP: ${limite} bytes por mensagem).`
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

toggleHibridoButton?.addEventListener("click", () => {
    fetch("/toggle-hibrido", { method: "POST" })
        .then((resposta) => lerJsonSeguro(resposta, "Nao foi possivel alterar o modo de criptografia."))
        .then((dados) => {
            atualizarEstado(dados.estado);
            const msg = dados.estado.modo_hibrido
                ? "Modo Híbrido (RSA + AES-256-GCM) ativado! Agora você pode enviar mensagens de qualquer tamanho."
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
        benchmarkResultado.innerHTML = `<span class="text-muted">Medindo tempos${incluir4096 ? " (incluindo 4096 bits, aguarde alguns segundos)" : ""}...</span>`;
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
                        <thead class="table-light">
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
        .then(async (resposta) => {
            const dados = await resposta.json();
            if (!resposta.ok) {
                throw new Error("Nao foi possivel alterar o modo de assinatura.");
            }
            return dados;
        })
        .then((dados) => {
            atualizarEstado(dados.estado);
            const status = dados.estado.modo_assinatura ? "ativada" : "desativada";
            mostrarAlerta("info", `Assinatura digital ${status}. ${dados.estado.modo_assinatura ? 'As mensagens incluirão assinatura e verificação de integridade.' : 'As mensagens não incluirão assinatura.'}`);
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
            <span class="badge text-bg-dark"><i class="bi bi-cpu"></i> ${escaparHtml(String(dados.tamanho_bits))} bits</span>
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
        .then(async (resposta) => {
            if (!resposta.ok) {
                throw new Error("Nao foi possivel carregar metadados das chaves.");
            }
            return resposta.json();
        })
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

atualizarEstado(estadoAtual);
carregarInfoChaves();
