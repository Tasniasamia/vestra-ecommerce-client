import { LOOKS, PRODUCTS, PRODUCT_BY_ID, type Look, type Product } from "@/components/hero/data";

export interface Hotspot {
  x: number; // fraction of stage width (0..1)
  y: number; // fraction of stage height (0..1)
  title: string;
  body: string;
}

export interface ProductDetail {
  product: Product;
  /** Looks from the Hero runway that feature this piece. */
  looks: Look[];
  categoryLabel: string;
  badge: string;
  fitNote: string;
  accordion: { title: string; body: string }[];
  hotspots: Hotspot[];
}

const DETAILS_BY_ID: Record<
  string,
  Pick<ProductDetail, "categoryLabel" | "badge" | "fitNote" | "accordion" | "hotspots">
> = {
  "tatum-5-orbit-copy": {
    categoryLabel: "FOOTWEAR",
    badge: "ARCHIVE EDITION",
    fitNote: "True to EU sizing. Take your usual size.",
    accordion: [
      {
        title: "Description",
        body: "Low-top architectural runner in ice-grey nubuck and cream mesh, anchored by a sculpted dark espresso swoosh and tonal heel counter.",
      },
      {
        title: "Materials",
        body: "Upper: 60% recycled nubuck, 40% technical open-cell mesh. Sole: dual-density EVA midsole with vulcanized rubber tread.",
      },
      {
        title: "Size guide",
        body: "EU 40: 25.5 cm. EU 42: 26.8 cm. EU 44: 28.2 cm. EU 46: 29.5 cm. Standard D width with padded anatomical collar.",
      },
      {
        title: "Packaging",
        body: "Delivered in a matte slate archival box with an unbleached cotton dust bag and spare tonal laces. Zero plastic.",
      },
      {
        title: "Shipping & returns",
        body: "Complimentary express dispatch within 24 hours. Free returns and size exchanges within 30 days of delivery.",
      },
    ],
    hotspots: [
      { x: 0.48, y: 0.32, title: "Nubuck upper", body: "Matte ice-stone nubuck panels stitched with recessed tonal seams for a clean profile." },
      { x: 0.38, y: 0.52, title: "Contoured collar", body: "Memory-foam ankle collar shaped for zero heel slip from first wear." },
      { x: 0.62, y: 0.68, title: "Dual-density sole", body: "Cushioned lightweight EVA core wrapped in high-abrasion street rubber." },
    ],
  },
  "tatum-5-orbit": {
    categoryLabel: "FOOTWEAR",
    badge: "NEW SEASON",
    fitNote: "True to EU sizing. Half sizes should size up.",
    accordion: [
      {
        title: "Description",
        body: "Court-inspired silhouette in crisp white tumbled leather with obsidian collar trim, textured stone mudguard and subtle crimson eyelets.",
      },
      {
        title: "Materials",
        body: "Upper: full-grain leather with embossed stone-print overlays. Lining: breathable recycled jersey. Outsole: solid herringbone rubber.",
      },
      {
        title: "Size guide",
        body: "EU 40: 25.5 cm. EU 42: 26.8 cm. EU 44: 28.2 cm. EU 46: 29.5 cm. Structured toe box with locked-in midfoot fit.",
      },
      {
        title: "Packaging",
        body: "Packed in a recycled rigid drawer box with individual cotton sleeper bags. Plastic-free.",
      },
      {
        title: "Shipping & returns",
        body: "Ships in 1–2 business days with tracked courier. Free 30-day returns.",
      },
    ],
    hotspots: [
      { x: 0.47, y: 0.34, title: "Tumbled leather", body: "Supple full-grain leather panels that crease cleanly over time." },
      { x: 0.37, y: 0.54, title: "Textured mudguard", body: "Signature embossed stone overlay reinforcing the toe and heel." },
      { x: 0.62, y: 0.67, title: "Cushioned heel", body: "Encapsulated air unit engineered for all-day urban wear." },
    ],
  },
  "air-jordan-12-retro-copy": {
    categoryLabel: "FOOTWEAR",
    badge: "LIMITED RUN",
    fitNote: "True to EU sizing. Relaxed forefoot volume.",
    accordion: [
      {
        title: "Description",
        body: "Minimal monochrome low-top in matte obsidian leather set over a crisp chalk-white cupsole. Quiet proportions built for wide denim.",
      },
      {
        title: "Materials",
        body: "Upper: smooth matte calfskin leather. Footbed: cork-topped polyurethane. Outsole: stitched rubber cupsole.",
      },
      {
        title: "Size guide",
        body: "EU 40: 25.5 cm. EU 42: 26.8 cm. EU 44: 28.2 cm. EU 46: 29.5 cm.",
      },
      {
        title: "Packaging",
        body: "Shipped in a recycled archival card box with reusable drawstring shoe bag.",
      },
      {
        title: "Shipping & returns",
        body: "Dispatches within 24 hours. Free returns within 30 days of delivery.",
      },
    ],
    hotspots: [
      { x: 0.48, y: 0.35, title: "Matte leather", body: "Smooth obsidian leather treated with a light water-repellent finish." },
      { x: 0.39, y: 0.52, title: "Waxed lacing", body: "Flat tonal waxed cotton laces threaded through concealed eyelets." },
      { x: 0.61, y: 0.68, title: "Contrast cupsole", body: "Sidewall-stitched white rubber sole for long-term durability." },
    ],
  },
};

