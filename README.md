# DUACE OS — Plataforma Artística, Comercial & AI Beat Manager

Plataforma digital proprietária desenvolvida para **DUACE (Marcelo Favilla)** — Produtor Musical, DJ e Artista (Brasil & Internacional).

## Documentação Arquitetural (Fases 1 & 2)
- [PROJECT_MASTERPLAN.md](./PROJECT_MASTERPLAN.md) — Arquitetura geral, mapa de páginas, banco de dados, pagamentos, segurança, custos e cronograma de 10 fases.
- [AI_AUTOMATION_FLOW.md](./AI_AUTOMATION_FLOW.md) — Especificação técnica completa do pipeline DAG do **AI Beat Manager**.
- [BRAND_RESEARCH_AND_CREATIVE_DIRECTION.md](./BRAND_RESEARCH_AND_CREATIVE_DIRECTION.md) — Dossiê de marca verificado, curadoria do Google Drive e direção criativa (*Architectural Editorial × Sonic Hardware*).
- [RELEASE_OFICIAL_DUACE.md](./RELEASE_OFICIAL_DUACE.md) — Novo Release Oficial bilíngue (PT-BR & EN) atualizado com grandes lançamentos.

## Stack Atual (Fase 3)
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **PDF Engine:** `pdf-lib` (geração real de Press Kit PDF bilíngue PT-BR / EN no backend)
- **Validação & APIs:** Zod (`POST /api/contact`, `GET /api/press-kit/pdf`)
- **Banco de Dados (Modelagem Pronta):** PostgreSQL + Prisma ORM (`prisma/schema.prisma` — 29 modelos validados)
- **Internacionalização & Moedas:** PT-BR / EN + BRL / USD + SEO (JSON-LD, Sitemap, Robots)

## Executar Localmente

```bash
npm install
npm run dev
```

Rotas disponíveis:
- `http://localhost:3000/` — Home Cinematográfica (Hero Multi-Cena, Grandes Lançamentos, Editorial, Prévia Music Store & AI Beat Manager)
- `http://localhost:3000/about` — Sobre & Linha do Tempo Artística
- `http://localhost:3000/portfolio` — Portfólio Completo (13 Lançamentos + YouTube, Discografia, Main Shows, Cinema, Galeria Lightbox)
- `http://localhost:3000/press-kit` — Press Kit Interativo + Download de Fotos, Logos PNG e PDF Oficial (PT/EN)
- `http://localhost:3000/beats` — Loja de Beats com Player Global Persistente, Filtros, Licenças e Contratos PDF (`/beats/[slug]`)
- `http://localhost:3000/plugins` — Loja de Plugins de Áudio com Interface Interativa e Verificação de Chaves (`/plugins/[slug]`)
- `http://localhost:3000/minha-conta` — Autenticação (Cadastro Cliente, Login, Recuperação/Redefinição de Senha)
- `http://localhost:3000/dashboard` — Roteamento automático para os 4 níveis RBAC (`/dashboard/admin`, `/dashboard/site-admin`, `/dashboard/sales`, `/dashboard/client`)
- `http://localhost:3000/contact` — Booking, Produção, Parcerias e Imprensa (`POST /api/contact`)
- `http://localhost:3000/design-system` — Design System vivo & Mapa do Banco Prisma

## Validação & Build

```bash
npm run db:validate
npm run typecheck
npm run build
```

