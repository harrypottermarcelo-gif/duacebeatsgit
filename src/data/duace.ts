// DUACE — Verified Artist Data (Phase 1 & 2 Enriched with Official Releases + YouTube)
// Sources: Official DUACE Mídia Kit PDF + Google Drive DUACE PRESSKIT + Apple Music Artist ID 1474293828 + Verified YouTube oEmbeds.
// Zero fabricated credits, covers, or links.

export interface MainShow {
  name: string;
  year?: string;
  crowd: string;
}

export interface FeaturedRelease {
  id: string;
  title: string;
  artists: string;
  rolePt: string;
  roleEn: string;
  year: number;
  category: "headliner" | "production" | "international";
  cover: string;
  youtubeUrl: string;
  notePt: string;
  noteEn: string;
  spotlight?: boolean;
}

export interface DiscographyItem {
  title: string;
  year: number;
  type: "Single" | "EP / Album" | "Production";
  notePt?: string;
  noteEn?: string;
}

export interface PressHighlight {
  outlet: string;
  headline: string;
  category: string;
}

export interface LicensePreview {
  code: "BASIC" | "PREMIUM" | "UNLIMITED" | "EXCLUSIVE";
  namePt: string;
  nameEn: string;
  priceBrl: number;
  priceUsd: number;
  formats: string[];
  streamsPt: string;
  streamsEn: string;
  highlight?: boolean;
}

