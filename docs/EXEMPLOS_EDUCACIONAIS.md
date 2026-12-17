# Exemplos Educacionais — Roteiros de Demonstração

## Roteiro 1: Conceitos Básicos de Criptografia Assimétrica

### Objetivo
Demonstrar como funciona a criptografia RSA com chaves públicas e privadas.

### Passos

1. **Explique o conceito:**
   - "Cada usuário possui duas chaves: uma pública (pode ser compartilhada) e uma privada (secreta)."
   - "Para enviar uma mensagem segura para Frank, Fernanda usa a chave **pública** de Frank."
   - "Somente Frank consegue ler, usando sua chave **privada**."

2. **Demonstração prática:**
   - Fernanda envia: `"Esta mensagem é confidencial"`
   - Mostre o texto cifrado (incompreensível em hexadecimal)
   - Mostre que Frank consegue ler (mensagem descriptografada)

3. **Perguntas para reflexão:**
   - "E se alguém interceptar a mensagem cifrada?"
   - "Por que apenas Frank consegue ler?"
   - "Qual é a vantagem em relação à criptografia simétrica?"

---

## Roteiro 2: Autenticidade e Assinatura Digital

### Objetivo
Demonstrar como a assinatura digital comprova a identidade do remetente.

### Passos

1. **Configure o cenário:**
   - Certifique-se de que `"Assinatura: ON"` está ativado.
   - Explique: "Agora vamos adicionar uma assinatura digital à mensagem."

2. **Explique o conceito:**
   - "Fernanda assina com sua chave **privada**."
   - "Frank verifica com a chave **pública** de Fernanda."
   - "Se a assinatura for válida, Frank tem certeza de que foi Fernanda quem enviou."

3. **Demonstração:**
   - Fernanda envia: `"Confirmo a compra de R$ 1.000"`
   - Mostre o painel **Assinatura Digital** com status **Válida**
   - Explique: "Fernanda não pode negar que enviou a mensagem (**não-repúdio**)."

4. **Discussão:**
   - "Por que isso é essencial em transações financeiras?"
   - "Como a assinatura resolve o problema da autenticidade?"

---

## Roteiro 3: Integridade da Mensagem

### Objetivo
Demonstrar como a função hash garante que a mensagem não foi alterada.

### Passos

1. **Explique o conceito:**
   - "Hash é uma 'impressão digital' da mensagem."
   - "Qualquer alteração mínima muda completamente o hash (efeito avalanche)."
   - "SHA-256 gera sempre um hash de 64 caracteres hexadecimais (256 bits)."

2. **Demonstração:**
   - Frank envia: `"Transfira R$ 100 para conta 12345"`
   - Mostre o painel **Verificação de Integridade** destacando os dois hashes idênticos
   - Clique em **"Simular adulteração da mensagem"** para demonstrar na prática a divergência imediata entre os hashes e a invalidação da assinatura

---

## Roteiro 4: Os 4 Pilares da Segurança

### Objetivo
Demonstrar como o sistema garante Confidencialidade, Autenticidade, Integridade e Não-repúdio.

### Passos

1. **Confidencialidade (Criptografia RSA / Híbrida):**
   - Fernanda envia: `"Senha do sistema: Admin123"`
   - Mostre o texto cifrado ilegível e destaque que apenas a chave privada de Frank pode decifrá-lo.
2. **Autenticidade (Assinatura Digital):**
   - Mostre o status **Válida** no painel de assinatura, confirmando a autoria de Fernanda.
3. **Integridade (Hash SHA-256):**
   - Mostre os hashes idênticos, comprovando que a mensagem não foi modificada.
4. **Não-repúdio (Assinatura com chave privada):**
   - Explique que apenas Fernanda possui sua chave privada para gerar aquela assinatura válida.

---

## Roteiro 5: Comparação Com e Sem Assinatura

### Objetivo
Evidenciar a diferença prática e o valor agregado da assinatura digital.

### Passos

1. **Sem assinatura:**
   - Clique em `"Assinatura: ON"` para alternar para `"OFF"`.
   - Envie: `"Teste sem assinatura"`.
   - Observe que aparecem apenas os 3 painéis (Original, Cifrado, Descriptografado).
   - Questione: *"Como Frank sabe se a mensagem realmente veio de Fernanda?"*

2. **Com assinatura:**
   - Reative `"Assinatura: ON"`.
   - Envie: `"Teste com assinatura"`.
   - Observe os 2 painéis adicionais (Assinatura Digital + Verificação de Integridade).

3. **Conclusão:**
   - A criptografia isolada garante confidencialidade, mas não comprova autoria.
   - A assinatura digital adiciona autenticidade, integridade e não-repúdio.

---

## Roteiro 6: Simulação de Ataques

### Objetivo
Demonstrar como o sistema reage a interceptação, modificação e falsificação.

### Cenário 1: Interceptação da Mensagem
- **Situação:** Fernanda envia `"Transfira R$ 100"`; um atacante intercepta o texto cifrado e tenta ler.
- **Resultado:** sem a chave privada de Frank, o atacante não consegue descriptografar. **Confidencialidade mantida.**

