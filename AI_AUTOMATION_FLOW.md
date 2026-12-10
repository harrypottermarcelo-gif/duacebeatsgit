# ARTIST OS — AI AUTOMATION FLOW (`AI BEAT MANAGER`)

> **Escopo:** Especificação técnica detalhada do pipeline automatizado do **AI Beat Manager** — do upload do arquivo WAV/MP3 até a revisão humana, publicação multicanal e ativação comercial na loja.  
> **Documento complementar:** [PROJECT_MASTERPLAN.md](file:///c:/Users/harry/duacepresskit/PROJECT_MASTERPLAN.md)

---

## 1. Visão Geral do Pipeline (End-to-End)

O **AI Beat Manager** opera como uma **máquina de estados orientada a DAG (Directed Acyclic Graph)** executada sobre **Redis + BullMQ**, persistindo checkpoints no **PostgreSQL** a cada etapa. A interface do painel nunca bloqueia durante o processamento e recebe atualizações em tempo real via **Server-Sent Events (SSE)**.

```mermaid
flowchart TD
    A["1. Upload WAV/MP3<br/>(Individual ou Lote via Presigned URL)"] --> B["2. Validação & Registro<br/>(ffprobe + SHA-256 + criação de beat_job)"]
    B --> C["3. Análise Musical Local (MIR)<br/>(Essentia + librosa: BPM, Key, Mood, Gênero, Hook)"]
    B --> D["4. Derivados de Áudio (FFmpeg)<br/>(Waveform JSON + Preview com Tag + MP3 320k)"]

    C --> E["5. Naming Engine (LLM)<br/>(5+ nomes originais + anti-duplicidade)"]
    C --> F["6. Precificação Inteligente<br/>(Regras do Artista + BRL/USD)"]

    E --> G["7. AI Content & SEO (PT/EN)<br/>(Descrição comercial/artística, tags, legendas, CTA)"]
    E --> H["8. AI Cover Generator<br/>(Capas 1:1, 16:9, 9:16 alinhadas à marca)"]

    H --> I["9. AI Music Video & Reels Engine<br/>(YT Visualizer 16:9 + Reels/Shorts 9:16)"]
    D --> I

    F --> J["10. Montagem do Rascunho na Loja<br/>(Produto completo em status NEEDS_REVIEW)"]
    G --> J
    H --> J
    D --> J

    I --> K{"11. Gate de Revisão & Aprovação Humana<br/>(Escolha de nome, preço, capa, vídeo e canais)"}
    J --> K

    K -- "Aprovado" --> L["12. Ativação na Loja<br/>(Status PUBLISHED + Checkout ativo)"]
    K -- "Aprovado com Publicação" --> M["13. Publicação Multicanal<br/>(YouTube, YT Shorts, IG Reels ou Pacote Manual)"]
    M --> N["14. Histórico, Links & Monitoramento<br/>(Registro de URLs + Ledger de Custos)"]
```

---

## 2. Máquina de Estados e Retomada (Fault Tolerance)

### 2.1 Estados por Etapa (`beat_job_steps.status`)
| Status | Significado | Ação Disponível no Painel |
|---|---|---|
| `PENDING` | Aguardando conclusão das dependências anteriores | Visualizar fila |
| `PROCESSING` | Em execução ativa em um worker (com barra de progresso %) | Acompanhar log / cancelar |
| `COMPLETED` | Concluído com saída válida salva em checkpoint | Inspecionar / regenerar variante |
| `NEEDS_REVIEW` | Pausado aguardando decisão humana (ex.: baixa confiança de BPM, escolha de nome, teto de custo ou aprovação final) | Revisar, editar e aprovar |
| `FAILED` | Erro técnico após esgotar retentativas automáticas | **Retomar a partir desta etapa** (`Retry Step`) sem refazer etapas concluídas |
| `SKIPPED` | Etapa ignorada por configuração (ex.: vídeo IA desativado) | Habilitar manualmente se desejado |

### 2.2 Política de Retentativas e Idempotência
- **Erros transitórios** (rate limit de API, timeout de rede): backoff exponencial (3 tentativas: 10s, 45s, 180s).
- **Erros definitivos** (arquivo corrompido, token OAuth revogado, limite mensal de custo atingido): falha imediata com notificação clara e botão de correção/retomada.
- **Checkpoints imutáveis:** Cada etapa grava `output_json` e referências de arquivos no R2 antes de marcar `COMPLETED`. Reexecutar a etapa 8 (Capas) ou 9 (Vídeos) reaproveita 100% da análise musical (etapa 3) e dos derivados de áudio (etapa 4).

---

## 3. Detalhamento Técnico de Cada Etapa

### Etapa 1 — Upload Inteligente (Individual ou em Lote)
- **UX:** Área drag-and-drop aceitando múltiplos `.wav` e `.mp3` simultaneamente, barra de progresso por arquivo, fila de envio paralela (até 3 uploads simultâneos) e histórico de uploads.
- **Fluxo Seguro:**
  1. Frontend solicita `POST /api/admin/beats/upload-init` informando nome do arquivo, MIME type e tamanho.
  2. Backend cria o registro `beats` (`status = PROCESSING`), o `beat_job` e retorna uma **Presigned PUT URL** para o bucket privado `private-masters/beats/{beatId}/master.{ext}`.
  3. O browser envia o arquivo diretamente para o Cloudflare R2 (sem trafegar binários pesados pela API Node.js).
  4. Frontend confirma conclusão em `POST /api/admin/beats/{beatId}/upload-complete`, disparando o job na fila `beat-pipeline`.

### Etapa 2 — Validação Técnica & Anti-Duplicidade
- Worker executa `ffprobe` no arquivo no bucket privado:
  - Valida formato real (proteção contra extensões falsas), duração mínima/máxima, taxa de amostragem, canais e ausência de silêncio total.
  - Calcula `SHA-256` do arquivo master para alertar caso o mesmo beat já tenha sido enviado anteriormente.

### Etapa 3 — Análise Musical Automática (Worker Python Local — Custo \$0)
Executada no serviço interno **FastAPI + Essentia + librosa** — **o áudio original nunca sai da sua infraestrutura**.

- **Métricas extraídas e contrato JSON salvo em `beat_audio_analysis`:**
  ```json
  {
    "bpm": { "value": 132.0, "confidence": 0.91, "half_double_warning": false },
    "key": { "tonic": "F#", "scale": "minor", "camelot": "11A", "confidence": 0.84 },
    "duration_sec": 194.6,
    "loudness": { "lufs_integrated": -8.9, "true_peak_db": -0.4 },
    "energy_profile": { "overall": 0.78, "danceability": 0.82, "dynamic_range": 6.1 },
    "rhythm": { "groove_density": "high", "percussive_ratio": 0.64 },
    "genre_predictions": [
      { "label": "Afro House", "confidence": 0.72 },
      { "label": "Tech House", "confidence": 0.19 }
    ],
    "mood_predictions": [
      { "label": "Hypnotic", "confidence": 0.81 },
      { "label": "Dark / Late Night", "confidence": 0.68 }
    ],
    "instrument_predictions": [
      { "label": "Synthesizer", "confidence": 0.89 },
      { "label": "Percussion / Congas", "confidence": 0.74 },
      { "label": "Sub Bass", "confidence": 0.85 }
    ],
    "segments": [
      { "label": "intro", "start_sec": 0.0, "end_sec": 29.1 },
      { "label": "build", "start_sec": 29.1, "end_sec": 58.2 },
      { "label": "drop_main", "start_sec": 58.2, "end_sec": 116.4, "energy": 0.93 },
      { "label": "outro", "start_sec": 165.0, "end_sec": 194.6 }
    ],
    "recommended_reels_clips": [
      { "start_sec": 58.2, "end_sec": 88.2, "duration_sec": 30.0, "score": 0.95, "reason": "Peak drop energy aligned to bar boundary" },
      { "start_sec": 102.0, "end_sec": 117.0, "duration_sec": 15.0, "score": 0.88, "reason": "High rhythmic density hook" }
    ]
  }
  ```
- **Regra de Incerteza:** Qualquer classificação abaixo do limiar de confiança (ex.: `< 0.65` para BPM/Key ou `< 0.55` para gênero) exibe um selo visual **"Estimativa — confirmar"** no painel; classificações probabilísticas sempre mostram porcentagem e nunca são exibidas como certeza absoluta.

### Etapa 4 — Derivados Comerciais & Marca d'Água Sonora (FFmpeg Local — Custo \$0)
Executa em paralelo à análise/naming:
1. **Waveform JSON:** Amostragem normalizada (ex.: 200–400 pontos de pico) para o player web renderizar instantaneamente.
2. **MP3 320 kbps Untagged** (armazenado no bucket privado para entregas comerciais).
3. **Preview MP3 192 kbps com Marca d'Água** (armazenado no bucket público):
   - Se a marca d'água estiver ativa nas configurações da loja, o FFmpeg sobrepõe a tag de voz do artista a cada `N` segundos (configurável, ex.: a cada 25s, com ganho calibrado relativo ao LUFS do beat para não distorcer nem ficar inaudível).

### Etapa 5 — Naming Engine (Sugestão Inteligente de Nomes)
- **Entrada para o LLM (via `LLMProvider` desacoplado):**
  - Somente os **dados estruturados** da análise musical (BPM, tonalidade, mood, energia, instrumentação, gênero/subgênero) + **Guia de Universo Conceitual da Marca** (derivado da Fase 1) + **Lista de todos os nomes já existentes no catálogo** (para bloqueio de duplicidade e repetição de radicais).
- **Saída:**
  - Mínimo de **5 sugestões originais** (com justificativa criativa curta).
  - Validação algorítmica no backend (`Levenshtein / trigram similarity` no PostgreSQL) marcando qualquer colisão com produtos existentes.
  - **Modos de operação:**
    - *Modo Assistido (padrão):* pausa para o artista escolher 1 dos 5 nomes, digitar um nome próprio ou clicar em **"Gerar +5 novas sugestões"**.
    - *Modo Automático (opt-in):* seleciona a melhor opção provisória para gerar o rascunho completo e permite renomear na revisão final (atualizando capa/textos se necessário).

### Etapa 6 — Precificação Inteligente (Baseada em Regras do Artista)
- **Princípio rigoroso:** A plataforma **nunca inventa preços de mercado** nem publica valores sem regra autorizada.
- **Motor determinístico de recomendação:**
  1. Carrega a tabela base configurada pelo artista para `Basic`, `Premium`, `Unlimited` e `Exclusive` em **BRL** e **USD**.
  2. Aplica modificadores transparentes previamente autorizados pelo artista (ex.: `+15%` se stems foram anexados; ajuste por complexidade/faixa exclusiva; insights baseados **exclusivamente no histórico real de vendas da própria loja** quando houver volume estatístico).
  3. Exibe o racional claro (ex.: *"Base Premium R\$ 199 / \$ 49 — dentro da regra padrão"*).
  4. Todos os valores permanecem editáveis antes da publicação.

### Etapa 7 — AI Content Manager (Descrições, SEO & Copy Multicanal PT/EN)
Gera em uma única chamada estruturada (`JSON Schema`) um pacote completo bilíngue salvo em `beat_content_packages`:
- **Loja (PT-BR e EN):** Descrição comercial orientada a conversão, descrição artística/editorial, tags, keywords de busca interna, `seo_title` e `seo_description`.
- **YouTube (PT-BR e EN):** Título otimizado (inclui nome do beat + gênero/vibe + BPM/Key conforme padrão configurado), descrição completa com link direto para a página do beat na loja, timestamps automáticos (gerados a partir de `segments`), créditos e tags.
- **Instagram Reels / Shorts (PT-BR e EN):** Legenda envolvente com CTA para compra/link na bio, bloco de hashtags segmentadas (sem spam genérico) e texto promocional curto.

### Etapa 8 — AI Cover Generator (Identidade Visual Coerente)
- **Direção de Arte Travada na Marca:** Em vez de prompts soltos/genéricos, o sistema injeta um **Brand Visual System Prompt** (paleta, estética, textura, iluminação e restrições visuais definidas na Fase 1/2) combinado com a atmosfera do beat (mood, tonalidade, energia, instrumento predominante).
- **Geração multi-formato via `ImageGenProvider` desacoplado:**
  - Gera a arte mestre **1:1 (2048x2048)** (2 opções para escolha, se configurado).
  - Deriva / expande (outpainting ou composição tipográfica controlada) para **16:9 (1920x1080 — Thumbnail/YouTube)** e **9:16 (1080x1920 — Reels/Shorts)** aplicando a assinatura/logotipo da marca de forma limpa e legível.
- **Compliance Comercial:** Somente provedores com licença explícita de uso comercial são habilitados no adapter.

### Etapa 9 — AI Music Video & Reels Generator (Dual Engine)
Transforma automaticamente cada beat em ativos audiovisuais prontos para publicação:

#### 9.1 Formatos Produzidos
1. **YouTube Video (16:9 — 1920x1080):**
   - Duração completa do beat (áudio master/320k limpo ou com tag suave configurável).
   - Capa integrada, nome do beat, BPM/Key sutil, assinatura artística e elementos gráficos reativos ao áudio (ondas sonoras, espectro de graves, partículas e movimento cinematográfico de câmera).
2. **Reels / Shorts (9:16 — 1080x1920):**
   - Usa automaticamente os trechos de maior impacto identificados na Etapa 3 (`recommended_reels_clips`, com duração configurável ex.: 15s / 30s / 45s e cortes respeitando início/fim de compassos + fade suave).
   - Gera **2 a 3 versões visuais distintas** (ex.: *Template Editorial Minimal*, *Template Audio-Reactive Kinetic*, *Template AI Scenic Loop*) para o artista escolher a melhor.

#### 9.2 Arquitetura Sem Dependência de Único Fornecedor
```mermaid
flowchart LR
    Audio["Áudio + Análise de Bandas<br/>(Sub / Mid / High)"] --> Router{"Motor de Vídeo Configurado"}
    Router -- "Padrão / Fallback Sempre Ativo" --> Local["Motor Local<br/>(Remotion + Canvas/WebGL + FFmpeg)"]
    Router -- "IA Generativa Habilitada + Dentro do Orçamento" --> GenAI["VideoGenAdapter<br/>(Veo / Runway / Kling / Luma)"]
    GenAI -- "Clipe Loop 5-10s" --> Composite["Composição Final FFmpeg/Remotion<br/>(Reatividade + Tipografia + Logo)"]
    GenAI -- "Erro / Indisponível / Acima do Custo" --> Local
    Local --> Output["MP4 H.264 + AAC<br/>(16:9 YT + 9:16 Reels)"]
    Composite --> Output
```

### Etapa 10 — Cadastro Automático na Loja (Rascunho Completo)
O backend consolida todos os artefatos no registro do beat em `status = NEEDS_REVIEW`:
- Nome, slug SEO, capa 1:1, preview com marca d'água, waveform JSON, BPM, tonalidade/escala, duração, gênero/subgênero, moods, tags, descrições PT/EN, tabela de licenças e preços sugeridos BRL/USD, e associação dos arquivos privados (WAV master, MP3 320k, stems se anexados).
- O produto **ainda não fica público** até a aprovação (salvo se o artista configurar explicitamente regras de auto-publicação para loja).

### Etapa 11 — Gate de Revisão & Aprovação Humana
Interface unificada de revisão no painel (`/admin/ai-beat-manager/[jobId]`):
- **Player de conferência** (preview com marca d'água vs. master).
- **Edição rápida em tela única:** confirmar/alterar nome, BPM/Key, gênero, descrições PT/EN e preços BRL/USD.
- **Galeria de seleção:** escolher a capa favorita e a variante favorita de Reels/Visualizer (ou clicar em *Regenerar*).
- **Prévia de publicação:** ver exatamente como ficará o post no YouTube, Shorts e Instagram Reels (título, descrição, thumbnail, hashtags, visibilidade e data/hora agendada).
- **Resumo de custo real gasto neste beat** (ex.: `\$0,14` / `R\$ 0,80`).
- **Ações finais:** `Salvar Rascunho`, `Publicar apenas na Loja`, ou `Aprovar & Publicar na Loja + Canais Selecionados`.

### Etapa 12 & 13 — Publicação Multicanal & Ativação Comercial

#### 13.1 YouTube Auto Publisher (YouTube Data API v3)
- Autenticação OAuth 2.0 segura (tokens criptografados AES-256-GCM com renovação automática de `access_token`).
- Suporta:
  - Seleção de canal conectado, playlist e categoria (ex.: *Music — ID 10*).
  - Upload resumível (`resumable upload`) do vídeo 16:9 (YouTube Video) e 9:16 (YouTube Shorts).
  - Inserção de título, descrição com link da loja, tags, upload da thumbnail customizada (`thumbnails.set`).
  - Visibilidade (`private`, `unlisted`, `public`) ou agendamento (`publishAt` ISO-8601 com status `private` agendado).
  - Consulta de status de processamento (`videos.list`) e salvamento automático da URL publicada no histórico do beat.
- **Regra de Transparência:** Enquanto o projeto Google Cloud não passar pela auditoria oficial da YouTube Data API, o sistema sinaliza claramente no painel que uploads via API ficam restritos a `private` até aprovação do Google.

#### 13.2 Instagram Reels Publisher (Meta Graph API + Fallback Manual)
- Conecta conta Instagram **Profissional (Business/Creator)** vinculada a Página do Facebook via Meta OAuth.
- Fluxo oficial em 3 passos da Meta Graph API:
  1. `POST /{ig-user-id}/media` (`media_type=REELS`, `video_url` via URL temporária acessível à Meta, `caption`, `cover_url`).
  2. Polling de status do container (`GET /{creation-id}?fields=status_code`) até `FINISHED`.
  3. `POST /{ig-user-id}/media_publish` (quando autorizado e no horário agendado pelo worker).
- **Fallback Automático (Pacote Pronto para Publicação Manual):** Se a conta não estiver elegível, se a permissão `instagram_content_publish` ainda estiver em revisão pela Meta ou se houver restrição da API, o sistema gera automaticamente um **Manual Publish Pack** baixável em 1 clique (MP4 9:16 otimizado + capa + legenda PT/EN + hashtags com botão *Copiar*).

#### 13.3 Separação Clara: Publicação Social vs. Distribuição Musical (DSPs)
- O painel distingue explicitamente **Publicação Promocional (YouTube / Shorts / Reels)** de **Distribuição Fonográfica Oficial (Spotify, Apple Music, Deezer, Tidal)**.
- O banco já inclui estrutura extensível (`distribution_metadata`: ISRC, UPC, compositores, splits de royalties, selo, data de lançamento) e interface `DistributionAdapter` para futuras integrações com distribuidoras digitais via API/DDEX quando aplicável.

---

## 4. Governança de Custos de IA e Privacidade de Áudio

### 4.1 Controle Financeiro em Tempo Real (`ai_usage_ledger`)
Antes de disparar qualquer etapa paga (LLM, Imagem, Vídeo IA):
1. O orquestrador consulta `ai_budget_settings`:
   - `monthly_limit_usd`: teto rígido mensal.
   - `warning_threshold_pct`: aviso visual e por e-mail (ex.: 75% e 90%).
   - `require_approval_above_usd`: exige clique explícito de confirmação antes de rodar etapas caras (ex.: vídeo generativo por IA).
2. Cada execução grava custo real unitário (tokens, imagens ou segundos renderizados) vinculado ao `beat_job_id`.
3. O painel exibe:
   - Custo médio por análise, por imagem, por vídeo e **por beat completo**.
   - Consumo acumulado do mês atual por provedor.
   - Botão de "Modo Econômico" (usa apenas análise local + LLM leve + capas 1:1 + visualizers locais Remotion/FFmpeg).

### 4.2 Privacidade e Direitos Autorais (IP Protection)
- **Áudio original nunca enviado a terceiros por padrão:** `allow_external_audio_upload = false`. Toda análise musical roda no worker Python privado.
- **Consentimento explícito por provedor:** Caso o artista queira no futuro ativar algum modelo externo de escuta de áudio, o painel exige confirmação expressa após verificação dos termos de uso comercial e política de não-treinamento (*zero data retention / no training*).
- **Zero uso de samples ou assets de terceiros sem licença:** Templates de visualizers, fontes e elementos gráficos gerados internamente são 100% originais ou sob licença comercial verificada.

