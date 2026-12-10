# ARTIST OS — PROJECT MASTERPLAN

> **Status:** Fase 0/1 — Arquitetura & Planejamento Estratégico (aguardando aprovação de arquitetura e envio dos materiais para direção criativa)  
> **Escopo:** Plataforma artística, comercial, editorial e de automação musical com IA (Brasil & Internacional — PT-BR / EN | BRL / USD)  
> **Premissa central:** Produto comercial real, modular, escalável, auditável, sem métricas fictícias e sem simulações apresentadas como integrações reais.

---

## 1. Visão Executiva e Princípios de Arquitetura

O **ARTIST OS** é projetado como uma plataforma de tecnologia musical proprietária em torno da identidade do artista (**Produtor Musical / DJ / Artista**), unificando:

1. **Presença Editorial & Press Kit Oficial** (vitrine internacional, portfólio, release e mídia kit para booking/imprensa).
2. **Music Store Proprietária** (loja de beats com licenciamento automatizado em PDF + loja de plugins de áudio com chaves e controle de versões).
3. **Plataforma de Serviços & Agendamento** (Mix & Master com entrega de stems, Sessões Presenciais com bloqueio de agenda + Google Calendar e Mentorias).
4. **Client Area** (portal privado de downloads, licenças, recibos, plugins e pedidos de serviço).
5. **Admin Dashboard & AI Beat Manager** (central operacional e pipeline automatizado de ingestão, análise musical, naming, precificação, geração visual/audiovisual e publicação multicanal).

### Princípios Arquiteturais Não Negociáveis
- **Monólito Modular + Workers Desacoplados:** Velocidade de engenharia sem complexidade prematura de microsserviços, separando rigorosamente o tráfego web/API de cargas pesadas de áudio, vídeo e IA.
- **Local-First para Áudio e Propriedade Intelectual:** Os arquivos originais (WAV master e stems) permanecem em storage privado e são analisados em worker próprio (Essentia / librosa / FFmpeg), evitando exposição indevida de instrumentais inéditos a terceiros.
- **Independência de Provedores (Adapter Pattern):** Nenhum serviço crítico (LLM, geração de imagem, geração de vídeo, gateway de pagamento, publicação social) fica acoplado a um único fornecedor.
- **Human-in-the-Loop por Padrão:** Nenhuma precificação, publicação externa ou gasto elevado de IA ocorre sem regras previamente configuradas ou aprovação explícita no painel.
- **Zero Liberação Sem Webhook Confirmado:** Produtos digitais, licenças e chaves de ativação só são emitidos após confirmação criptográfica no backend.

---

## 2. Arquitetura Geral da Plataforma

```mermaid
flowchart TB
    subgraph Clients["Camada de Acesso (PT-BR / EN)"]
        Web["Public Site, Store & Press Kit<br/>(Next.js App Router + Motion)"]
        Portal["Client Area<br/>(Downloads, Licenças, Pedidos)"]
        Admin["Admin Dashboard & AI Beat Manager<br/>(Operação, Aprovação, Custos)"]
    end

    subgraph Edge["Edge / Segurança / Entrega"]
        CDN["CDN + WAF + Rate Limiting<br/>(Cloudflare)"]
    end

    subgraph Core["Core Backend (Node.js / TypeScript)"]
        API["REST / RPC API + Auth + RBAC<br/>(Next.js API / Fastify Service)"]
        Webhooks["Webhook Handlers<br/>(Mercado Pago, Stripe, OAuth)"]
        PDF["Contract & Press Kit PDF Engine<br/>(Playwright / React-PDF)"]
    end

    subgraph Async["Orquestração & Processamento Assíncrono"]
        Queue["Job Queue & State Machine<br/>(Redis + BullMQ)"]
        AudioWorker["Python Audio Intelligence Worker<br/>(FastAPI + Essentia + librosa)"]
        MediaWorker["Media & Render Worker<br/>(FFmpeg + Remotion / WebGL)"]
        AIWorker["AI Orchestrator & Publishers<br/>(Adapters: LLM, Image, Video, YouTube, Meta)"]
    end

    subgraph Data["Persistência & Storage"]
        DB[("PostgreSQL<br/>(Dados, Licenças, Pedidos, Ledger)")]
        PubBucket[("Object Storage Público<br/>(Capas, Previews com Tag, Fotos)")]
        PrivBucket[("Object Storage Privado<br/>(WAV Masters, Stems, Plugins, PDFs)")]
    end

    Clients --> CDN --> API
    API --> DB
    API --> Queue
    API --> PDF
    Webhooks --> DB
    Webhooks --> PDF
    Queue --> AudioWorker
    Queue --> MediaWorker
    Queue --> AIWorker
    AudioWorker --> PrivBucket
    MediaWorker --> PrivBucket
    MediaWorker --> PubBucket
    AIWorker --> PubBucket
    AIWorker --> DB
    API -. "Signed URLs (5-15 min)" .-> PrivBucket
    CDN --> PubBucket
```

### Separação de Domínios Internos (Bounded Contexts)
| Domínio | Responsabilidade |
|---|---|
| `identity` | Autenticação, sessões, RBAC (`ADMIN`, `CLIENT`), tokens OAuth criptografados |
| `brand-cms` | Home, bio, portfólio, créditos, press kit, assets de imprensa, formulários de contato |
| `catalog-beats` | Beats, arquivos multi-formato, licenças configuráveis, previews com marca d'água |
| `catalog-plugins` | Plugins de áudio, versões, instaladores, licenças por usuário/dispositivo, ativações |
| `services-booking` | Mix & Master, sessões presenciais, mentorias, agenda, bloqueio de conflitos, Google Calendar |
| `commerce` | Carrinho, checkout BRL/USD, Mercado Pago, Stripe, webhooks, pedidos, reembolsos, entitlements |
| `ai-beat-manager` | Pipeline DAG de ingestão, MIR local, naming, SEO PT/EN, precificação, capas, vídeos |
| `publishing` | Central multicanal (YouTube, YouTube Shorts, Instagram Reels, pacote manual, futuras DSPs) |
| `governance` | Ledger de custos de IA, limites mensais, alertas, logs de auditoria e backups |