### Cenário 2: Modificação da Mensagem ou do Ciphertext (Prático na Interface)
- **Situação:** o atacante altera a mensagem em trânsito ou corrompe um byte do ciphertext.
- **Resultado:**
  - Ao alterar a mensagem: hash recebido diverge do original (**Integridade: Comprometida**) e a assinatura falha (**Assinatura: Inválida**).
  - Ao alterar o ciphertext: a descriptografia falha imediatamente pela verificação do padding **RSA-OAEP** (ou da tag **AES-256-GCM** no modo híbrido).

### Cenário 3: Falsificação de Identidade
- **Situação:** um atacante tenta enviar uma mensagem fingindo ser Fernanda sem possuir a chave privada dela.
- **Resultado:** não consegue gerar uma assinatura válida verificável pela chave pública de Fernanda. **Falsificação detectada.**

---

## Roteiro 7: Casos de Uso Reais

- **E-mail Seguro (S/MIME e PGP):** mensagem cifrada com a chave pública do destinatário (ou via envelope híbrido) e assinada com a chave privada do remetente.
- **Certificado Digital (e-CPF / ICP-Brasil):** a chave privada no token/cartão assina documentos; qualquer parte verifica a validade usando a chave pública certificada.
- **HTTPS / TLS:** autenticação do servidor por certificado digital e troca segura de chaves para estabelecer uma sessão simétrica (AES-GCM), análogo ao modo híbrido do sistema.
- **Bitcoin e Blockchain:** cada carteira possui um par de chaves; transações são assinadas com a chave privada e validadas pela rede com a chave pública.

---

## Atividades Práticas para Alunos

### Atividade 1: Tamanho dos Blocos e Modo Híbrido
1. No modo RSA-2048 puro, envie 3 mensagens de tamanhos diferentes e compare o tamanho dos ciphertexts gerados.
2. Pergunta: *"Por que todos têm exatamente 512 caracteres hexadecimais (256 bytes)?"*
3. Tente enviar uma mensagem acima de 214 bytes, observe o erro e repita o teste com o **Modo Híbrido (RSA + AES)** ativado.

### Atividade 2: Fluxo de Comunicação
1. Desenhe um diagrama do fluxo completo entre remetente e destinatário.
2. Identifique em cada etapa qual chave (pública ou privada, de quem) é utilizada.
3. Indique onde ocorre cada verificação de segurança.

### Atividade 3: Desempenho por Tamanho de Chave
1. Abra o painel **Benchmark de Desempenho** e compare `RSA-1024`, `RSA-2048` e `RSA-4096`.
2. Analise o impacto do aumento de bits no tempo de geração de chaves e de decifragem.

### Atividade 4: Comparação Com e Sem Assinatura
1. Use o sistema sem assinatura e depois com assinatura ativada.
2. Simule uma adulteração em ambos os cenários e liste 3 diferenças práticas observadas.

---

## Perguntas Frequentes para Discussão

- **Por que não usar a mesma chave para criptografar e descriptografar?**  
  Isso seria criptografia simétrica, que exige um canal seguro prévio para compartilhar a chave secreta. Na criptografia assimétrica, apenas a chave pública precisa ser distribuída.

- **Se alguém tiver minha chave pública, pode comprometer minha segurança?**  
  Não. A chave pública serve apenas para criptografar mensagens destinadas a você e verificar suas assinaturas; não permite descriptografar nem forjar assinaturas.

- **Por que o RSA puro tem limite de tamanho para a mensagem?**  
  No RSA-2048, cada bloco tem 256 bytes (2048 bits), e o padding `PKCS1_OAEP` reserva 42 bytes para segurança, deixando 214 bytes úteis. Por isso, sistemas reais utilizam **criptografia híbrida** (RSA + AES).

- **Posso trocar as chaves durante a demonstração?**  
  Sim. Clique em **Nova conversa** (ou altere o tamanho da chave no cabeçalho) para gerar novos pares RSA.

- **RSA-2048 ainda é seguro?**  
  Sim, é amplamente adotado atualmente. A fatoração de módulos de 2048 bits é computacionalmente inviável em computadores clássicos; para o longo prazo, a indústria pesquisa criptografia pós-quântica (PQC).

---

## Avaliação de Aprendizado

1. Qual chave é usada para criptografar uma mensagem para Frank? *(Resposta: chave pública de Frank)*
2. Qual chave é usada por Fernanda para assinar uma mensagem? *(Resposta: chave privada de Fernanda)*
3. O que garante a verificação de integridade? *(Resposta: comparação do hash SHA-256)*
4. O que é não-repúdio? *(Resposta: impossibilidade de o remetente negar a autoria de uma mensagem validamente assinada)*
5. Por que sistemas reais combinam RSA com AES? *(Resposta: para unir a troca segura de chaves do RSA com o alto desempenho e ausência de limite de bloco do AES)*