export const DUACE_BRAND = {
  stageName: "DUACE",
  legalName: "Marcelo Favilla",
  domain: "duace.com.br",
  instagramHandle: "@duaceoficial",
  instagramUrl: "https://www.instagram.com/duaceoficial",
  youtubeChannelUrl: "https://music.youtube.com/@Duace",
  appleMusicUrl: "https://music.apple.com/br/artist/duace/1474293828",
  linktreeUrl: "https://linktr.ee/duaceoficial",
  bookingEmail: "contato@duace.com.br",
  bookingWhatsappDisplay: "+55 21 96934-4291",
  bookingWhatsappHref: "https://wa.me/5521969344291",
  originPt: "Rio de Janeiro, Brasil",
  originEn: "Rio de Janeiro, Brazil",
  rolesPt: ["Produtor Musical", "DJ", "Artista"],
  rolesEn: ["Music Producer", "DJ", "Recording Artist"],
  metrics: {
    followersMediaKit: "+15k",
    spotifyMonthlyMediaKit: "+6k",
    peakSingleShowCrowd: "80k",
    majorFestivalsCombined: "320k+",
  },
  shortBioPt:
    "Produtor musical, DJ e artista originário do Rio de Janeiro. Braço direito do DJ Cia e DJ oficial do MC Lan, DUACE assina produções e lançamentos ao lado de Alok, VINNE, MC Lan, Bibi Babydoll, MC GW, MC GP, MC Meno K, Reykon, Kawe e DJ Cia — unindo funk, trap, rap e música eletrônica nos maiores palcos do Brasil.",
  shortBioEn:
    "Brazilian music producer, DJ, and recording artist born in Rio de Janeiro. Right-hand collaborator to DJ Cia and official DJ for MC Lan, DUACE co-produces and releases tracks alongside Alok, VINNE, MC Lan, Bibi Babydoll, MC GW, MC GP, MC Meno K, Reykon, Kawe, and DJ Cia — bridging funk, trap, hip-hop, and electronic music on Brazil's biggest stages.",
  fullBioPt: [
    "Originário do Rio de Janeiro, DUACE (Marcelo Favilla) consolidou-se como uma das mentes criativas mais versáteis da música urbana e eletrônica contemporânea — atuando com a mesma autoridade nos bastidores de grandes estúdios e no comando das maiores pistas e festivais do país.",
    "Construindo uma ponte rara entre a escola clássica do hip-hop brasileiro e o som global de pista, destacou-se como braço direito do renomado DJ Cia e como DJ oficial e colaborador estratégico de MC Lan. Sua assinatura impulsiona lançamentos de destaque como \"Novela\" (Alok, VINNE e MC Lan, pela Warner Music Brasil), \"Automotivo do Calor\" (com Bibi Babydoll e MC Lan), \"Com Quem Será\" (com MC GW, MC Lan e DJ Kaio Mix), \"Modo Vagabundo\" (com MC GP, MC Meno K e DJ Kaio Mix), \"All Eyes\" e \"Bunda Balança\" (com MC Lan), \"Lance Casual\" (com DJ Cia, Oik e Blue Mary) e o crossover internacional \"JEJE\" ao lado do colombiano Reykon, Kawe e Wayne Flenory.",
    "Nos palcos e em projetos especiais, sua trajetória soma colaborações e presença no mesmo palco e no mesmo evento que Racionais MC's, Haikaiss, Matuê, Teto, Xamã, Yunk Vino, Neo Beats, Sain, Chris, Cleo Pires, Leo Picon e ícones internacionais como Twista, Fatman Scoop e Trina — ultrapassando 320 mil pessoas nos principais eventos do país (incluindo Deixa em Off 80k e REP Festival 60k). No cinema, integrou o longa \"Noites Alienígenas\", vencedor de Melhor Filme no Festival de Gramado e disponível na Netflix.",
  ],
  fullBioEn: [
    "Born in Rio de Janeiro, DUACE (Marcelo Favilla) has emerged as one of the most versatile creative forces in Brazil's contemporary urban and electronic music landscape — operating with equal command inside high-level recording studios and in front of massive festival audiences.",
    "Bridging classic Brazilian hip-hop heritage with cutting-edge global club culture, he rose as the trusted right-hand collaborator to DJ Cia and the official DJ and studio partner for MC Lan. His sonic signature powers standout releases including \"Novela\" (Alok, VINNE & MC Lan via Warner Music Brazil), \"Automotivo do Calor\" (with Bibi Babydoll & MC Lan), \"Com Quem Será\" (with MC GW, MC Lan & DJ Kaio Mix), \"Modo Vagabundo\" (with MC GP, MC Meno K & DJ Kaio Mix), \"All Eyes\" and \"Bunda Balança\" (with MC Lan), \"Lance Casual\" (with DJ Cia, Oik & Blue Mary), and the international crossover \"JEJE\" featuring Colombian star Reykon, Kawe, and Wayne Flenory.",
    "Across studios and live venues, DUACE's trajectory combines collaborations with appearances on the same stages and events as Racionais MC's, Haikaiss, Matuê, Teto, Xamã, Yunk Vino, Neo Beats, Sain, Chris, Cleo Pires, Leo Picon, and international hip-hop heavyweights Twista, Fatman Scoop, and Trina — energizing over 320,000 attendees at landmark events including Deixa em Off (80k) and REP Festival (60k). Extending into cinema, he appeared in \"Noites Alienígenas\" (Alien Nights), winner of Best Film at the Gramado Film Festival and streaming globally on Netflix.",
  ],
} as const;