---

## 3. Mapa Completo de Páginas (Sitemap)

Todas as rotas públicas suportam internacionalização com prefixo de idioma (`/pt/...` e `/en/...`), detecção amigável de idioma/moeda (`BRL` / `USD`) e seletor manual persistente.

### 3.1 Site Oficial & Press Kit (Público)
| Rota | Propósito | Principais Blocos |
|---|---|---|
| `/[locale]` | **Home** | Hero cinematográfico (foto/vídeo), posicionamento, player global persistente, destaques de beats, plugins, serviços, trabalhos/créditos, CTAs e redes sociais |
| `/[locale]/about` | **Sobre / Bio** | Biografia editorial verificada, linha do tempo artística, filosofia sonora, estúdio/setup |
| `/[locale]/portfolio` | **Portfólio** | Produções, lançamentos, colaborações, eventos, festivais, marcas, embeds/players filtráveis |
| `/[locale]/press-kit` | **Press Kit (EPK)** | Bio curta e completa (copy-to-clipboard), galeria de fotos oficiais em alta resolução, release, créditos, rider/tech info (opcional), download de Press Kit em PDF gerado/atualizado |
| `/[locale]/contact` | **Contato** | Roteamento segmentado: Booking / Shows, Produção / Licenciamento Exclusivo, Parcerias / Marcas e Imprensa |

### 3.2 Music Store (Público + Checkout)
| Rota | Propósito | Principais Blocos |
|---|---|---|
| `/[locale]/beats` | **Catálogo de Beats** | Busca, filtros (gênero, subgênero, mood, BPM, tonalidade), player de waveform reativo, comparação de licenças, compra rápida |
| `/[locale]/beats/[slug]` | **Página do Beat** | Player completo, ficha técnica (BPM, key/escala, duração, mood), tabela de licenças (Basic, Premium, Unlimited, Exclusive), escopo de uso, preview do contrato, beats relacionados |
| `/[locale]/plugins` | **Loja de Plugins** | Vitrine de plugins de áudio, categorias, demos de áudio/vídeo |
| `/[locale]/plugins/[slug]` | **Página do Plugin** | Galeria da interface, demonstração A/B, funcionalidades, compatibilidade (VST3/AU/AAX, macOS/Windows), requisitos, changelog, preço BRL/USD, compra |
| `/[locale]/checkout` | **Checkout Unificado** | Resumo do pedido, seleção BRL (PIX / Cartão via Mercado Pago) ou USD (Cartão / Apple Pay / Google Pay via Stripe), dados contratuais do comprador (nome legal/artístico para licença), termos |
| `/[locale]/checkout/status/[orderId]` | **Confirmação do Pedido** | Polling/SSE de status do pagamento (QR Code PIX em tempo real), liberação imediata para a Client Area após confirmação do webhook |

### 3.3 Serviços Profissionais & Agendamento (Público)
| Rota | Propósito | Principais Blocos |
|---|---|---|
| `/[locale]/services` | **Hub de Serviços** | Visão executiva de Mix & Master, Sessões Presenciais e Mentorias |
| `/[locale]/services/mix-master` | **Mix & Master** | Comparador A/B (antes e depois sincronizado), pacotes, prazos, formulário de projeto, upload seguro de stems (pré ou pós-pagamento), pagamento |
| `/[locale]/services/studio` | **Sessões Presenciais** | Tipos de sessão, duração, valor ou sinal, calendário em tempo real sincronizado com Google Calendar, trava contra reserva dupla, checkout |
| `/[locale]/services/mentorship` | **Mentorias & Consultorias** | Sessões avulsas e pacotes (online/presencial), ementa, agenda disponível e checkout |

### 3.4 Client Area (Autenticado — `CLIENT`)
| Rota | Propósito |
|---|---|
| `/[locale]/account` | Resumo de compras, próximos agendamentos e pedidos ativos |
| `/[locale]/account/beats` | Beats adquiridos, download de arquivos por licença (URLs assinadas) e download do contrato PDF personalizado |
| `/[locale]/account/plugins` | Plugins comprados, instaladores por versão/OS, chaves de ativação, dispositivos vinculados e notas de atualização |
| `/[locale]/account/services` | Acompanhamento de pedidos de Mix & Master, envio/revisão de arquivos, entregas finais |
| `/[locale]/account/bookings` | Sessões presenciais e mentorias agendadas, reagendamento conforme política |
| `/[locale]/account/billing` | Histórico de pedidos, recibos e dados cadastrais |

### 3.5 Admin Dashboard (Autenticado — `ADMIN`, rota `/admin`)
Detalhado na Seção 5.

### 3.6 Páginas Legais & Técnicas
- `/[locale]/legal/terms`, `/[locale]/legal/privacy`, `/[locale]/legal/licensing-terms`
- `/sitemap.xml`, `/robots.txt`, `/api/health`

---

## 4. Arquitetura do Banco de Dados (PostgreSQL)

Recomendação: **PostgreSQL 16+** com **Prisma ORM** (migrations versionadas, tipagem forte end-to-end) e extensão `btree_gist` para bloqueio nativo de sobreposição de horários em reservas.

