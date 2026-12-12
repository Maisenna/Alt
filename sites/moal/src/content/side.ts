// All tekst på siden. Egen tekst i samme tone som referansen (se docs/kartlegging-launch-joinautopilot.md).
// Alle tall, navn og personer er PLASSHOLDER til de er bekreftet. Personene på bildene er fiktive.

export const header = {
  meny: "Menu",
  lukk: "Close",
  info: "Visuals are illustrative only",
  cta: "Launch a Fund",
  hopp: "Skip to main content",
  lenker: [
    { tekst: "How it works", href: "#steg" },
    { tekst: "Guide Stories", href: "#historier" },
    { tekst: "Hall of Fame", href: "#legender" },
    { tekst: "FAQ", href: "#faq" },
  ],
  menyNote: "moal is a demo. Every figure and person on this page is a placeholder.",
};

export const laster = {
  linje1: "Every market,",
  linje2: "one tap away.",
};

export const hero = {
  pillene: ["TECH", "ENERGY", "HEALTH", "BANKS", "CHIPS", "RETAIL", "AUTOS"],
  tittel: "Every market, one tap away.",
  tekst: "Become a Guide and launch your first fund in minutes.",
  info: "Visuals are illustrative only",
  ordmerke: "moal",
  knapp: "Launch",
};

// avstand = andel av rullelengden, som hos referansen (1, 3.5, 12)
export const steg = [
  {
    tittel: "Build your portfolio.",
    tekst: "Your strategy is your pitch. Win followers with skill or with a story.",
    avstand: 1,
    video: "steg-1",
  },
  {
    tittel: "Followers invest.",
    tekst: "People find you in the moal app, link their broker and copy your trades automatically.",
    avstand: 3.5,
    video: "steg-2",
  },
  {
    tittel: "Earn from your edge.",
    tekst: "Followers pay a monthly fee to copy your next trades.",
    avstand: 12,
    video: "steg-3",
  },
];

export const inntekt = {
  forTekst: "You could earn",
  perAr: "/yr",
  med: "With",
  folgere: "followers",
  folgereFra: 800,
  folgereTil: 50000,
  // PLASSHOLDER: månedspris per følger i dollar, brukt bare til illustrasjonen.
  manedspris: 10,
  utrop: "This is where it gets good.",
  note: "Illustrative only",
};

export const sporsmal = {
  tittel: "Your turn to lead.",
  knapp: "Become a Guide today",
};

export const kapital = {
  tittel1: "Great funds used to take a decade to raise.",
  tittel2: "Our Guides could raise theirs in a year.",
  fotnote: "*PLASSHOLDER. Every figure on this page will be confirmed and sourced before launch.",
  info: "Visuals are illustrative only",
  telefon: {
    navn: "Northline Growth",
    endring: "+48.2%",
    periode: "year to date",
    verdi: "$100M",
    rader: [
      { etikett: "Followed", verdi: "$12.4M" },
      { etikett: "Risk level", verdi: "Medium" },
    ],
    oppdateringer: "Trade updates",
    handler: ["Added to a chip maker", "Trimmed an energy position", "Opened a new health position"],
  },
};

export const historier = {
  oyenbryn: "Guide Stories",
  tittel: "The next great investor could be on moal.",
  merke: "Fictional · PLASSHOLDER",
  inspirert: "Inspired by this story?",
  knapp: "Become a Guide",
  etiketter: { aum: "Assets following", folgere: "Followers on moal", siden: "Guiding since" },
  personer: [
    { navn: "Daniel Hart", bio: "Former fund analyst, now independent", aum: "$4.2M", folgere: "1,140", siden: "Mar 2026", bilde: "pilot-a" },
    { navn: "Mira Solberg", bio: "Long-term value investor", aum: "$2.8M", folgere: "860", siden: "Jan 2026", bilde: "pilot-b" },
    { navn: "Theo Lund", bio: "Writes a weekly markets letter", aum: "$6.1M", folgere: "2,300", siden: "Aug 2025", bilde: "pilot-c" },
    { navn: "Paul Reinholt", bio: "Thirty years in fixed income", aum: "$9.7M", folgere: "3,050", siden: "May 2025", bilde: "pilot-d" },
    { navn: "Clara Wynn", bio: "Runs a dividend portfolio in public", aum: "$3.3M", folgere: "990", siden: "Oct 2025", bilde: "pilot-e" },
  ],
  forrige: "Previous story",
  neste: "Next story",
};

