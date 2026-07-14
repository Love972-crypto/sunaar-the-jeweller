import type {
  CatalogData,
  Collection,
  PriceBreakdown,
  Product,
  StockStatus,
  StoreStock,
} from "./types";

function image(id: string): string {
  const originals: Record<string, string> = {
    "photo-1599643478518-a784e5dc4c8f": "/sunaar-hero.webp",
    "photo-1627293509201-cd0c780043e6": "/sunaar-hero.webp",
    "photo-1535632066927-ab7c9ab60908": "/sunaar-diamond-earrings.webp",
    "photo-1630019852942-f89202989a59": "/sunaar-diamond-earrings.webp",
    "photo-1605100804763-247f67b3557e": "/sunaar-ring.webp",
    "photo-1603561596112-db1d3d140b8c": "/sunaar-ring.webp",
    "photo-1611652022419-a9419f74343d": "/sunaar-bangles.webp",
    "photo-1573408301185-9146fe634ad0": "/sunaar-bangles.webp",
    "photo-1515562141207-7a88fb7ce338": "/sunaar-pendant.webp",
    "photo-1599459183200-59c7687a0275": "/sunaar-pendant.webp",
    "photo-1619119069152-a2b331eb392a": "/sunaar-hero.webp",
    "photo-1617038220319-276d3cfab638": "/sunaar-bangles.webp",
  };

  return originals[id] ?? "/sunaar-ring.webp";
}

function price(
  metal: number,
  making: number,
  stones: number,
  certification: number,
  discount: number,
  calculatedAt: string,
): PriceBreakdown {
  const subtotal = metal + making + stones + certification - discount;
  const taxRate = 0.03;
  const tax = Math.round(subtotal * taxRate);

  return {
    currency: "INR",
    metal,
    making,
    stones,
    certification,
    discount,
    subtotal,
    tax,
    taxRate,
    total: subtotal + tax,
    calculatedAt,
    rateLockMinutes: 15,
  };
}

function store(
  storeId: string,
  storeName: string,
  city: string,
  quantity: number,
  status: StockStatus,
  updatedAt: string,
): StoreStock {
  return { storeId, storeName, city, quantity, status, updatedAt };
}

const COLLECTIONS: Collection[] = [
  {
    id: "col-wedding-edit",
    slug: "the-wedding-edit",
    name: "The Wedding Edit",
    eyebrow: "For the vows",
    description:
      "Ceremonial silhouettes, heirloom craft and bridal pieces designed to hold a lifetime of stories.",
    heroImage: image("photo-1599643478518-a784e5dc4c8f"),
    heroImageAlt: "Intricate gold bridal necklace on warm silk",
    productSlugs: [
      "maharani-polki-necklace",
      "aarohi-emerald-cocktail-ring",
      "padma-temple-bridal-set",
    ],
  },
  {
    id: "col-everyday-icons",
    slug: "everyday-icons",
    name: "Everyday Icons",
    eyebrow: "Quiet brilliance",
    description:
      "Light-filled diamonds and refined proportions, made to move effortlessly from morning to evening.",
    heroImage: image("photo-1515562141207-7a88fb7ce338"),
    heroImageAlt: "Minimal fine jewellery arranged on a pale stone surface",
    productSlugs: [
      "noor-diamond-drop-earrings",
      "aarohi-emerald-cocktail-ring",
      "meher-solitaire-pendant",
    ],
  },
  {
    id: "col-sculpted-gold",
    slug: "sculpted-gold",
    name: "Sculpted Gold",
    eyebrow: "Gold, in motion",
    description:
      "Fluid 22-karat forms shaped by hand, balancing substantial gold with an unexpectedly light feel.",
    heroImage: image("photo-1611652022419-a9419f74343d"),
    heroImageAlt: "Polished gold jewellery with sculptural curves",
    productSlugs: ["eterna-sculpted-gold-bangle", "maharani-polki-necklace"],
  },
];