```mermaid
erDiagram
    users ||--o{ orders : places
    users ||--o{ entitlements : owns
    users ||--o{ bookings : schedules
    users ||--o{ service_orders : requests
    users ||--o{ plugin_licenses : holds

    beats ||--o{ beat_files : has
    beats ||--o{ beat_license_prices : configures
    beats ||--o| beat_audio_analysis : analyzed_by
    beats ||--o{ beat_jobs : processed_by
    beats ||--o{ beat_visual_assets : renders
    beats ||--o{ beat_content_packages : generates
    beats ||--o{ publication_jobs : publishes

    license_tiers ||--o{ beat_license_prices : template_for
    orders ||--o{ order_items : contains
    orders ||--o{ payments : settled_by
    orders ||--o{ entitlements : grants
    orders ||--o{ generated_contracts : issues

    plugins ||--o{ plugin_versions : releases
    plugins ||--o{ plugin_licenses : licensed_as
    plugin_licenses ||--o{ plugin_activations : binds_device

    beat_jobs ||--o{ beat_job_steps : executes
    beat_jobs ||--o{ ai_usage_ledger : records_cost
```

### Tabelas Principais por Domínio

#### 4.1 Identidade, Auth e Segurança
- `users`: `id`, `email` (unique), `password_hash`, `role` (`ADMIN` | `CLIENT`), `full_name`, `artist_name`, `locale`, `currency_pref`, `created_at`, `updated_at`.
- `sessions`: `id`, `user_id`, `token_hash`, `ip`, `user_agent`, `expires_at`.
- `oauth_connections`: `id`, `provider` (`YOUTUBE` | `INSTAGRAM` | `GOOGLE_CALENDAR`), `account_label`, `external_account_id`, `scopes[]`, `access_token_enc`, `refresh_token_enc`, `token_expires_at`, `status`, `connected_at`.
- `audit_logs`: `id`, `actor_id`, `action`, `entity_type`, `entity_id`, `metadata_json`, `ip`, `created_at`.

#### 4.2 Marca, Portfólio e Press Kit
- `artist_profile`: `id`, `stage_name`, `tagline_pt`, `tagline_en`, `short_bio_pt`, `short_bio_en`, `full_bio_pt`, `full_bio_en`, `social_links_json`, `booking_email`, `press_email`.
- `portfolio_items`: `id`, `slug`, `type` (`PRODUCTION` | `RELEASE` | `SHOW` | `FESTIVAL` | `BRAND` | `PRESS`), `title`, `role_credit`, `collaborators[]`, `year`, `description_pt`, `description_en`, `media_url`, `external_url`, `featured`, `sort_order`.
- `press_assets`: `id`, `category` (`PHOTO` | `LOGO` | `RELEASE_PDF` | `VIDEO`), `title`, `credit`, `file_key`, `resolution`, `is_public`, `sort_order`.
- `contact_inquiries`: `id`, `category` (`BOOKING` | `PRESS` | `PARTNERSHIP` | `GENERAL`), `name`, `email`, `organization`, `message`, `status`, `created_at`.

#### 4.3 Beats, Arquivos e Licenciamento
- `beats`: `id`, `slug` (unique), `title`, `status` (`DRAFT` | `PROCESSING` | `NEEDS_REVIEW` | `PUBLISHED` | `SOLD_EXCLUSIVE` | `ARCHIVED`), `bpm`, `musical_key`, `scale`, `duration_sec`, `genre`, `subgenre`, `moods[]`, `tags[]`, `description_pt`, `description_en`, `artistic_note_pt`, `artistic_note_en`, `cover_key_1x1`, `preview_audio_key`, `waveform_json`, `is_exclusive_sold`, `published_at`, `created_at`.
- `beat_files`: `id`, `beat_id`, `file_type` (`MASTER_WAV` | `UNTAGGED_MP3` | `TRACKOUT_STEMS_ZIP` | `WATERMARKED_PREVIEW`), `storage_bucket`, `storage_key`, `size_bytes`, `sha256_hash`, `sample_rate`, `bit_depth`.
- `license_tiers`: `id`, `code` (`BASIC` | `PREMIUM` | `UNLIMITED` | `EXCLUSIVE`), `name_pt`, `name_en`, `default_price_brl`, `default_price_usd`, `included_file_types[]`, `stream_limit`, `sales_limit`, `music_video_limit`, `radio_allowed`, `is_exclusive`, `contract_template_pt`, `contract_template_en`, `active`.
- `beat_license_prices`: `id`, `beat_id`, `license_tier_id`, `price_brl`, `price_usd`, `enabled`.
- `generated_contracts`: `id`, `order_id`, `order_item_id`, `beat_id`, `license_tier_id`, `buyer_legal_name`, `buyer_artist_name`, `buyer_email`, `contract_number` (unique), `pdf_storage_key`, `sha256_hash`, `issued_at`.

#### 4.4 Plugins & Produtos Digitais
- `plugins`: `id`, `slug`, `name`, `tagline_pt`, `tagline_en`, `description_pt`, `description_en`, `features_json`, `formats[]` (`VST3`, `AU`, `AAX`), `os_support[]`, `system_requirements_json`, `price_brl`, `price_usd`, `max_activations`, `demo_media_json`, `status`.
- `plugin_versions`: `id`, `plugin_id`, `version_semver`, `changelog_pt`, `changelog_en`, `platform` (`MACOS_UNIVERSAL` | `WINDOWS_X64`), `installer_storage_key`, `sha256_hash`, `install_guide_pt`, `install_guide_en`, `released_at`.
- `plugin_licenses`: `id`, `plugin_id`, `user_id`, `order_id`, `license_key` (unique, signed/formatted), `max_devices`, `status` (`ACTIVE` | `REVOKED`), `issued_at`.
- `plugin_activations`: `id`, `plugin_license_id`, `device_hash`, `device_name`, `os_info`, `activated_at`, `last_check_at`, `revoked_at`.

