# Guia Rápido de Uso

## Como Iniciar o Sistema

1. **Instalar dependências** (se ainda não instalou):
   ```bash
   pip install -r requirements.txt
   ```

2. **Executar o servidor web**:
   ```bash
   python conversa_rsa.py
   ```

3. **Abrir no navegador**:
   - `http://localhost:5000` ou `http://127.0.0.1:5000`

> [!NOTE]
> Alternativa via terminal (CLI): execute `python conversa_cli.py` para testar apenas a criptografia e descriptografia RSA no terminal.

---

## Guia Passo a Passo para Teste

### 1. Teste Básico — Criptografia RSA

1. **Digite uma mensagem** no campo de Fernanda (ou use `Ctrl + Enter` para enviar):
   - Exemplo: `"Olá Frank, esta é uma mensagem secreta!"`
2. **Clique em "Enviar e Criptografar"**.
3. **Observe a linha do tempo** (mensagens mais recentes no topo):
   - **Painel 1 (Azul):** mensagem original em texto claro
   - **Painel 2 (Vermelho):** texto cifrado em hexadecimal (com botão de cópia)
   - **Painel 3 (Verde):** mensagem descriptografada por Frank
4. **Frank responde:** digite no campo de Frank e envie.

### 2. Teste Avançado — Assinatura Digital e Integridade

1. **Certifique-se** de que `"Assinatura: ON"` está ativado no cabeçalho.
2. **Envie uma mensagem** de qualquer usuário.
3. **Observe os painéis extras**:
   - **Assinatura Digital:**
     - Status: `Válida`
     - Autenticidade confirmada e não-repúdio garantido
     - Assinatura em hexadecimal (clique em "Ver assinatura (hex)" ou em "Copiar")
   - **Verificação de Integridade:**
     - Status: `Preservada`
     - Hash SHA-256 Original e Hash SHA-256 Recebido
     - Confirmação: *"Hashes idênticos = mensagem não foi alterada"*

### 3. Teste — Simulação de Adulteração

1. Em qualquer mensagem da linha do tempo, clique em:
   - **"Simular adulteração da mensagem"**: altera o texto recebido e demonstra a assinatura tornando-se **Inválida** e a integridade **Comprometida** (hashes divergentes).
   - **"Simular adulteração do ciphertext"**: corrompe um byte do texto cifrado e demonstra a rejeição automática pelo padding **RSA-OAEP** (ou pela tag **AES-256-GCM** no modo híbrido).

### 4. Teste — Modo Híbrido (RSA + AES-256-GCM) e Tamanhos de Chave

1. **Tamanhos de chave:** no seletor **Chave** do cabeçalho, alterne entre `1024 bits` (limite OAEP de 86 bytes), `2048 bits` (214 bytes) e `4096 bits` (470 bytes).
2. **Modo Híbrido:** clique em **"Modo: RSA Puro"** para alternar para **"Híbrido (RSA + AES)"** e envie mensagens longas sem limite de bytes, inspecionando a chave de sessão AES cifrada, o nonce e a tag GCM.
3. **Benchmark:** expanda o painel **Benchmark de Desempenho** no accordion superior e clique em **Executar Benchmark** para comparar os tempos em milissegundos.

### 5. Teste — Desativar Assinatura e Nova Conversa

1. Clique em **"Assinatura: ON"** para alternar para **"OFF"** e envie uma mensagem para comparar o resultado sem os painéis de assinatura e integridade.
2. Clique em **"Nova conversa"** para regenerar os pares de chaves RSA e limpar o histórico.

---

## Conceitos para Observar

1. **Criptografia Assimétrica:**
   - Mensagem cifrada com a chave pública do **destinatário**
   - Descriptografada com a chave privada do **destinatário**
   - Texto cifrado é ilegível (hexadecimal)
2. **Assinatura Digital:**
   - Assinada com a chave privada do **remetente**
   - Verificada com a chave pública do **remetente**
   - Garante autenticidade e não-repúdio
3. **Integridade:**
   - Hash SHA-256 calculado antes e depois
   - Hashes iguais indicam mensagem íntegra; qualquer alteração gera hashes completamente diferentes

---

## Dicas Educacionais

- **Mensagens de tamanhos diferentes:** envie mensagens curtas (`"Oi!"`) e médias (até o limite OAEP exibido no contador de bytes). Observe que, no RSA-2048 puro, o ciphertext tem sempre 512 caracteres hexadecimais (256 bytes). Em seguida, ultrapasse o limite para observar a limitação do RSA puro e ative o **Modo Híbrido** para resolver o problema.
- **Metadados das chaves:** expanda o painel **Chaves Públicas RSA Ativas** antes e depois de clicar em **Nova conversa** para comprovar a troca do módulo `n` e do fingerprint SHA-256.
- **Alternar usuários e tema:** alterne entre Fernanda e Frank para visualizar o fluxo bidirecional e use o botão no canto direito do cabeçalho para alternar entre modo escuro (padrão) e modo claro.

---

## Roteiro Sugerido para Apresentações

1. **Introdução (2 min):** apresente a interface, os dois usuários e o painel **Chaves Públicas RSA Ativas**.
2. **Demo Criptografia RSA (3 min):** envie uma mensagem e explique o fluxo `Original → Cifrado → Descriptografado`.
3. **Demo Assinatura Digital e Integridade (3 min):** mostre os painéis de assinatura, hashes SHA-256 e clique em **Simular adulteração** para comprovar a detecção na prática.
4. **Demo Modo Híbrido e Benchmark (2 min):** ative o modo híbrido com uma mensagem longa e execute o benchmark comparando 1024 e 2048 bits.
5. **Nova Conversa (1 min):** clique em **Nova conversa** e mostre a regeneração das chaves no painel de metadados.

---

## Solução de Problemas

- **Servidor não inicia:** verifique se as dependências estão instaladas (`pip install -r requirements.txt`) e execute `python conversa_rsa.py`.
- **Página não carrega:** confirme que o servidor está em execução, acesse `http://127.0.0.1:5000` e verifique se a porta `5000` está livre.
- **Erro ao enviar mensagem longa:** no modo RSA puro, respeite o limite de bytes exibido no contador (`86`, `214` ou `470` bytes) ou ative o **Modo Híbrido (RSA + AES)**.

---

## Próximos Passos

1. Leia o [README.md](../README.md) para detalhes técnicos e documentação completa da API.
2. Consulte os [Exemplos Educacionais](EXEMPLOS_EDUCACIONAIS.md) para roteiros de aula e atividades.
3. Examine o código-fonte:
   - `rsa_utils.py`: funções de criptografia, modo híbrido, assinatura e benchmark
   - `conversa_rsa.py`: rotas e lógica do servidor Flask
   - `static/app.js`: interações da interface web