export const FEATURED_RELEASES: FeaturedRelease[] = [
  {
    id: "novela",
    title: "Novela",
    artists: "Alok, VINNE & MC Lan (Prod. Duace)",
    rolePt: "Produção & Composição",
    roleEn: "Production & Songwriting",
    year: 2023,
    category: "headliner",
    cover: "/media/duace/releases/novela.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=RoC0_bbw_fY",
    notePt: "Lançamento Warner Music Brasil unindo música eletrônica, funk e phonk no retorno de MC Lan.",
    noteEn: "Warner Music Brazil crossover uniting electronic music, Brazilian funk, and phonk.",
    spotlight: true,
  },
  {
    id: "automotivo-do-calor",
    title: "Automotivo do Calor",
    artists: "Duace & Bibi Babydoll (feat. MC Lan)",
    rolePt: "Artista Principal & Produção",
    roleEn: "Lead Artist & Production",
    year: 2025,
    category: "headliner",
    cover: "/media/duace/releases/automotivo-do-calor.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=P6lYdiYxo9s",
    notePt: "Parceria explosiva com Bibi Babydoll e MC Lan na estética automotivo/funk.",
    noteEn: "High-voltage Brazilian automotivo funk collaboration with Bibi Babydoll & MC Lan.",
  },
  {
    id: "com-quem-sera",
    title: "Com Quem Será",
    artists: "DJ Kaio Mix & Duace (feat. MC GW & MC Lan)",
    rolePt: "Artista Principal & Produção",
    roleEn: "Lead Artist & Production",
    year: 2025,
    category: "headliner",
    cover: "/media/duace/releases/com-quem-sera.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=V8ITz9YrBA0",
    notePt: "Encontro de peso reunindo MC GW, MC Lan e DJ Kaio Mix.",
    noteEn: "Heavyweight Brazilian funk collaboration featuring MC GW, MC Lan & DJ Kaio Mix.",
  },
  {
    id: "modo-vagabundo",
    title: "Modo Vagabundo",
    artists: "MC GP, MC Meno K, MC Dena & DJ Kaio Mix (feat. Duace)",
    rolePt: "Produção & Feat",
    roleEn: "Production & Feature",
    year: 2025,
    category: "headliner",
    cover: "/media/duace/releases/modo-vagabundo.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=2832IzqWSdU",
    notePt: "Colaboração com dois dos maiores nomes da nova geração do funk, MC GP e MC Meno K.",
    noteEn: "Collaboration uniting funk powerhouses MC GP, MC Meno K, MC Dena & DJ Kaio Mix.",
  },
  {
    id: "jeje",
    title: "JEJE",
    artists: "WAYNE FLENORY, Reykon & Kawe (feat. Kish & Duace)",
    rolePt: "Collab Internacional",
    roleEn: "International Crossover",
    year: 2024,
    category: "international",
    cover: "/media/duace/releases/jeje.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=rT566q0czGY",
    notePt: "Ponte internacional conectando Brasil, Colômbia (Reykon) e cena urbana global ao lado de Kawe.",
    noteEn: "International crossover bridging Brazil, Colombia (Reykon) & global urban music with Kawe.",
  },
  {
    id: "all-eyes",
    title: "All Eyes",
    artists: "MC Lan, Duace & Tropa da W&S",
    rolePt: "Artista & Produção",
    roleEn: "Artist & Production",
    year: 2025,
    category: "headliner",
    cover: "/media/duace/releases/all-eyes.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=pHb-ymUIHdQ",
    notePt: "Lançamento oficial ao lado de MC Lan pela Tropa da W&S.",
    noteEn: "Official release alongside MC Lan via Tropa da W&S.",
  },
  {
    id: "botadona",
    title: "Botadona",
    artists: "Duace & Mc India (feat. MC Lan)",
    rolePt: "Artista Principal & Produção",
    roleEn: "Lead Artist & Production",
    year: 2025,
    category: "headliner",
    cover: "/media/duace/releases/botadona.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=FbphVWeVgNo",
    notePt: "Single de pista com MC Lan e Mc India lançado com a Tropa da W&S.",
    noteEn: "Club-ready single featuring MC Lan & Mc India via Tropa da W&S.",
  },
  {
    id: "bunda-balanca",
    title: "Bunda Balança",
    artists: "MC Lan & Oik (Prod. Duace)",
    rolePt: "Produção Musical",
    roleEn: "Music Production",
    year: 2024,
    category: "production",
    cover: "/media/duace/releases/bunda-balanca.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=LDJLvxpqnD8",
    notePt: "Produção assinada por Duace para MC Lan e Oik no canal oficial de MC Lan.",
    noteEn: "Produced by Duace for MC Lan & Oik on MC Lan's official YouTube channel.",
  },
  {
    id: "lance-casual",
    title: "Lance Casual",
    artists: "Duace, Oik & Blue Mary (feat. DJ Cia)",
    rolePt: "Artista & Produção",
    roleEn: "Artist & Production",
    year: 2023,
    category: "headliner",
    cover: "/media/duace/releases/lance-casual.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=NbZtNvDaBbY",
    notePt: "Colaboração direta com DJ Cia, Oik e Blue Mary na fusão rap/urbano.",
    noteEn: "Direct collaboration featuring DJ Cia, Oik & Blue Mary.",
  },
  {
    id: "tropa-da-matilha",
    title: "Tropa da Matilha",
    artists: "A Matilha, Grone, DEGE & MC Lan (feat. Duace & elenco)",
    rolePt: "Produção & Feat",
    roleEn: "Production & Feature",
    year: 2024,
    category: "production",
    cover: "/media/duace/releases/tropa-da-matilha.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=S-8TxvfrZE4",
    notePt: "Posse cut pesado reunindo MC Lan, Gabss, Hashi, TYAGO 021, Malvadin, Grone e Duace.",
    noteEn: "Heavyweight posse cut uniting MC Lan, Gabss, Hashi, TYAGO 021, Malvadin, Grone & Duace.",
  },
  {
    id: "rockstar",
    title: "Rockstar",
    artists: "Zapi & Thiago Ticana (feat. & Prod. Duace)",
    rolePt: "Produção • Destaque ISTOÉ",
    roleEn: "Production • Featured in ISTOÉ",
    year: 2021,
    category: "production",
    cover: "/media/duace/releases/rockstar.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=f5RFmUo3_DM",
    notePt: "Trap rock produzido por Duace & Thiago Ticana com cobertura na revista ISTOÉ.",
    noteEn: "Trap-rock single produced by Duace & Thiago Ticana, covered by ISTOÉ magazine.",
  },
  {
    id: "plug-fake",
    title: "Plug Fake",
    artists: "DUACE X CELO",
    rolePt: "Videoclipe Oficial",
    roleEn: "Official Music Video",
    year: 2022,
    category: "production",
    cover: "/media/duace/releases/plug-fake.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=9qmOsiRKR5Q",
    notePt: "Single e videoclipe oficial dirigido por @Ox4vier no canal oficial DUACE.",
    noteEn: "Official single and music video directed by @Ox4vier on DUACE's YouTube channel.",
  },
  {
    id: "work",
    title: "WORK",
    artists: "Greg Ferreira & Duace",
    rolePt: "Colaboração",
    roleEn: "Collaboration",
    year: 2023,
    category: "production",
    cover: "/media/duace/releases/work.jpg",
    youtubeUrl: "https://www.youtube.com/watch?v=bK63hOUMfI4",
    notePt: "Parceria trap/hip-hop com Greg Ferreira disponível no YouTube e streaming.",
    noteEn: "Trap/hip-hop collaboration with Greg Ferreira on YouTube & streaming.",
  },
];