#### 4.5 Serviços Profissionais & Agendamentos
- `service_packages`: `id`, `category` (`MIX_MASTER` | `STUDIO_SESSION` | `MENTORSHIP`), `slug`, `title_pt`, `title_en`, `description_pt`, `description_en`, `deliverables_json`, `duration_minutes`, `turnaround_days`, `price_brl`, `price_usd`, `deposit_percent`, `active`.
- `service_orders`: `id`, `user_id`, `order_id`, `service_package_id`, `project_title`, `brief_notes`, `reference_links[]`, `status` (`AWAITING_FILES` | `IN_PROGRESS` | `REVISION` | `DELIVERED` | `COMPLETED`), `due_at`.
- `service_order_files`: `id`, `service_order_id`, `uploaded_by` (`CLIENT` | `ADMIN`), `file_role` (`STEMS_INPUT` | `MIX_PREVIEW` | `FINAL_MASTER`), `storage_key`, `version`, `notes`, `created_at`.
- `availability_rules`: `id`, `weekday`, `start_time`, `end_time`, `timezone`, `buffer_minutes`, `active`.
- `bookings`: `id`, `user_id`, `order_id`, `service_package_id`, `start_at`, `end_at`, `time_range` (`tstzrange`), `mode` (`IN_PERSON` | `ONLINE`), `status` (`HOLD` | `CONFIRMED` | `CANCELLED` | `COMPLETED`), `google_calendar_event_id`, `hold_expires_at`.  
  *(Constraint SQL: `EXCLUDE USING gist (time_range WITH &&) WHERE (status IN ('HOLD', 'CONFIRMED'))` — impede reserva duplicada a nível de banco de dados).*

#### 4.6 Comércio, Pagamentos e Entitlements
- `orders`: `id`, `order_number`, `user_id`, `currency` (`BRL` | `USD`), `subtotal_cents`, `discount_cents`, `total_cents`, `status` (`PENDING` | `PAID` | `FAILED` | `REFUNDED` | `PARTIALLY_REFUNDED`), `buyer_country`, `buyer_legal_name`, `buyer_artist_name`, `created_at`, `paid_at`.
- `order_items`: `id`, `order_id`, `item_type` (`BEAT_LICENSE` | `PLUGIN` | `SERVICE` | `BOOKING`), `reference_id`, `license_tier_id`, `unit_price_cents`, `metadata_json`.
- `payments`: `id`, `order_id`, `provider` (`MERCADO_PAGO` | `STRIPE`), `provider_payment_id` (unique), `method` (`PIX` | `CARD` | `APPLE_PAY` | `GOOGLE_PAY`), `amount_cents`, `currency`, `status`, `raw_webhook_hash`, `confirmed_at`.
- `entitlements`: `id`, `user_id`, `order_id`, `resource_type` (`BEAT_FILE_SET` | `PLUGIN_LICENSE` | `CONTRACT_PDF`), `resource_id`, `granted_at`, `revoked_at`.
- `download_logs`: `id`, `user_id`, `entitlement_id`, `storage_key`, `ip`, `downloaded_at`.

#### 4.7 AI Beat Manager, Publicação e Governança de Custos
- `beat_jobs`: `id`, `beat_id`, `status` (`QUEUED` | `PROCESSING` | `NEEDS_REVIEW` | `COMPLETED` | `FAILED` | `CANCELLED`), `current_step`, `config_snapshot_json`, `total_cost_usd`, `started_at`, `completed_at`.
- `beat_job_steps`: `id`, `beat_job_id`, `step_name`, `status` (`PENDING` | `PROCESSING` | `COMPLETED` | `NEEDS_REVIEW` | `FAILED` | `SKIPPED`), `provider`, `attempts`, `input_json`, `output_json`, `error_message`, `started_at`, `finished_at`.
- `beat_audio_analysis`: `id`, `beat_id`, `bpm`, `bpm_confidence`, `musical_key`, `scale`, `key_confidence`, `duration_sec`, `lufs_integrated`, `energy_score`, `danceability_score`, `genre_predictions_json`, `mood_predictions_json`, `instruments_predictions_json`, `segments_json` (intro, verse, drop/hook, outro), `best_clip_start_sec`, `best_clip_end_sec`, `analyzer_version`.
- `beat_name_candidates`: `id`, `beat_id`, `suggested_name`, `rationale`, `is_duplicate_flagged`, `selected`.
- `beat_visual_assets`: `id`, `beat_id`, `asset_type` (`COVER_1X1` | `COVER_16X9` | `COVER_9X16` | `VIDEO_YT_16X9` | `VIDEO_REEL_9X16`), `variant_index`, `provider`, `prompt_used`, `storage_key`, `status`, `selected`.
- `beat_content_packages`: `id`, `beat_id`, `locale` (`pt` | `en`), `yt_title`, `yt_description`, `yt_tags[]`, `ig_caption`, `hashtags[]`, `promo_copy`, `seo_title`, `seo_description`, `approved`.
- `publication_jobs`: `id`, `beat_id`, `channel` (`YOUTUBE` | `YOUTUBE_SHORTS` | `INSTAGRAM_REELS` | `MANUAL_EXPORT`), `asset_id`, `visibility` (`PRIVATE` | `UNLISTED` | `PUBLIC`), `playlist_id`, `scheduled_at`, `published_at`, `status`, `external_id`, `external_url`, `approved_by`, `approved_at`, `error_message`.
- `ai_usage_ledger`: `id`, `beat_job_id`, `step_name`, `service_category` (`AUDIO` | `LLM` | `IMAGE` | `VIDEO`), `provider`, `model`, `units`, `unit_type`, `cost_usd`, `cost_brl_snapshot`, `created_at`.
- `ai_budget_settings`: `id`, `monthly_limit_usd`, `warning_threshold_pct`, `require_approval_above_usd`, `allow_external_audio_upload` (default `false`), `auto_publish_enabled` (default `false`).

