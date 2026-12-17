# Sistema Didático de Criptografia Assimétrica RSA

<div align="center">

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![PyCryptodome](https://img.shields.io/badge/PyCryptodome-00599C?style=for-the-badge&logo=letsencrypt&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap_5-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)

**Demonstração interativa de Criptografia Assimétrica RSA, Modo Híbrido (AES-256-GCM), Assinatura Digital e Integridade com SHA-256**

[Sobre](#sobre) • [Demonstração](#demonstração-visual) • [Funcionalidades](#funcionalidades) • [Como Executar](#como-executar) • [Estrutura](#estrutura-do-projeto) • [API](#endpoints-da-api-web) • [Documentação](#documentação-complementar)

</div>

---

## Sobre

Projeto educacional desenvolvido para a disciplina de **Segurança de Sistemas Computacionais**, demonstrando na prática o funcionamento do algoritmo **RSA (Rivest-Shamir-Adleman)**, **criptografia híbrida (RSA + AES-256-GCM)**, **Assinatura Digital** e **verificação de integridade via hash SHA-256**.

A aplicação simula uma conversa segura entre **Fernanda** e **Frank**, exibindo em tempo real:
- **Mensagem original** (texto em claro)
- **Texto cifrado** (ciphertext em hexadecimal, usando RSA `PKCS1_OAEP` ou envelope híbrido `RSA + AES-256-GCM`)
- **Mensagem descriptografada** (recuperada com a chave privada do destinatário)
- **Assinatura digital** (`PKCS#1 v1.5` com SHA-256) e verificação de autenticidade/não-repúdio
- **Verificação de integridade** (comparação entre hash SHA-256 original e recebido)

---

## Demonstração Visual

### Fluxo Completo (GIF)

![Demonstração do Sistema Didático RSA](docs/images/demo.gif)

### Capturas de Tela

<details open>
<summary><strong>Interface Principal (Modo Escuro Padrão) — RSA-2048 + Assinatura Digital</strong></summary>

![Modo Escuro](docs/images/demo-dark.png)

</details>

<details>
<summary><strong>Simulação de Adulteração — Assinatura Inválida e Hashes Divergentes</strong></summary>

![Simulação de Adulteração](docs/images/demo-adulteracao.png)

</details>

<details>
<summary><strong>Modo Híbrido (RSA + AES-256-GCM) e Benchmark de Desempenho</strong></summary>

![Modo Híbrido e Benchmark](docs/images/demo-hibrido-benchmark.png)

</details>

<details>
<summary><strong>Modo Claro</strong></summary>

![Modo Claro](docs/images/demo-light.png)

</details>

> [!TIP]
> Todas as capturas acima e o GIF podem ser regenerados automaticamente com:
> ```bash
> pip install playwright pillow
> python scripts/gerar_capturas.py
> ```

---

## Funcionalidades

### Interface Web (`conversa_rsa.py`)
- Chat interativo entre **Fernanda** (azul) e **Frank** (verde), com modo escuro padrão e alternador Claro/Escuro
- Visualização passo a passo na linha do tempo: `Original → Cifrado → Descriptografado` (mais recentes no topo)
- Botão para ativar/desativar **Assinatura Digital** em tempo real
- Verificação de **integridade** com exibição dos hashes SHA-256 original e recebido e botões de cópia rápida
- Botão **Nova conversa** e seletor de **tamanho de chave RSA** (`1024`, `2048` ou `4096` bits) com limite de bytes OAEP ajustado automaticamente (`86`, `214` ou `470` bytes) e contador de bytes UTF-8 em tempo real
- Painel **Chaves Públicas RSA Ativas** exibindo tamanho em bits, expoente `e`, prefixo do módulo `n` e fingerprint SHA-256 (atualizado automaticamente ao iniciar nova conversa)
- Simulação prática de **adulteração da mensagem** ou **do ciphertext** diretamente em cada card da linha do tempo (demonstrando falha na assinatura, hash divergente e rejeição do padding RSA-OAEP / tag AES-256-GCM)
- **Modo Híbrido (RSA + AES-256-GCM)** ativável em tempo real para mensagens de qualquer tamanho, exibindo chave de sessão cifrada, nonce, tag GCM e tempos de cifragem/decifragem
- **Benchmark de desempenho** integrado comparando `RSA-1024`, `RSA-2048` (e opcionalmente `RSA-4096`) em geração de chaves, RSA puro, híbrido e assinatura digital

### Interface CLI (`conversa_cli.py`)
- Conversa interativa no terminal entre Fernanda e Frank
- Demonstração direta de geração de chaves, criptografia e descriptografia RSA
- Comando `sair` para encerrar a sessão

> [!NOTE]
> O modo CLI foca exclusivamente em criptografia e descriptografia RSA. Os recursos de assinatura digital, modo híbrido, simulação de adulteração e benchmark estão disponíveis no modo Web.

---

## Tecnologias e Algoritmos

- **Backend:** Python 3.10+ e Flask (`>=2.2,<3.0`)
- **Criptografia:** PyCryptodome (`>=3.19,<4.0`)
  - **RSA (1024 / 2048 / 4096 bits):** geração de pares de chaves (pública e privada)
  - **PKCS1_OAEP:** padding seguro para cifragem/decifragem RSA
  - **AES-256-GCM:** criptografia autenticada usada no modo híbrido
  - **PKCS#1 v1.5 + SHA-256:** assinatura digital e verificação
  - **SHA-256:** função hash criptográfica para verificação de integridade
- **Frontend:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5.3 e Bootstrap Icons

---

## Como Executar

### Pré-requisitos

```bash
# Verifique a versão do Python (3.10+)
python --version

# (Opcional) Crie e ative um ambiente virtual
python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
source .venv/bin/activate

# Instale as dependências
pip install -r requirements.txt
```

### 1. Modo Web (Interface Visual)

```bash
python conversa_rsa.py
```

Acesse no navegador: `http://127.0.0.1:5000`

### 2. Modo CLI (Linha de Comando)

```bash
python conversa_cli.py
```

**Exemplo de saída:**
```text
--- 1. Geracao do Par de Chaves (Fernanda e Frank) ---
Frank e Fernanda compartilham suas chaves publicas.

Fernanda -> Frank: Olá Frank!
Mensagem criptografada por Fernanda:
3a4f5b2c1d...
Frank leu: Olá Frank!

Frank -> Fernanda: sair
Frank encerrou a conversa.
```

### 3. Executar os Testes Unitários

```bash
python -m unittest discover -s tests -v
```

---

## Estrutura do Projeto

```text
RSA/
├── README.md                      # Documentação principal
├── LICENSE                        # Licença MIT
├── requirements.txt               # Dependências Python
├── .gitignore                     # Arquivos ignorados pelo Git
├── rsa_utils.py                   # Funções RSA, híbrido (AES-256-GCM), assinatura, hash e benchmark
├── conversa_rsa.py                # Aplicação Web Flask e rotas da API
├── conversa_cli.py                # Versão de linha de comando (CLI)
├── templates/
│   └── index.html                 # Interface web principal
├── static/
│   ├── app.js                     # Lógica do frontend e chamadas à API
│   └── styles.css                 # Estilos customizados (dark/light)
├── docs/
│   ├── GUIA_RAPIDO.md             # Tutorial passo a passo e roteiro de apresentação
│   ├── EXEMPLOS_EDUCACIONAIS.md   # Roteiros didáticos, atividades e FAQ
│   └── images/                    # Capturas de tela e GIF gerados automaticamente
├── scripts/
│   └── gerar_capturas.py          # Script Playwright + Pillow para gerar prints e GIF
└── tests/
    └── test_rsa_utils.py          # Testes unitários do módulo criptográfico e da API
```

---

## Endpoints da API Web

O servidor Flask ([conversa_rsa.py](conversa_rsa.py)) expõe as seguintes rotas:

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/` | Renderiza a interface web principal ([templates/index.html](templates/index.html)) |
| `POST` | `/mensagem` | Envia uma mensagem (`{"remetente": "fernanda" \| "frank", "mensagem": "..."}`), cifra, decifra e (se ativo) assina e valida integridade |
| `POST` | `/reset` | Regenera os pares de chaves RSA e reinicia o histórico (aceita opcionalmente `{"tamanho_chave": 1024 \| 2048 \| 4096}`) |
| `POST` | `/toggle-assinatura` | Alterna o modo de assinatura digital (`ON` / `OFF`) |
| `POST` | `/toggle-hibrido` | Alterna entre **RSA Puro** (`PKCS1_OAEP`) e **Modo Híbrido** (`RSA + AES-256-GCM`) |
| `POST` | `/benchmark` | Executa benchmark de desempenho em `ms` para `1024` e `2048` bits (aceita `{"incluir_4096": true}`) |
| `POST` | `/simular-adulteracao` | Simula adulteração de uma mensagem enviada (`{"indice": 0, "tipo": "mensagem" \| "ciphertext"}`) para demonstrar detecção de integridade, assinatura inválida e rejeição OAEP/GCM |
| `GET` | `/estado` | Retorna o estado público atual da conversa (`mensagens`, `encerrada`, `modo_assinatura`, `modo_hibrido`, `tamanho_chave`, `limite_bytes`) |
| `GET` | `/info-chaves` | Retorna metadados educacionais das chaves públicas (prefixo do módulo `n`, expoente `e`, tamanho em bits e fingerprint SHA-256) |

---

## Conceitos Demonstrados

### Os 4 Pilares da Segurança
1. **Confidencialidade (RSA-OAEP / AES-256-GCM):** a mensagem é cifrada com a chave pública do destinatário e só pode ser decifrada com sua chave privada.
2. **Autenticidade (Assinatura Digital):** o remetente assina a mensagem com sua chave privada; o destinatário confirma a autoria usando a chave pública do remetente.
3. **Integridade (SHA-256):** o hash SHA-256 é calculado antes do envio e após a descriptografia; hashes idênticos comprovam ausência de adulteração.
4. **Não-repúdio:** como apenas o remetente detém sua chave privada, não pode negar a autoria de uma mensagem com assinatura válida.

### Fluxo de Comunicação

```text
[Remetente]
  1. Escreve a mensagem
  2. Calcula hash SHA-256
  3. (Se ativo) Assina o hash com sua chave privada
  4. Criptografa a mensagem com a chave pública do destinatário
        ↓
[Destinatário]
  5. Descriptografa com sua chave privada
  6. (Se ativo) Verifica a assinatura com a chave pública do remetente
  7. Calcula o hash da mensagem recebida e compara com o original
```

### Matemática Simplificada

$$C = M^e \bmod n \quad \text{(Criptografar)}$$

$$M = C^d \bmod n \quad \text{(Descriptografar)}$$

Onde $M$ é a mensagem, $C$ é o texto cifrado, $(e, n)$ é a chave pública e $(d, n)$ é a chave privada. Na prática, este projeto usa padding `PKCS1_OAEP`, limitando cada mensagem no modo RSA puro a `86`, `214` ou `470` bytes em UTF-8 (para chaves de 1024, 2048 e 4096 bits, respectivamente). Para mensagens maiores, o modo híbrido combina RSA com AES-256-GCM.

---

## Documentação Complementar

- [Guia Rápido de Uso](docs/GUIA_RAPIDO.md) — passo a passo de testes na interface e roteiro cronometrado para apresentações
- [Exemplos Educacionais](docs/EXEMPLOS_EDUCACIONAIS.md) — 7 roteiros didáticos, cenários teóricos de ataque, atividades práticas e perguntas frequentes

---

## Roadmap

- [x] Criptografia e descriptografia RSA-2048 (`PKCS1_OAEP`)
- [x] Assinatura digital (`PKCS#1 v1.5` + SHA-256) e verificação de integridade
- [x] Testes unitários automatizados
- [x] Exibir metadados das chaves públicas na interface usando `/info-chaves`
- [x] Permitir simulação prática de adulteração de ciphertext/mensagem na interface
- [x] Implementar tamanhos de chave configuráveis (1024, 2048, 4096 bits)
- [x] Adicionar benchmark de desempenho e modo de criptografia híbrida (RSA + AES)

---

## Aviso Educacional

> [!WARNING]
> Este projeto tem **finalidade estritamente didática** e **não deve ser utilizado em ambiente de produção**:
> - Simula comunicação local em memória (sem persistência ou transporte em rede real).
> - As chaves são regeneradas a cada inicialização ou ao clicar em **Nova conversa**.

---

## Autor

**Luan Diniz** — [@Luan-Diniz02](https://github.com/Luan-Diniz02)  
Desenvolvido para a disciplina de **Segurança de Sistemas Computacionais**.

---

## Licença

Este projeto está licenciado sob a **Licença MIT** — consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