export const tall = {
  dato: "as of [date] · PLASSHOLDER",
  rader: [
    { etikett: "Total assets connected to moal", fra: 10, til: 12, prefiks: "$", suffiks: "B", desimaler: 0 },
    { etikett: "Total paid out to Guides (so far)", fra: 8.8, til: 10.7, prefiks: "$", suffiks: "M", desimaler: 1 },
    { etikett: "Amount invested on moal", fra: 1.4, til: 1.7, prefiks: "$", suffiks: "B", desimaler: 1 },
  ],
};

export const legender = {
  oyenbryn: "Investing Legends",
  navn: [
    { navn: "Ada Whitcombe", bilde: "legende-a" },
    { navn: "Henry Lisle", bilde: "legende-b" },
    { navn: "Margit Dahl", bilde: "legende-c" },
    { navn: "Arthur Penrose", bilde: "legende-d" },
    { navn: "Jonas Brink", bilde: "legende-e" },
    { navn: "Elena Varga", bilde: "legende-f" },
  ],
  merke: "Fictional portraits · PLASSHOLDER",
  tekst: "We celebrate the investors who shaped the craft, and the ones who will take it further.",
  knapp: "Explore the Hall of Fame",
};

export const faq = {
  tittel: "Most Asked Questions.",
  visning: (vist: number, totalt: number) => `Showing ${vist} out of ${totalt} items`,
  alle: "View all",
  sporsmal: [
    {
      s: "Which brokers does moal work with?",
      sv: "PLASSHOLDER. The list of supported brokers will be published here before launch.",
    },
    {
      s: "What is a Guide?",
      sv: "A Guide is an investor who shares a portfolio on moal. Followers can choose to copy the Guide's trades in their own brokerage account.",
    },
    {
      s: "Why doesn't my moal value match my broker balance?",
      sv: "PLASSHOLDER. We will explain timing and pricing differences here before launch.",
    },
    {
      s: "Where does my money go when I add it to moal?",
      sv: "PLASSHOLDER. How money is held and by whom will be described here, with the legal entity, before launch.",
    },
    {
      s: "When will moal start making trades?",
      sv: "PLASSHOLDER. Trade timing will be described here before launch.",
    },
  ],
  totalt: 20,
};

export const bunn = {
  tittel: "The world's markets, one tap away.",
  knapp: "Launch your fund",
  kolonner: [
    { tittel: "Company", lenker: ["FAQ", "Earnings", "Hall of Fame", "News"] },
    { tittel: "Get in touch", lenker: ["X / Twitter", "Contact", "Careers", "Become a Guide"] },
    { tittel: "Legal", lenker: ["Privacy", "Terms", "Disclaimer"] },
  ],
  ansvar:
    "PLASSHOLDER. moal is a design demo and not a real investment service. Nothing on this page is investment advice or an offer to buy or sell securities. All names, people, portraits, figures and app screens are fictional and for illustration only. A real service would publish its legal entity, licences, risks, fees and conflicts of interest here before launch. Investing involves risk, including the possible loss of the money you invest.",
  merke: "Demo",
  info: "Visuals are illustrative only",
};

export const venteliste = {
  tittel: "Join the moal waitlist",
  tekst: "moal is not live yet. Leave your email and we will tell you when it opens.",
  epost: "Email",
  rolle: "I want to",
  roller: [
    { verdi: "guide", tekst: "Launch a fund as a Guide" },
    { verdi: "investor", tekst: "Follow a Guide as an investor" },
  ],
  samtykke: "You may email me about moal. I can unsubscribe at any time.",
  send: "Join the waitlist",
  sender: "Sending…",
  takk: "Thanks. You are on the list.",
  demo: "Demo mode: saved in this browser only.",
  lukk: "Close",
};