---

## 5. Estrutura do Painel Administrativo (`/admin`)

Painel com layout operacional limpo, foco em velocidade e **zero métricas inventadas** (todos os indicadores consultam diretamente o PostgreSQL).

| Seção | Funcionalidades Principais |
|---|---|
| **1. Visão Geral** | Receita real (BRL/USD) por período, pedidos recentes, jobs do AI Beat Manager em andamento, próximos agendamentos, alertas de custo de IA e saúde dos workers |
| **2. AI Beat Manager** | Zona de drag-and-drop (individual/lote WAV e MP3), fila em tempo real, acompanhamento visual por etapa com retomada (`retry from step`), revisão de análise/naming/preços/capas/vídeos e aprovação final |
| **3. Biblioteca de Beats** | Todos os beats (rascunhos, em revisão, publicados, vendidos como exclusivo), gestão de masters/stems/previews, editor completo PT/EN |
| **4. Loja de Beats (Regras)** | Configuração das licenças (Basic, Premium, Unlimited, Exclusive), matriz de precificação BRL/USD, templates de contratos PDF, marca d'água sonora (tag de voz + intervalo) |
| **5. Loja de Plugins** | Cadastro de plugins, upload de instaladores macOS/Windows, versionamento/changelog, geração/revogação de chaves de licença e monitoramento de ativações |
| **6. Conteúdos Gerados** | Biblioteca central de capas (1:1, 16:9, 9:16), visualizers, Reels, textos PT/EN, tags e pacotes de exportação manual |
| **7. Publicações** | Central multicanal (YouTube, Shorts, Instagram Reels), calendário de agendamentos, status de upload, links publicados, histórico por beat e preparação futura para distribuidoras digitais |
| **8. Serviços** | Gestão de pacotes de Mix & Master, pedidos ativos, player de revisão de versões e envio de arquivos finais |
| **9. Agendamentos** | Calendário operacional, regras de disponibilidade, bloqueios manuais, status de sincronização com Google Calendar |
| **10. Clientes** | Base de compradores/clientes, histórico de compras, licenças emitidas, downloads realizados e suporte |
| **11. Pedidos** | Tabela de pedidos com filtro por status/moeda/gateway, visualização de webhooks, reemissão de contrato PDF, gestão de reembolsos |
| **12. Financeiro** | Receita bruta/líquida por moeda (BRL/USD) e produto (Beats, Plugins, Serviços), taxas de gateway registradas, exportação CSV contábil |
| **13. Marketing & SEO** | Metadados globais, cupons de desconto, links de campanha/UTM, gestão do Press Kit e contatos recebidos |
| **14. Custos de IA & Governança** | Painel dedicado: custo por análise, imagem, vídeo e por beat; consumo mensal vs. teto configurado; bloqueios automáticos; log de chamadas pagas |
| **15. Integrações & Configurações** | Conexões OAuth (YouTube, Meta/Instagram, Google Calendar), chaves de pagamento (Mercado Pago, Stripe), seleção de provedores de IA, consentimento de envio de áudio e política de publicação |

---

## 6. Tecnologias Recomendadas

| Camada | Tecnologia | Justificativa Arquitetural |
|---|---|---|
| **Frontend & SSR** | **Next.js 15 (App Router) + React 19 + TypeScript** | SEO técnico nativo (metadata, sitemap, Open Graph, JSON-LD), performance mobile, i18n (`next-intl`), Server Components |
| **Estilização & Motion** | **Tailwind CSS + Framer Motion + GSAP (ScrollTrigger)** | Direção de arte sob medida sem depender de templates; controle fino de animações cinematográficas com suporte nativo a `prefers-reduced-motion` |
| **Áudio no Browser** | **Web Audio API + Wavesurfer.js (customizado)** | Player global contínuo entre páginas, waveform real pré-calculada (sem baixar o MP3 inteiro para desenhar ondas), comparador A/B sincronizado para Mix & Master |
| **Backend Core** | **Node.js (TypeScript) + Prisma ORM** | Tipagem compartilhada com o frontend, ecossistema maduro para Mercado Pago, Stripe, Google/Meta APIs e BullMQ |
| **Banco de Dados** | **PostgreSQL 16 (Supabase Postgres ou Neon)** | Transações ACID para vendas exclusivas, `EXCLUDE USING gist` para agenda, JSONB para análises musicais e metadados |
| **Fila & Workers** | **Redis + BullMQ** | Retentativas exponenciais, retomada por etapa, concorrência controlada, progresso em tempo real (SSE/WebSocket) |
| **Análise Musical (MIR)** | **Python 3.11 + FastAPI + Essentia + librosa + Demucs (opcional)** | Estado da arte em BPM, tonalidade, escala, segmentação de refrão/drop e classificação de gênero/mood com nível de confiança — rodando localmente sem custo por chamada |
| **Processamento de Mídia** | **FFmpeg + Remotion (ou Canvas/WebGL headless)** | Marca d'água sonora determinística, conversão multi-formato, renderização automatizada de visualizers 16:9 e Reels 9:16 com identidade visual da marca |
| **Geração de PDFs** | **React-PDF ou Playwright HTML-to-PDF** | Contratos de licença personalizados por compra com hash de autenticidade e Press Kit PDF diagramado editorialmente |
| **Storage & CDN** | **Cloudflare R2 + Cloudflare CDN** | Compatível com S3, **zero taxa de egress** (crítico para WAV, stems, instaladores de plugins e vídeos 1080p), suporte nativo a Signed URLs |
| **Observabilidade** | **Sentry + Pino (logs estruturados) + OpenTelemetry** | Rastreamento de falhas em pagamentos, webhooks e jobs de mídia |

---