function buildProducts(timestamp: string): Product[] {
  return [
    {
      id: "prd-maharani-001",
      sku: "SUN-NK-22Y-001",
      slug: "maharani-polki-necklace",
      name: "Maharani Polki Necklace",
      tagline: "An heirloom written in light",
      description:
        "A statement necklace composed in hand-cut polki, fine kundan edges and a supple 22K gold framework. Each articulated panel is finished by hand so it sits close and moves naturally.",
      category: "Necklaces",
      collection: { slug: "the-wedding-edit", name: "The Wedding Edit" },
      price: price(565800, 124480, 187000, 2500, 18000, timestamp),
      images: [
        {
          src: image("photo-1599643478518-a784e5dc4c8f"),
          alt: "Maharani polki necklace in 22K yellow gold",
        },
      ],
      metal: "Gold",
      purity: "22K",
      metalColour: "Yellow Gold",
      grossWeight: 79.4,
      netMetalWeight: 71.4,
      gemstones: [
        { name: "Polki diamond", type: "polki", count: 57, carat: 12.8, shape: "Uncut" },
        { name: "Seed pearl", type: "natural", count: 42, carat: 4.1, colour: "Ivory" },
      ],
      stock: {
        status: "low_stock",
        totalQuantity: 1,
        madeToOrder: true,
        dispatchDays: 3,
        stores: [
          store("DEL-DEF", "Defence Colony Atelier", "New Delhi", 1, "low_stock", timestamp),
          store("JAI-CS", "C-Scheme Salon", "Jaipur", 0, "made_to_order", timestamp),
        ],
      },
      certifications: [
        { type: "BIS_HUID", number: "6KJ8P2", issuer: "Bureau of Indian Standards", label: "BIS 22K / 916 HUID" },
        { type: "SGL", number: "SGL-PK-2401847", issuer: "Solitaire Gemological Laboratories", label: "Polki jewellery report" },
      ],
      featured: true,
      customizable: true,
      tags: ["bridal", "polki", "kundan", "heirloom"],
      craftsmanship: ["Hand-cut polki", "Fine kundan setting", "Articulated gold links"],
      care: "Keep dry, store flat in its soft pouch, and request a professional inspection every twelve months.",
    },
    {
      id: "prd-noor-002",
      sku: "SUN-ER-18R-014",
      slug: "noor-diamond-drop-earrings",
      name: "Noor Diamond Drop Earrings",
      tagline: "A soft constellation at the ear",
      description:
        "Graduated natural diamonds trace a delicate drop in 18K rose gold. The flexible setting catches light with every turn while keeping the profile refined and comfortable.",
      category: "Earrings",
      collection: { slug: "everyday-icons", name: "Everyday Icons" },
      price: price(115900, 31300, 145000, 2500, 9000, timestamp),
      images: [
        {
          src: image("photo-1535632066927-ab7c9ab60908"),
          alt: "Noor natural diamond drop earrings in rose gold",
        },
      ],
      metal: "Gold",
      purity: "18K",
      metalColour: "Rose Gold",
      grossWeight: 9.8,
      netMetalWeight: 8.1,
      gemstones: [
        { name: "Diamond", type: "natural", count: 38, carat: 1.62, shape: "Round", colour: "FG", clarity: "VS-SI" },
      ],
      stock: {
        status: "in_stock",
        totalQuantity: 3,
        madeToOrder: false,
        dispatchDays: 2,
        stores: [
          store("DEL-DEF", "Defence Colony Atelier", "New Delhi", 2, "in_stock", timestamp),
          store("JAI-CS", "C-Scheme Salon", "Jaipur", 1, "low_stock", timestamp),
        ],
      },
      certifications: [
        { type: "BIS_HUID", number: "4DF7Z9", issuer: "Bureau of Indian Standards", label: "BIS 18K / 750 HUID" },
        { type: "IGI", number: "IGI-JW-642918", issuer: "International Gemological Institute", label: "Natural diamond jewellery report", verificationUrl: "https://www.igi.org/verify-your-report/" },
      ],
      featured: true,
      customizable: false,
      tags: ["diamond", "evening", "rose-gold", "gift"],
      craftsmanship: ["Graduated diamond setting", "Flexible drop links", "Hand-polished gallery"],
      care: "Wipe with a soft lint-free cloth after wear and keep each earring in a separate pouch.",
    },
    {
      id: "prd-aarohi-003",
      sku: "SUN-RG-18Y-031",
      slug: "aarohi-emerald-cocktail-ring",
      name: "Aarohi Emerald Cocktail Ring",
      tagline: "A vivid centre, framed in fire",
      description:
        "An oval Zambian emerald rises above a scalloped diamond halo. A fine 18K yellow-gold band keeps the silhouette contemporary while preserving its old-world drama.",
      category: "Rings",
      collection: { slug: "everyday-icons", name: "Everyday Icons" },
      price: price(47850, 18600, 218000, 2500, 5000, timestamp),
      images: [
        {
          src: image("photo-1605100804763-247f67b3557e"),
          alt: "Aarohi emerald and diamond cocktail ring",
        },
      ],
      metal: "Gold",
      purity: "18K",
      metalColour: "Yellow Gold",
      grossWeight: 6.9,
      netMetalWeight: 5.4,
      gemstones: [
        { name: "Emerald", type: "natural", count: 1, carat: 2.14, shape: "Oval", colour: "Vivid green" },
        { name: "Diamond", type: "natural", count: 22, carat: 0.48, shape: "Round", colour: "FG", clarity: "VS" },
      ],
      stock: {
        status: "in_stock",
        totalQuantity: 2,
        madeToOrder: true,
        dispatchDays: 4,
        stores: [
          store("DEL-DEF", "Defence Colony Atelier", "New Delhi", 1, "low_stock", timestamp),
          store("JAI-CS", "C-Scheme Salon", "Jaipur", 1, "low_stock", timestamp),
        ],
      },
      certifications: [
        { type: "BIS_HUID", number: "8RM3Q6", issuer: "Bureau of Indian Standards", label: "BIS 18K / 750 HUID" },
        { type: "GIA", number: "GIA-EM-748201", issuer: "Gemological Institute of America", label: "Emerald identification report", verificationUrl: "https://www.gia.edu/report-check-landing" },
      ],
      featured: true,
      customizable: true,
      tags: ["emerald", "diamond", "cocktail", "statement"],
      craftsmanship: ["Open-backed emerald setting", "Scalloped diamond halo", "Hand-finished shank"],
      care: "Avoid ultrasonic cleaning and sudden temperature changes; use only a soft damp cloth.",
    },
    {
      id: "prd-eterna-004",
      sku: "SUN-BG-22Y-008",
      slug: "eterna-sculpted-gold-bangle",
      name: "Eterna Sculpted Gold Bangle",
      tagline: "Pure form, beautifully weighted",
      description:
        "A seamless 22K gold bangle shaped into a gentle asymmetric curve. Satin and mirror-polished surfaces meet along a hand-cut line that changes character in the light.",
      category: "Bangles",
      collection: { slug: "sculpted-gold", name: "Sculpted Gold" },
      price: price(367480, 66150, 0, 1000, 12000, timestamp),
      images: [
        {
          src: image("photo-1611652022419-a9419f74343d"),
          alt: "Eterna sculpted bangle in 22K yellow gold",
        },
      ],
      metal: "Gold",
      purity: "22K",
      metalColour: "Yellow Gold",
      grossWeight: 46.8,
      netMetalWeight: 46.4,
      gemstones: [],
      stock: {
        status: "in_stock",
        totalQuantity: 4,
        madeToOrder: true,
        dispatchDays: 2,
        stores: [
          store("DEL-DEF", "Defence Colony Atelier", "New Delhi", 2, "in_stock", timestamp),
          store("JAI-CS", "C-Scheme Salon", "Jaipur", 2, "in_stock", timestamp),
        ],
      },
      certifications: [
        { type: "BIS_HUID", number: "2VB5L7", issuer: "Bureau of Indian Standards", label: "BIS 22K / 916 HUID" },
      ],
      featured: true,
      customizable: true,
      tags: ["gold", "bangle", "minimal", "everyday"],
      craftsmanship: ["Hand-forged profile", "Dual surface finish", "Invisible box clasp"],
      care: "Store separately to preserve the satin finish and avoid contact with perfume or chlorine.",
    },
    {
      id: "prd-meher-005",
      sku: "SUN-PD-18W-022",
      slug: "meher-solitaire-pendant",
      name: "Meher Solitaire Pendant",
      tagline: "One diamond, held almost weightlessly",
      description:
        "A natural round brilliant diamond in a minimal four-prong 18K white-gold setting. The fine adjustable chain lets the stone sit at three different lengths.",
      category: "Pendants",
      collection: { slug: "everyday-icons", name: "Everyday Icons" },
      price: price(48720, 14900, 188000, 2500, 7000, timestamp),
      images: [
        {
          src: image("photo-1515562141207-7a88fb7ce338"),
          alt: "Meher solitaire diamond pendant in white gold",
        },
      ],
      metal: "Gold",
      purity: "18K",
      metalColour: "White Gold",
      grossWeight: 5.2,
      netMetalWeight: 4.2,
      gemstones: [
        { name: "Diamond", type: "natural", count: 1, carat: 0.7, shape: "Round brilliant", colour: "F", clarity: "VS1" },
      ],
      stock: {
        status: "in_stock",
        totalQuantity: 5,
        madeToOrder: false,
        dispatchDays: 1,
        stores: [
          store("DEL-DEF", "Defence Colony Atelier", "New Delhi", 3, "in_stock", timestamp),
          store("JAI-CS", "C-Scheme Salon", "Jaipur", 2, "in_stock", timestamp),
        ],
      },
      certifications: [
        { type: "BIS_HUID", number: "7HC4N1", issuer: "Bureau of Indian Standards", label: "BIS 18K / 750 HUID" },
        { type: "IGI", number: "IGI-LG-718463", issuer: "International Gemological Institute", label: "Natural diamond grading report", verificationUrl: "https://www.igi.org/verify-your-report/" },
      ],
      featured: true,
      customizable: false,
      tags: ["solitaire", "diamond", "pendant", "gift"],
      craftsmanship: ["Minimal four-prong setting", "Adjustable chain", "Hand-polished basket"],
      care: "Clean gently with mild soap and a soft brush, then rinse and dry thoroughly.",
    },
    {
      id: "prd-padma-006",
      sku: "SUN-BS-22Y-003",
      slug: "padma-temple-bridal-set",
      name: "Padma Temple Bridal Set",
      tagline: "Sacred motifs, made for celebration",
      description:
        "A grand 22K temple-jewellery set with a long haram, choker and matching jhumkas. Hand-carved Lakshmi and lotus motifs are detailed with rubies, emeralds and pearl fringes.",
      category: "Bridal Sets",
      collection: { slug: "the-wedding-edit", name: "The Wedding Edit" },
      price: price(947000, 265000, 325000, 4500, 40000, timestamp),
      images: [
        {
          src: image("photo-1619119069152-a2b331eb392a"),
          alt: "Padma 22K temple bridal jewellery set",
        },
      ],
      metal: "Gold",
      purity: "22K",
      metalColour: "Yellow Gold",
      grossWeight: 146.7,
      netMetalWeight: 119.5,
      gemstones: [
        { name: "Ruby", type: "natural", count: 43, carat: 18.2, shape: "Cabochon", colour: "Red" },
        { name: "Emerald", type: "natural", count: 29, carat: 12.6, shape: "Cabochon", colour: "Green" },
        { name: "Freshwater pearl", type: "natural", count: 84, carat: 21.4, colour: "Cream" },
      ],
      stock: {
        status: "made_to_order",
        totalQuantity: 0,
        madeToOrder: true,
        dispatchDays: 28,
        stores: [
          store("DEL-DEF", "Defence Colony Atelier", "New Delhi", 0, "made_to_order", timestamp),
          store("JAI-CS", "C-Scheme Salon", "Jaipur", 0, "made_to_order", timestamp),
        ],
      },
      certifications: [
        { type: "BIS_HUID", number: "9PT2M5", issuer: "Bureau of Indian Standards", label: "BIS 22K / 916 HUID" },
        { type: "SGL", number: "SGL-CS-2409121", issuer: "Solitaire Gemological Laboratories", label: "Coloured stone jewellery report" },
      ],
      featured: false,
      customizable: true,
      tags: ["bridal", "temple", "ruby", "emerald", "heritage"],
      craftsmanship: ["Hand-carved temple motifs", "Cabochon gemstone setting", "Pearl-string finishing"],
      care: "Store flat in the supplied case and arrange professional cleaning after each wedding season.",
    },
  ];
}

export function createMockCatalog(): CatalogData {
  const timestamp = new Date().toISOString();

  return {
    version: "mock-2026.07",
    generatedAt: timestamp,
    metalRates: [
      {
        metal: "Gold",
        purity: "24K",
        pricePerGram: 8650,
        currency: "INR",
        asOf: timestamp,
        source: "Arihant sandbox fixture",
        indicative: true,
      },
      {
        metal: "Gold",
        purity: "22K",
        pricePerGram: 7925,
        currency: "INR",
        asOf: timestamp,
        source: "Arihant sandbox fixture",
        indicative: true,
      },
      {
        metal: "Gold",
        purity: "18K",
        pricePerGram: 6488,
        currency: "INR",
        asOf: timestamp,
        source: "Arihant sandbox fixture",
        indicative: true,
      },
      {
        metal: "Silver",
        purity: "999",
        pricePerGram: 108,
        currency: "INR",
        asOf: timestamp,
        source: "Arihant sandbox fixture",
        indicative: true,
      },
    ],
    collections: COLLECTIONS.map((collection) => ({
      ...collection,
      productSlugs: [...collection.productSlugs],
    })),
    products: buildProducts(timestamp),
  };
}