export const VERIFIED_COLLABORATORS: string[] = [
  "Alok",
  "MC Lan",
  "DJ Cia",
  "Bibi Babydoll",
  "MC GW",
  "MC GP",
  "MC Meno K",
  "Reykon",
  "Kawe",
  "Racionais MC's",
  "Haikaiss",
  "Matuê",
  "Teto",
  "Xamã",
  "Yunk Vino",
  "VINNE",
  "Oik",
  "Neo Beats",
  "Twista",
  "Fatman Scoop",
  "Trina",
  "Sain",
  "Chris",
  "Cleo Pires",
  "Leo Picon",
];

export const MAIN_SHOWS: MainShow[] = [
  { name: "Deixa em Off", crowd: "80k" },
  { name: "REP Festival", year: "2022", crowd: "60k" },
  { name: "CIA das Atléticas", crowd: "60k" },
  { name: "King Size Festival", year: "2022", crowd: "50k" },
  { name: "Bloco do Portuga", crowd: "50k" },
  { name: "Bloco da Favorita", year: "2023", crowd: "20k" },
];

export const VERIFIED_DISCOGRAPHY: DiscographyItem[] = [
  { title: "Movimento (KOC, OIK & Duace)", year: 2026, type: "Single" },
  { title: "Modo Vagabundo (MC GP, MC Meno K & Duace)", year: 2025, type: "Production" },
  { title: "Automotivo do Calor (Duace, Bibi Babydoll & MC Lan)", year: 2025, type: "Single" },
  { title: "Com Quem Será (DJ Kaio Mix, Duace, MC GW & MC Lan)", year: 2025, type: "Single" },
  { title: "Botadona (Duace, Mc India & MC Lan)", year: 2025, type: "Single" },
  { title: "All Eyes (MC Lan, Duace & Tropa da W&S)", year: 2025, type: "Single" },
  { title: "JEJE (WAYNE FLENORY, Reykon, Kawe & Duace)", year: 2024, type: "Production" },
  {
    title: "Novela (Alok, VINNE & MC Lan)",
    year: 2023,
    type: "Production",
    notePt: "Warner Music Brasil • Eletrônica / Funk / Phonk",
    noteEn: "Warner Music Brazil • Electronic / Funk / Phonk",
  },
  { title: "Lance Casual (Duace, Oik, Blue Mary & DJ Cia)", year: 2023, type: "Single" },
  { title: "Plug Fake", year: 2022, type: "Single" },
  { title: "Brisa", year: 2022, type: "Single" },
  { title: "Cobain", year: 2022, type: "Single" },
  { title: "Garota da Laje", year: 2022, type: "Single" },
  { title: "Sigo Empilhando Notas", year: 2022, type: "Single" },
  { title: "Desde Pequeno", year: 2022, type: "Single" },
  {
    title: "Break",
    year: 2021,
    type: "EP / Album",
    notePt: "Destaque no Canal RAP RJ",
    noteEn: "Featured on Canal RAP RJ",
  },
  { title: "Joga a Bunda", year: 2021, type: "Single" },
  { title: "Gang Nego", year: 2021, type: "Single" },
  { title: "Devolvendo (Remix)", year: 2021, type: "Single" },
  { title: "Nada a Perder", year: 2021, type: "Single" },
  { title: "Melhor Ainda", year: 2021, type: "Single" },
  { title: "Relax", year: 2020, type: "Single" },
  { title: "Função", year: 2020, type: "Single" },
  { title: "Raka", year: 2019, type: "Single" },
];