function defaultApparelDetail(product: Product): Pick<ProductDetail, "categoryLabel" | "badge" | "fitNote" | "accordion" | "hotspots"> {
  const isHoodie = product.name.toLowerCase().includes("hoodie");
  const isTee = product.name.toLowerCase().includes("tshirt");
  return {
    categoryLabel: isTee ? "TOPS & TEES" : "OUTERWEAR & KNITS",
    badge: isHoodie ? "NEW SEASON" : "STUDIO EDIT",
    fitNote: "Model is 185 cm & wears size L.",
    accordion: [
      {
        title: "Description",
        body: isTee
          ? `${product.name} cut in heavyweight 280 gsm combed cotton jersey with a boxy shoulder drop, reinforced rib neckline and clean studio drape.`
          : `${product.name} engineered in heavyweight 460 gsm loopback French terry with structured drop shoulders, deep rib cuffs and a calm, architectural silhouette.`,
      },
      {
        title: "Materials",
        body: isTee
          ? "Body: 100% organic long-staple cotton (280 gsm). Collar: 96% cotton, 4% elastane rib for lasting recovery."
          : "Shell: 100% organic heavyweight cotton French terry (460 gsm). Hardware & trim: tonal brushed finish.",
      },
      {
        title: "Size guide",
        body: "S: chest 118 cm. M: chest 124 cm. L: chest 130 cm. XL: chest 136 cm. Cut with relaxed studio volume; take your usual size.",
      },
      {
        title: "Packaging",
        body: "Folded into a reusable cotton drawstring garment sack and shipped in a recycled card box. No plastic.",
      },
      {
        title: "Shipping & returns",
        body: "Express tracked delivery in 2–4 business days. Complimentary returns within 30 days of delivery.",
      },
    ],
    hotspots: [
      {
        x: 0.47,
        y: 0.24,
        title: isHoodie ? "Double-layer hood" : "Structured collar",
        body: isHoodie
          ? "Self-lined double-layer hood engineered to hold an upright architectural shape."
          : "High-density rib neckline double-stitched to lie flat without curling.",
      },
      {
        x: 0.38,
        y: 0.34,
        title: "Drop-shoulder cut",
        body: "Extended shoulder seam creates a calm, boxy silhouette built for effortless layering.",
      },
      {
        x: 0.62,
        y: 0.44,
        title: isTee ? "280 gsm jersey" : "460 gsm terry",
        body: isTee
          ? "Dense combed cotton jersey with a dry, cool handfeel and crisp drape."
          : "Heavyweight loopback cotton knitted tight for warmth without bulk.",
      },
    ],
  };
}

export function getProductDetail(slug: string): ProductDetail | null {
  const product = PRODUCT_BY_ID[slug];
  if (!product) return null;
  const looks = LOOKS.filter((l) => l.pieces.some((p) => p.product.id === product.id));
  const extra = DETAILS_BY_ID[product.id] ?? defaultApparelDetail(product);
  return {
    product,
    looks: looks.length ? looks : [LOOKS[0]],
    ...extra,
  };
}

export function getAllProductSlugs(): string[] {
  return PRODUCTS.map((p) => p.id);
}
