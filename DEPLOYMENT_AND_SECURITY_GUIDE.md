# DUACE OS — Guia de Deploy, Segurança & Operação em Produção

Este guia consolida todas as configurações necessárias para publicar o **DUACE OS** (`duace.com.br`) com segurança de nível comercial, pagamentos reais (BRL & USD), Google Calendar, AI Beat Manager e publicação multicanal.

---

## 1. Pré-Requisitos de Infraestrutura Recomendados

| Camada | Recomendação | Observação |
|---|---|---|
| **App Web + APIs (Next.js 15)** | VPS Linux (Docker/PM2) ou Railway/Render com **FFmpeg instalado** | Necessário para renderizar vídeos `.MP4` (16:9 e 9:16) e capas PNG no AI Beat Manager. (Funções serverless padrão como Vercel não incluem FFmpeg persistente + disco local). |
| **Banco de Dados** | **Supabase PostgreSQL** (schema pronto em `prisma/schema.prisma`) | Execute `npx prisma db push` após configurar `DATABASE_URL`. |
| **Storage Privado de Masters** | Cloudflare R2 / AWS S3 / Supabase Private Bucket | Em produção multi-instância, mova `data/private-uploads/` para bucket privado com URLs assinadas temporárias. |
| **Monitoramento** | `GET /api/health` | Endpoint leve sem segredos retornando status `ok`, uptime e disponibilidade do FFmpeg. |

---

## 2. Checklist Obrigatório Pré-Go-Live (Segurança)

1. **Troque a senha padrão do Super Administrador (`DUACE`):**
   - Defina `SUPER_ADMIN_PASSWORD` forte no `.env.local` **e** altere a senha da conta proprietária em `Minha Conta → Perfil & Segurança`.
2. **Defina `OAUTH_ENCRYPTION_KEY` única:**
   - Gere uma chave aleatória de 64 caracteres hex (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) para criptografia **AES-256-GCM** dos tokens OAuth do YouTube e Instagram.
3. **Remova as contas de QA/teste antes de abrir ao público:**
   - Acesse `/dashboard/admin` → **Usuários & RBAC** e exclua `admin.teste@duace.com.br`, `vendas.teste@duace.com.br` e `cliente.teste@duace.com.br` quando terminar seus testes.
4. **HTTPS obrigatório (`PUBLIC_APP_URL=https://duace.com.br`):**
   - Cookies `duace_session` automaticamente ativam `Secure: true` quando `NODE_ENV=production`.
   - Headers de segurança já ativos em `next.config.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, `poweredByHeader: false`.
5. **Backups periódicos:**
   - Faça download de snapshots sanitizados pelo botão **Baixar Backup JSON** (`GET /api/admin/backup`, exclusivo `SUPER_ADMIN` `DUACE`) e ative backups automáticos diários no Supabase PostgreSQL.

---

## 3. Ativação das Integrações Externas

### 3.1 Pagamentos Brasil — Mercado Pago (PIX & Cartão BRL)
1. Crie uma aplicação em [Mercado Pago Developers](https://www.mercadopago.com.br/developers).
2. Copie o **Access Token de Produção** para `MERCADO_PAGO_ACCESS_TOKEN`.
3. Configure o webhook para `POST https://duace.com.br/api/webhooks/mercadopago` (evento `payment`) e copie a chave secreta para `MERCADO_PAGO_WEBHOOK_SECRET`.

### 3.2 Pagamentos Internacionais — Stripe (USD / Cartão Global)
1. No [Stripe Dashboard](https://dashboard.stripe.com/), copie sua chave secreta para `STRIPE_SECRET_KEY`.
2. Registre o webhook `POST https://duace.com.br/api/webhooks/stripe` escutando `checkout.session.completed` e salve o Signing Secret em `STRIPE_WEBHOOK_SECRET`.

### 3.3 Google Calendar (Sessões Presenciais & Mentorias)
1. No Google Cloud Console, habilite a **Google Calendar API** e crie uma **Service Account**.
2. Compartilhe o calendário oficial do estúdio com o e-mail da Service Account (permissão *Fazer alterações em eventos*).
3. Preencha `GOOGLE_CALENDAR_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL` e `GOOGLE_PRIVATE_KEY` no `.env.local`.

### 3.4 YouTube Auto Publisher (YouTube Data API v3)
1. No Google Cloud Console, habilite a **YouTube Data API v3** e crie credenciais OAuth 2.0 (Web Application).
2. Cadastre a Redirect URI: `https://duace.com.br/api/admin/publishing/oauth/youtube/callback`.
3. Preencha `YOUTUBE_CLIENT_ID` e `YOUTUBE_CLIENT_SECRET`, depois conecte o canal em `/dashboard/admin` → **Publicações (YT/IG)** e ative o **Consentimento Explícito de Publicação**.

### 3.5 Instagram Reels Publisher (Meta Graph API)
1. Crie um App no [Meta for Developers](https://developers.facebook.com/) com produto **Instagram Graph API** e permissões `instagram_basic`, `instagram_content_publish`, `pages_show_list`.
2. Garanta que o perfil `@duaceoficial` esteja como **Conta Profissional** vinculada a uma Página do Facebook.
3. Cadastre a Redirect URI: `https://duace.com.br/api/admin/publishing/oauth/instagram/callback`, preencha `META_APP_ID`, `META_APP_SECRET` e `PUBLIC_APP_URL=https://duace.com.br`.

### 3.6 IA Externa Opcional (AI Beat Manager)
- O **AI Beat Manager** já opera 100% localmente a **US$ 0,00** (DSP local Node.js + Capas PNG/SVG + Visualizer MP4 FFmpeg + Content Manager bilíngue).
- Para enriquecimento de naming/copy via LLM ou capas via IA generativa, preencha opcionalmente `GEMINI_API_KEY` ou `OPENAI_API_KEY`, configure seu **limite mensal (USD)** e habilite o consentimento na aba **AI Beat Manager → Custos de IA**.

---

## 4. Comandos de Build & Produção

```bash
# 1. Instalar dependências
npm ci

# 2. Validar schema Prisma
npx prisma validate

# 3. Verificar tipos TypeScript
npm run typecheck

# 4. Gerar build de produção otimizado
npm run build

# 5. Subir servidor de produção
npm run start
```