export const VERIFIED_PRESS: PressHighlight[] = [
  {
    outlet: "G1",
    headline: "Vencedor do Festival de Cinema de Gramado, Noites Alienígenas tem pré-estreia em Rio Branco",
    category: "Cinema",
  },
  {
    outlet: "ISTOÉ",
    headline: "Zapi canta sobre autoconhecimento no Trap Rock 'Rockstar' (prod. Duace & Thiago Ticana)",
    category: "Música",
  },
  {
    outlet: "Papelpop / Jornal do Rap / Terra / iG",
    headline: "Alok, VINNE e MC Lan lançam 'Novela' pela Warner Music Brasil com produção de Duace",
    category: "Lançamento",
  },
  {
    outlet: "Canal RAP RJ",
    headline: "Duace lança seu novo EP 'Break'",
    category: "Lançamento",
  },
  {
    outlet: "Cinebuzz",
    headline: "'Noites Alienígenas' chega ao catálogo da Netflix",
    category: "Streaming",
  },
];

// Configurable license tier blueprint (values editable by admin in Phase 4/6)
export const LICENSE_TIERS_PROTOTYPE: LicensePreview[] = [
  {
    code: "BASIC",
    namePt: "Basic Lease",
    nameEn: "Basic Lease",
    priceBrl: 149,
    priceUsd: 35,
    formats: ["MP3 320kbps", "PDF License"],
    streamsPt: "Até 50.000 streams",
    streamsEn: "Up to 50,000 streams",
  },
  {
    code: "PREMIUM",
    namePt: "Premium Lease",
    nameEn: "Premium Lease",
    priceBrl: 299,
    priceUsd: 69,
    formats: ["WAV 24-bit", "MP3 320kbps", "PDF License"],
    streamsPt: "Até 500.000 streams",
    streamsEn: "Up to 500,000 streams",
    highlight: true,
  },
  {
    code: "UNLIMITED",
    namePt: "Unlimited Lease",
    nameEn: "Unlimited Lease",
    priceBrl: 599,
    priceUsd: 139,
    formats: ["WAV 24-bit", "Trackout Stems", "MP3", "PDF License"],
    streamsPt: "Streams ilimitados",
    streamsEn: "Unlimited streams",
  },
  {
    code: "EXCLUSIVE",
    namePt: "Exclusive Rights",
    nameEn: "Exclusive Rights",
    priceBrl: 2490,
    priceUsd: 590,
    formats: ["Master WAV", "Full Stems", "Contrato Exclusivo PDF"],
    streamsPt: "Direitos exclusivos • Retirado da loja",
    streamsEn: "Exclusive rights • Removed from store",
  },
];

