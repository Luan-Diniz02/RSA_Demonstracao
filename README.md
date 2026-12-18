# Sistema Didático de Criptografia Assimétrica RSA

<div align="center">

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![PyCryptodome](https://img.shields.io/badge/PyCryptodome-00599C?style=for-the-badge&logo=letsencrypt&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap_5-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)

<br>

![Demonstração do Sistema Didático RSA](docs/images/demo.gif)

</div>

## Sobre o Projeto

Aplicação educacional desenvolvida para a disciplina de **Segurança de Sistemas Computacionais** que simula uma comunicação segura entre dois participantes (**Fernanda** e **Frank**). Permite a estudantes e professores visualizar, em tempo real, como criptografia assimétrica, criptografia híbrida, assinatura digital e funções hash atuam juntos para garantir confidencialidade, autenticidade, integridade e não-repúdio.

> [!WARNING]
> Projeto de finalidade estritamente didática: executa em memória local, regenera chaves a cada sessão e não deve ser utilizado em produção.

## Funcionalidades

- **Fluxo completo na linha do tempo:** exibe cada mensagem nas etapas *Original → Cifrado → Descriptografado*, com ordenação mais recente no topo, tempos de operação e cópia rápida de dados.
- **Assinatura digital e integridade:** alternância em tempo real da assinatura digital com exibição dos hashes SHA-256 original e recebido.
- **Simulação prática de ataques:** permite adulterar a mensagem recebida ou o texto cifrado diretamente na interface para observar a invalidação da assinatura, divergência de hashes e rejeição criptográfica.
- **Chaves configuráveis e metadados:** seletor de 1024, 2048 ou 4096 bits com contador de bytes UTF-8 em tempo real e painel com módulo, expoente e fingerprint das chaves públicas ativas.
- **Modo híbrido e benchmark:** alternância entre RSA puro e criptografia híbrida (sem limite de tamanho de mensagem), além de benchmark comparativo de desempenho entre tamanhos de chave.
- **Interface web e CLI:** interface web com modo escuro padrão (e alternância para modo claro), acompanhada de uma versão simplificada em linha de comando.

## Capturas de Tela

| Modo Escuro (Padrão) | Simulação de Adulteração |
| :---: | :---: |
| ![Modo Escuro](docs/images/demo-dark.png) | ![Simulação de Adulteração](docs/images/demo-adulteracao.png) |
| **Modo Híbrido e Benchmark** | **Modo Claro** |
| ![Modo Híbrido e Benchmark](docs/images/demo-hibrido-benchmark.png) | ![Modo Claro](docs/images/demo-light.png) |

## Arquitetura e Destaques Técnicos

**Stack:** Python 3.10+ (runtime), Flask (servidor web e API REST), PyCryptodome (operações criptográficas) e Bootstrap 5 (interface responsiva com tema dark/light nativo).

- **Núcleo criptográfico desacoplado:** todas as primitivas (`RSA`, `PKCS1_OAEP`, `AES-256-GCM`, `PKCS#1 v1.5` + `SHA-256` e benchmark) ficam isoladas da camada web e reutilizadas tanto pela interface HTTP quanto pela CLI.
- **Envelope híbrido autenticado:** no modo híbrido, uma chave de sessão aleatória AES-256 cifra o conteúdo em modo GCM (com nonce e tag de autenticação) enquanto o RSA protege apenas a chave de sessão, eliminando o teto de bloco do RSA puro (`86`, `214` ou `470` bytes em UTF-8 para 1024, 2048 e 4096 bits).
- **Verificação real de adulteração:** a simulação de ataque reexecuta a verificação de assinatura sobre o texto recebido e a decifragem OAEP/GCM sobre o ciphertext corrompido, demonstrando falhas criptográficas reais sem mockar resultados.
- **Cobertura de testes automatizados:** 26 testes unitários (`unittest`) validam geração de chaves, limites OAEP, modo híbrido, detecção de adulteração e todos os endpoints da API.
- **Mídia reprodutível:** o script [scripts/gerar_capturas.py](scripts/gerar_capturas.py) sobe o servidor em porta efêmera e regenera as capturas PNG e o GIF via Playwright e Pillow.

<details>
<summary><strong>Referência de Endpoints da API (Flask)</strong></summary>

| Método | Rota | Função |
| :--- | :--- | :--- |
| `GET` | `/` | Renderiza a interface web |
| `POST` | `/mensagem` | Processa envio (`{"remetente": "fernanda" \| "frank", "mensagem": "..."}`) |
| `POST` | `/reset` | Regenera chaves e limpa o histórico (`{"tamanho_chave": 1024 \| 2048 \| 4096}`) |
| `POST` | `/toggle-assinatura` | Alterna assinatura digital (`ON` / `OFF`) |
| `POST` | `/toggle-hibrido` | Alterna entre RSA puro e modo híbrido (`RSA + AES-256-GCM`) |
| `POST` | `/simular-adulteracao` | Simula adulteração (`{"indice": 0, "tipo": "mensagem" \| "ciphertext"}`) |
| `POST` | `/benchmark` | Executa benchmark em ms (`{"incluir_4096": true \| false}`) |
| `GET` | `/estado` | Retorna estado público atual da sessão |
| `GET` | `/info-chaves` | Retorna módulo (prefixo), expoente, bits e fingerprint das chaves públicas |

</details>

## Como Executar

**Pré-requisito:** Python 3.10+.

```bash
# 1. (Opcional) Crie e ative um ambiente virtual
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # Windows (PowerShell)
# source .venv/bin/activate    # Linux/macOS

# 2. Instale as dependências
pip install -r requirements.txt

# 3. Execute a interface web (acesse http://127.0.0.1:5000)
python conversa_rsa.py
```

**Comandos adicionais:**

```bash
python conversa_cli.py                         # Versão CLI (somente RSA puro)
python -m unittest discover -s tests -v        # Suíte de testes unitários
python scripts/gerar_capturas.py               # Regenerar prints e GIF (requer playwright e pillow)
```

**Documentação complementar:** [Guia Rápido de Uso](docs/GUIA_RAPIDO.md) • [Exemplos Educacionais](docs/EXEMPLOS_EDUCACIONAIS.md)

## Licença e Autor

Desenvolvido por **Luan Diniz** ([@Luan-Diniz02](https://github.com/Luan-Diniz02)) sob a **Licença MIT** — consulte [LICENSE](LICENSE).