## 7. APIs, Integrações Necessárias e Requisitos de Aprovação Externa

| Integração | Finalidade | Autenticação / Requisitos Reais | Observação Importante |
|---|---|---|---|
| **Mercado Pago API** | Checkout BRL (PIX + Cartão) | Access Token + Webhook Secret (conta comercial/CPF-CNPJ BR) | Webhooks validados via assinatura `x-signature` |
| **Stripe API** | Checkout Internacional (USD + Apple/Google Pay) | Secret Key + Webhook Signing Secret | Suporte a webhooks idempotentes (`checkout.session.completed` / `payment_intent.succeeded`) |
| **Google Calendar API** | Sincronização de disponibilidade e eventos de sessões/mentorias | OAuth 2.0 (Google Cloud Console) | Requer verificação de app se público; para uso exclusivo do admin pode rodar com conta própria autorizada |
| **YouTube Data API v3** | Upload de visualizers/Shorts, playlists, thumbnails, agendamento | OAuth 2.0 (`youtube.upload`, `youtube`) | **Crítico:** Projetos não auditados pelo Google têm vídeos enviados via API travados como `private` até aprovação do formulário de auditoria de compliance da YouTube API |
| **Meta / Instagram Graph API** | Publicação de Reels, legendas e acompanhamento | Meta App + Conta Instagram **Profissional (Business/Creator)** vinculada a Página Facebook + App Review (`instagram_content_publish`) | Enquanto não aprovado ou se houver restrição de conta, a plataforma gera automaticamente o **Pacote de Publicação Manual** |
| **LLM Provider (Desacoplado)** | Naming Engine, descrições PT/EN, SEO, roteiros/legendas | API Key (ex.: Google Gemini API / OpenAI / Anthropic — via adapter) | Recebe apenas metadados estruturados (nunca envia WAV sem opt-in) |
| **Image Gen Provider (Desacoplado)** | Capas 1:1, 16:9, 9:16 alinhadas à direção de arte | API Key (ex.: Imagen / Gemini Image / OpenAI `gpt-image-1` / Flux via fal.ai ou Replicate) | Verificação obrigatória de licença de uso comercial do provedor escolhido |
| **Video Gen Provider (Opcional / Desacoplado)** | Cenas cinematográficas curtas por IA para fundos | API Key (ex.: Veo / Runway / Kling / Luma) | **Opcional:** motor local FFmpeg + Remotion garante 100% de autonomia sem custo variável alto |
| **E-mail Transacional** | Recibos, links de acesso, confirmações de agendamento, alertas | API Key (Resend ou Postmark) | Domínio próprio autenticado (SPF, DKIM, DMARC) |

---

## 8. Serviços Externos e Custos Estimados

> **Nota de transparência:** Os valores abaixo são estimativas de mercado para planejamento arquitetural (em USD) e devem ser confirmados nos sites oficiais dos provedores no momento da contratação. Ferramentas open source (Essentia, librosa, FFmpeg, Remotion) foram priorizadas para manter o custo por beat extremamente baixo.

### 8.1 Infraestrutura Fixa Mensal Estimada
| Componente | Fase Inicial / MVP | Fase Escala / Produção Intensa |
|---|---|---|
| **Web App (Next.js — Vercel / Railway / VPS)** | \$0 – \$20 / mês | \$20 – \$50 / mês |
| **PostgreSQL + Redis (Supabase/Neon + Upstash/Railway)** | \$0 – \$25 / mês | \$35 – \$80 / mês |
| **Worker de Áudio + Vídeo (VPS dedicada 4 vCPU / 8 GB RAM — Hetzner/Railway/Render)** | \$15 – \$30 / mês | \$40 – \$90 / mês |
| **Storage + CDN (Cloudflare R2 — primeiros 10 GB grátis, egress \$0)** | \$0 – \$5 / mês | \$10 – \$30 / mês |
| **E-mail Transacional (Resend) + Monitoramento (Sentry)** | \$0 (free tier) | \$20 / mês |
| **Subtotal Infraestrutura Fixa** | **~\$15 – \$80 / mês** | **~\$125 – \$270 / mês** |

### 8.2 Custos Variáveis por Beat Processado (AI Beat Manager)
| Etapa | Estratégia Padrão (Econômica / Local-First) | Estratégia Premium (Com Vídeo Generativo por IA) |
|---|---|---|
| **Análise Musical (Essentia + librosa)** | **\$0,00** (worker próprio) | **\$0,00** (worker próprio) |
| **Watermark + Conversões + Waveform (FFmpeg)** | **\$0,00** (worker próprio) | **\$0,00** (worker próprio) |
| **Naming + Descrições PT/EN + SEO + Copy (LLM)** | ~\$0,01 – \$0,05 | ~\$0,02 – \$0,08 |
| **Capas IA (1:1 + adaptações 16:9 e 9:16)** | ~\$0,04 – \$0,20 | ~\$0,08 – \$0,30 |
| **Visualizer 16:9 + Reels 9:16** | **\$0,00** (Remotion + FFmpeg local) | ~\$0,50 – \$3,00 (clipe IA em loop + composição FFmpeg) |
| **Custo Total Estimado por Beat** | **~\$0,05 – \$0,25 / beat** | **~\$0,60 – \$3,38 / beat** |

### 8.3 Taxas de Gateway de Pagamento (Por Transação)
- **Mercado Pago (Brasil):** PIX ~0,99% | Cartão de Crédito ~3,99% a 4,99% (conforme prazo de recebimento).
- **Stripe (Internacional):** ~2,9% + \$0,30 por transação (+ taxas de cartão internacional/conversão conforme conta).

---

## 9. Estratégia de Processamento de Áudio e Vídeo