export const CURATED_PHOTOS = {
  heroLedMono: "/media/duace/photos/hero-led-monochrome.jpg",
  stageLedSteel: "/media/duace/photos/stage-led-steel.jpg",
  stageLedPortrait: "/media/duace/photos/stage-led-portrait.jpg",
  editorialStairs: "/media/duace/photos/editorial-tuxedo-stairs.jpg",
  editorialRail: "/media/duace/photos/editorial-tuxedo-rail.jpg",
  festivalCrowd: "/media/duace/photos/festival-stage-crowd.jpg",
  boothCyan: "/media/duace/photos/booth-cyan-closeup.jpg",
  stageMcLan: "/media/duace/photos/stage-mclan-collab.jpg",
  clubPioneer: "/media/duace/photos/club-pioneer-gold.jpg",
  pressChromatic: "/media/duace/photos/press-chromatic-portrait.jpg",
  paris: "/media/duace/photos/international-paris.jpg",
} as const;

export const CURATED_LOGOS = {
  wordmarkLight: "/media/duace/logos/wordmark-2026-light.png",
  wordmarkDark: "/media/duace/logos/wordmark-2026-dark.png",
  emblemLight: "/media/duace/logos/emblem-2025-light.png",
  emblemDark: "/media/duace/logos/emblem-2025-dark.png",
  emblemBg: "/media/duace/logos/emblem-2025-bg.png",
} as const;

export interface PressPhotoAsset {
  id: string;
  src: string;
  downloadName: string;
  titlePt: string;
  titleEn: string;
  orientation: "Vertical 2:3" | "Horizontal 16:9";
  resolution: string;
  category: "editorial" | "stage" | "studio";
}

export const PRESS_PHOTOS_ARCHIVE: PressPhotoAsset[] = [
  {
    id: "editorial-stairs",
    src: CURATED_PHOTOS.editorialStairs,
    downloadName: "DUACE-Official-Editorial-01.jpg",
    titlePt: "Retrato Editorial — Escadaria de Mármore",
    titleEn: "Editorial Portrait — Marble Staircase",
    orientation: "Vertical 2:3",
    resolution: "1280 × 1920",
    category: "editorial",
  },
  {
    id: "editorial-rail",
    src: CURATED_PHOTOS.editorialRail,
    downloadName: "DUACE-Official-Editorial-02.jpg",
    titlePt: "Retrato Editorial — Vitrais & Smoking",
    titleEn: "Editorial Portrait — Stained Glass",
    orientation: "Vertical 2:3",
    resolution: "1280 × 1920",
    category: "editorial",
  },
  {
    id: "hero-led-mono",
    src: CURATED_PHOTOS.heroLedMono,
    downloadName: "DUACE-Stage-LED-Monochrome.jpg",
    titlePt: "Silhueta em Painel de LED (Monocromático)",
    titleEn: "LED Wall Silhouette (Monochrome)",
    orientation: "Horizontal 16:9",
    resolution: "1280 × 720",
    category: "stage",
  },
  {
    id: "stage-mclan",
    src: CURATED_PHOTOS.stageMcLan,
    downloadName: "DUACE-MC-Lan-Live-Festival.jpg",
    titlePt: "DUACE × MC Lan — Palco Principal",
    titleEn: "DUACE × MC Lan — Main Festival Stage",
    orientation: "Horizontal 16:9",
    resolution: "1920 × 1080",
    category: "stage",
  },
  {
    id: "festival-crowd",
    src: CURATED_PHOTOS.festivalCrowd,
    downloadName: "DUACE-Festival-Stage-Crowd.jpg",
    titlePt: "Visão do Deck — Grande Festival",
    titleEn: "Booth Perspective — Major Festival",
    orientation: "Horizontal 16:9",
    resolution: "1920 × 1080",
    category: "stage",
  },
  {
    id: "booth-cyan",
    src: CURATED_PHOTOS.boothCyan,
    downloadName: "DUACE-DJ-Booth-Close.jpg",
    titlePt: "Foco na Controladora — Luz Ciano",
    titleEn: "Controller Focus — Cyan Booth",
    orientation: "Vertical 2:3",
    resolution: "1080 × 1920",
    category: "studio",
  },
  {
    id: "club-pioneer",
    src: CURATED_PHOTOS.clubPioneer,
    downloadName: "DUACE-Club-Pioneer-Gold.jpg",
    titlePt: "Performance Club — Deck Pioneer",
    titleEn: "Club Performance — Pioneer Deck",
    orientation: "Horizontal 16:9",
    resolution: "1920 × 1080",
    category: "stage",
  },
  {
    id: "stage-led-steel",
    src: CURATED_PHOTOS.stageLedSteel,
    downloadName: "DUACE-Stage-LED-Steel.jpg",
    titlePt: "Palco LED — Azul Aço",
    titleEn: "LED Stage — Steel Blue",
    orientation: "Horizontal 16:9",
    resolution: "1920 × 1080",
    category: "stage",
  },
  {
    id: "press-chromatic",
    src: CURATED_PHOTOS.pressChromatic,
    downloadName: "DUACE-Backstage-Chromatic.jpg",
    titlePt: "Backstage — Retrato Cromático",
    titleEn: "Backstage — Chromatic Portrait",
    orientation: "Vertical 2:3",
    resolution: "1540 × 1920",
    category: "editorial",
  },
  {
    id: "paris",
    src: CURATED_PHOTOS.paris,
    downloadName: "DUACE-Paris-International.jpg",
    titlePt: "Presença Internacional — Paris",
    titleEn: "International Presence — Paris",
    orientation: "Vertical 2:3",
    resolution: "1440 × 1920",
    category: "editorial",
  },
];