### 9.1 Processamento de Áudio (Worker Python + FFmpeg)
1. **Ingestão Segura:** Upload direto do navegador para o bucket privado via **Presigned PUT URL** (evita gargalo de memória no servidor web e suporta arquivos WAV de 100+ MB em lote).
2. **Validação & Metadados Técnicos:** `ffprobe` verifica integridade, codec, sample rate (44.1/48 kHz), bit depth (16/24-bit), canais e duração; gera hash `SHA-256` para detectar uploads duplicados.
3. **Extração Musical (MIR Local):**
   - **BPM & Beat Grid:** Essentia `RhythmExtractor2013` + validação cruzada com `librosa.beat.beat_track` (gera estimativa + índice de confiança; alerta se houver ambiguidade de half-time/double-time).
   - **Tonalidade & Escala:** Essentia `KeyExtractor` (perfis Temperley / EDMA) com `strength` (confiança).
   - **Dinâmica & Energia:** Loudness integrado (`LUFS`), pico real (`dBTP`), centroide espectral, densidade rítmica e curva de energia por janela temporal.
   - **Classificação Probabilística:** Modelos locais Essentia TensorFlow (ex.: `discogs-effnet` + cabeças de gênero/mood/instrumentação) retornando **Top-K com probabilidades explícitas** — nunca afirmados como verdades absolutas.
   - **Detecção do Melhor Trecho (Hook/Drop):** Análise de novidade estrutural + pico de energia vocal/rítmica para identificar pontos limpos de início/fim em compassos para Reels/Shorts (15s, 30s ou 45s configuráveis).
4. **Derivados Comerciais & Protegidos:**
   - Gera **waveform JSON** leve para renderização instantânea no player.
   - Gera **Preview MP3 (192 kbps)** com **marca d'água sonora** (tag de voz configurável mixada em intervalos regulares via `ffmpeg amix/adelay`).
   - Gera **MP3 320 kbps sem tag** (para licenças Basic+) mantendo o **WAV master original intacto** no bucket privado.

### 9.2 Processamento de Vídeo (Dual Engine — Zero Lock-in)
- **Motor Principal (Sempre Disponível — Custo Marginal Zero):** **Remotion + Canvas/WebGL + FFmpeg**.
  - Extrai bandas de frequência (sub-bass, mids, highs) diretamente do áudio para dirigir ondas sonoras, partículas, pulsação de luz, zoom cinematográfico sobre a capa gerada, tipografia animada do nome do beat e assinatura/logo da marca.
  - Renderiza em **16:9 (1920x1080, 30/60fps)** para YouTube (duração completa do beat) e **9:16 (1080x1920)** para Reels/Shorts (2 a 3 variantes visuais usando os melhores trechos detectados).
- **Motor Secundário Opcional (IA Generativa por API):**
  - Quando habilitado pelo admin e dentro do teto de custos, solicita um clipe de fundo cinematográfico/abstrato em loop (5–10s) a um provedor configurável via adapter e compõe sobre ele os elementos reativos ao áudio, tipografia e marca via FFmpeg/Remotion.

---

## 10. Arquitetura do AI Beat Manager