export const PRESS_LOGOS_ARCHIVE = [
  {
    id: "wm-light",
    titlePt: "Wordmark Principal 2026 (Fundo Escuro)",
    titleEn: "Primary Wordmark 2026 (Dark Bg)",
    src: CURATED_LOGOS.wordmarkLight,
    downloadName: "DUACE-Wordmark-2026-Light.png",
    darkBg: true,
  },
  {
    id: "wm-dark",
    titlePt: "Wordmark Principal 2026 (Fundo Claro)",
    titleEn: "Primary Wordmark 2026 (Light Bg)",
    src: CURATED_LOGOS.wordmarkDark,
    downloadName: "DUACE-Wordmark-2026-Dark.png",
    darkBg: false,
  },
  {
    id: "emb-light",
    titlePt: "Emblema 2025 + Laranja Sinal (Fundo Escuro)",
    titleEn: "2025 Emblem + Signal Orange (Dark Bg)",
    src: CURATED_LOGOS.emblemLight,
    downloadName: "DUACE-Emblem-2025-Light.png",
    darkBg: true,
  },
  {
    id: "emb-dark",
    titlePt: "Emblema 2025 + Laranja Sinal (Fundo Claro)",
    titleEn: "2025 Emblem + Signal Orange (Light Bg)",
    src: CURATED_LOGOS.emblemDark,
    downloadName: "DUACE-Emblem-2025-Dark.png",
    darkBg: false,
  },
];

export const CAREER_MILESTONES = [
  {
    period: "2019 — 2021",
    titlePt: "Consolidação na Cena Urbana & EP 'Break'",
    titleEn: "Urban Scene Breakthrough & 'Break' EP",
    descPt:
      "Início da discografia oficial (Raka, Função, Relax, Melhor Ainda, Nada a Perder) culminando no EP 'Break' (destaque no Canal RAP RJ) e na produção de 'Rockstar' (Zapi & Thiago Ticana, destaque na ISTOÉ).",
    descEn:
      "Official catalog launch (Raka, Função, Relax, Melhor Ainda, Nada a Perder) culminating in the 'Break' EP (featured on Canal RAP RJ) and producing 'Rockstar' (Zapi & Thiago Ticana, covered by ISTOÉ).",
  },
  {
    period: "2022",
    titlePt: "Grandes Festivais & Cinema Premiado em Gramado",
    titleEn: "Major Festivals & Gramado-Winning Cinema",
    descPt:
      "Presença marcante no REP Festival (60k) e King Size Festival (50k), além da participação no longa 'Noites Alienígenas', vencedor de Melhor Filme no Festival de Cinema de Gramado e disponível na Netflix.",
    descEn:
      "Commanding appearances at REP Festival (60k) and King Size Festival (50k), plus featuring in 'Noites Alienígenas' (Alien Nights), Best Film winner at the Gramado Film Festival and streaming on Netflix.",
  },
  {
    period: "2023",
    titlePt: "DJ Cia, Warner Music Brasil & 'Novela' com Alok, VINNE e MC Lan",
    titleEn: "DJ Cia, Warner Music Brazil & 'Novela' with Alok, VINNE & MC Lan",
    descPt:
      "Lançamento de 'Lance Casual' (com DJ Cia, Oik e Blue Mary), Bloco da Favorita (20k) e a megaprodução 'Novela' ao lado de Alok, VINNE e MC Lan pela Warner Music Brasil.",
    descEn:
      "Release of 'Lance Casual' (with DJ Cia, Oik & Blue Mary), Bloco da Favorita (20k), and co-producing 'Novela' alongside Alok, VINNE & MC Lan on Warner Music Brazil.",
  },
  {
    period: "2024 — 2026",
    titlePt: "Expansão Internacional & Lançamentos de Peso",
    titleEn: "International Expansion & Heavyweight Releases",
    descPt:
      "Crossover internacional 'JEJE' (Reykon, Kawe, Wayne Flenory), produções e feats com Bibi Babydoll, MC Lan, MC GW, MC GP, MC Meno K, DJ Kaio Mix e Oik — e criação da plataforma proprietária DUACE.",
    descEn:
      "International crossover 'JEJE' (Reykon, Kawe, Wayne Flenory), major collaborations with Bibi Babydoll, MC Lan, MC GW, MC GP, MC Meno K, DJ Kaio Mix & Oik — alongside the proprietary DUACE platform.",
  },
];