*(O fluxo operacional passo a passo, estados, contratos de dados e governança estão detalhados integralmente em [AI_AUTOMATION_FLOW.md](file:///c:/Users/harry/duacepresskit/AI_AUTOMATION_FLOW.md)).*

Resumo estrutural:
- **Orquestrador DAG com Checkpoints:** Cada beat enviado cria um `beat_job` dividido em etapas independentes (`INGEST` -> `AUDIO_ANALYSIS` -> `DERIVATIVES` -> `NAMING` -> `COPY_SEO` -> `PRICING` -> `COVER_GEN` -> `VIDEO_GEN` -> `STORE_DRAFT` -> `REVIEW_GATE` -> `PUBLISH`).
- **Retomada Granular:** Se uma etapa falhar (ex.: timeout de API de imagem ou cota do YouTube), o admin pode reexecutar **apenas aquela etapa** sem perder a análise musical, os textos ou os vídeos já renderizados.
- **Módulo de Precificação Baseado em Regras:** Combina tabela base do artista (BRL/USD), tier de licença, modificadores configuráveis (complexidade, stems inclusos, exclusividade) e histórico real de vendas — **nunca publica valores fora das regras autorizadas**.
- **Controle de Custos Integrado:** Pré-calcula custo estimado antes de etapas pagas, registra cada chamada em `ai_usage_ledger` e bloqueia execuções automáticas ao atingir o limite mensal configurado.

---

## 11. Estratégia de Pagamentos, Licenciamento e Plugins

### 11.1 Checkout Dual-Market (Brasil + Internacional)
- **Detecção + Escolha Livre:** Moeda sugerida pelo locale/região (`BRL` para Brasil, `USD` para exterior), mas sempre alternável pelo usuário.
- **Preços Explícitos por Mercado:** Cada beat, licença, plugin e serviço possui preço explícito em `BRL` e `USD` configurado no painel (evita distorções cambiais).
- **Fluxo de Pagamento Seguro:**
  1. Cliente seleciona itens e informa dados contratuais (nome legal e nome artístico).
  2. Se houver **Exclusive Rights** ou **Agendamento**, o backend cria uma reserva temporária (`HOLD` de 15 min) com lock transacional.
  3. Gateway (Mercado Pago ou Stripe) processa o pagamento.
  4. **Webhook assinado** confirma o pagamento -> transação idempotente marca `orders.status = PAID`, gera `entitlements`, gera **PDF do Contrato de Licença personalizado** (com dados do comprador, termos da licença, data/hora e hash SHA-256), gera chaves de plugin (se aplicável), confirma evento no Google Calendar (se agendamento) e envia e-mail transacional.
  5. Em caso de estorno/chargeback via webhook, os `entitlements` e chaves de plugin são revogados automaticamente e auditados.

### 11.2 Infraestrutura de Licenciamento de Plugins
- Cada compra emite uma `license_key` única vinculada ao `user_id` e limite de dispositivos (`max_devices`, ex.: 2 ou 3 máquinas).
- API dedicada preparada para integração futura com o binário do plugin (JUCE/C++):
  - `POST /api/v1/plugin-licensing/activate` (valida chave + `device_hash`, retorna token assinado Ed25519 para validação offline).
  - `POST /api/v1/plugin-licensing/deactivate` (libera slot de máquina).
  - `POST /api/v1/plugin-licensing/verify` (verifica status e última versão disponível).

---

## 12. Segurança e Proteção de Arquivos e Propriedade Intelectual

| Vetor de Risco | Controle Arquitetural Implementado |
|---|---|
| **Vazamento de WAVs/Stems/Instaladores** | Bucket privado com acesso público bloqueado; entregas exclusivamente via **Signed URLs temporárias (5–15 min)** geradas após checagem de `entitlement` válido; registro em `download_logs` com rate limit |
| **Pirataria de Previews** | Previews públicos em bitrate intermediário com marca d'água sonora periódica; headers anti-hotlink e URLs separadas dos masters |
| **Exposição de Instrumentais a IAs Externas** | Análise musical 100% local (Python/Essentia); envio de áudio bruto para serviços externos **desabilitado por padrão** (`allow_external_audio_upload = false`), exigindo opt-in explícito e validação de termos comerciais/privacidade |
| **Fraude em Pagamentos / Bypass de Entrega** | Validação criptográfica de webhooks (Stripe Signature / Mercado Pago `x-signature`), checagem de valor/moeda no backend, idempotência por `provider_payment_id` |
| **Roubo de Credenciais e Tokens OAuth** | Zero segredos no frontend; tokens OAuth (YouTube, Meta, Google Calendar) criptografados no banco com **AES-256-GCM** usando chave KMS/env rotacionável |
| **Publicação Não Autorizada** | Flag global `auto_publish_enabled = false` por padrão; aprovação explícita registrada com `approved_by` e timestamp antes de qualquer disparo |
| **Acesso Indevido ao Admin** | Autenticação forte (Argon2id + cookies `HttpOnly`, `Secure`, `SameSite=Lax`), suporte a 2FA (TOTP) para conta Admin, RBAC rigoroso em middleware e service layer |
| **Perda de Dados** | Backups diários automatizados do PostgreSQL (point-in-time recovery) + versionamento de objetos no bucket de masters |

---

## 13. Cronograma de Desenvolvimento por Fases (Incremental)

Cada fase será entregue com: **escopo detalhado, tecnologias, integrações/API keys, custos envolvidos, implementação, testes e solicitação de aprovação** antes de avançar.

| Fase | Nome | Entregáveis Principais | Gate de Aprovação |
|---|---|---|---|
| **Fase 1** | **Pesquisa Artística, Materiais & Branding** | Pesquisa em fontes públicas, cruzamento com materiais fornecidos, análise do Google Drive, relatório de fatos confirmados vs. pendentes e proposta de direção criativa | Aprovação do relatório de marca e direção visual |
| **Fase 2** | **Arquitetura, Identidade Visual & Protótipo** | Setup do monorepo/projeto, design system (paleta real, tipografia, tokens, motion), schema PostgreSQL inicial e protótipo navegável das telas-chave | Aprovação da identidade visual e arquitetura executável |
| **Fase 3** | **Site Oficial, Portfólio & Press Kit** | Home cinematográfica, About, Portfolio, Press Kit interativo + geração de PDF, Contact, i18n PT/EN e SEO técnico completo | Aprovação do site institucional |
| **Fase 4** | **Music Store (Beats & Plugins)** | Catálogo de beats, player global com waveform, sistema de licenças configuráveis, contratos PDF, catálogo e infraestrutura de plugins/versões/chaves | Aprovação da loja e fluxo de catálogo |
| **Fase 5** | **Serviços, Agendamentos & Checkout** | Mix & Master (comparador A/B + upload de stems), Sessões Presenciais (trava de agenda + Google Calendar), Mentorias, Checkout BRL (Mercado Pago) e USD (Stripe) + webhooks | Aprovação do checkout real e agendamentos |
| **Fase 6** | **Admin Dashboard & Client Area** | Painel administrativo completo (métricas reais, pedidos, financeiro, clientes, catálogo, press kit) e Área do Cliente (downloads assinados, licenças, plugins, pedidos) | Aprovação da operação completa |
| **Fase 7** | **AI Beat Manager — Core (Áudio, Naming, Copy & Preço)** | Upload em lote para R2, fila BullMQ, Worker Python (Essentia/librosa), watermark FFmpeg, Naming Engine com deduplicação, descrições PT/EN, precificação por regras, ledger de custos | Aprovação da acurácia e fluxo de cadastro automático |
| **Fase 8** | **AI Cover, Visualizer & Reels Generator** | Adapter de capas IA (1:1, 16:9, 9:16), motor de visualizers 16:9 e Reels 9:16 (Remotion + FFmpeg + adapter opcional de vídeo IA), seleção de variantes | Aprovação da qualidade visual/audiovisual |
| **Fase 9** | **Publicação Multicanal (YouTube & Instagram)** | OAuth YouTube Data API v3 (upload, playlist, thumbnail, agendamento), integração Meta Graph API para Reels + Pacote de Publicação Manual, central e histórico multicanal | Aprovação das integrações e regras de publicação |
| **Fase 10** | **Testes, Segurança, Performance & Go-Live** | Testes E2E (checkout, webhooks, licenças, pipeline), auditoria de segurança/OWASP, otimização Core Web Vitals mobile, monitoramento, backups e deploy em produção | Lançamento oficial |

