/* ------------------------------------------------------------------
   "Try the Look." runway — static look + product data.
   Names, prices, variant ids and links are kept verbatim from the
   original Shopify export.
------------------------------------------------------------------- */

export const ASSET = "https://reel-ref-try-the-look.vercel.app/assets/";
export const SHOP_HOST = "nike-makknzjs.myshopify.com";
export const SECTION_ID = "Runway-template--28035983671601__the_runway_wdM8BG";
const ID_BASE = "template--28035983671601__the_runway_wdM8BG";

export const SPEED_MS = 5000;
export const MSG_CHOOSE = "Pick a size for: [items]";
export const MSG_ERROR = "Couldn’t add to bag. Please try again.";
export const MSG_SOLDOUT = "Sold out";

export interface Variant {
  id: number;
  a: boolean;
  o: [string];
  /** Backend variant id (e.g. "eu-43") when the look came from the catalog API. */
  variantId?: string;
  color?: string;
}

export interface Product {
  id: string;
  /** Backend product id when the look came from the catalog API. */
  dbId?: number;
  name: string;
  vendor: string;
  type: string;
  price: number;
  legend: "Shoe size" | "Size";
  image: string;
  /** Natural height at width 400 (panel thumb). */
  h400: number;
  /** Height at width 160 (size sheet thumb). */
  h160: number;
  url: string;
  variants: Variant[];
}

const shoe = (ids: number[]): Variant[] =>
  ["40", "41", "42", "43", "44", "45", "46"].map((o, i) => ({ id: ids[i], a: true, o: [o] }));
const apparel = (ids: number[]): Variant[] =>
  ["S", "L", "M", "XL"].map((o, i) => ({ id: ids[i], a: true, o: [o] }));

const product = (
  id: string,
  name: string,
  vendor: string,
  price: number,
  legend: Product["legend"],
  file: string,
  h400: number,
  h160: number,
  variants: Variant[],
): Product => ({
  id,
  name,
  vendor,
  type: "From the original lookbook",
  price,
  legend,
  image: `${ASSET}${file}`,
  h400,
  h160,
  url: `https://${SHOP_HOST}/products/${id}`,
  variants,
});

const NIKEY = "Nikey | Password: 1";

/** Catalog items, in catalog order. */
export const PRODUCTS: Product[] = [
  product("tatum-5-orbit-copy", "Air Jordan 12 Retro", NIKEY, 149, "Shoe size", "source-tatum-5-orbit-copy.webp", 400, 160,
    shoe([57015167025457, 57015167058225, 57015167090993, 57015167123761, 57015167156529, 57015167189297, 57015167222065])),
  product("tshirt", "Tshirt", "Nike", 199, "Size", "source-tshirt.webp", 563, 225,
    apparel([56835911582001, 56835911614769, 56835911647537, 56835911680305])),
  product("sweatshirt", "Sweatshirt", "Nike", 199, "Size", "source-sweatshirt.webp", 581, 232,
    apparel([56835806396721, 56835806429489, 56835806462257, 56835806495025])),
  product("tatum-5-orbit", "Tatum 5 Orbit", NIKEY, 149, "Shoe size", "source-tatum-5-orbit.webp", 400, 160,
    shoe([57015166730545, 57015166763313, 57015166796081, 57015166828849, 57015166861617, 57015166894385, 57015166927153])),
  product("hoodie-black", "Hoodie Black", "Nike", 199, "Size", "source-hoodie-black.webp", 536, 214,
    apparel([56836251681073, 56836251713841, 56836251746609, 56836251779377])),
  product("sweatshirt-plus", "Sweatshirt Plus", "Nike", 199, "Size", "source-sweatshirt-plus.webp", 610, 244,
    apparel([56836143743281, 56836143776049, 56836143808817, 56836143841585])),
  product("hoodie", "Hoodie", "Nike", 199, "Size", "source-hoodie.webp", 555, 222,
    apparel([56836002185521, 56836002218289, 56836002251057, 56836002283825])),
  product("air-jordan-12-retro-copy", "Luka 5", NIKEY, 149, "Shoe size", "source-air-jordan-12-retro-copy.webp", 400, 160,
    shoe([57015176364337, 57015176397105, 57015176429873, 57015176462641, 57015176495409, 57015176528177, 57015176560945])),
];

export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p])) as Record<string, Product>;

/** variant id → product + option value */
export const VARIANT_INDEX = new Map<number, { product: Product; variant: Variant }>(
  PRODUCTS.flatMap((p) => p.variants.map((v) => [v.id, { product: p, variant: v }] as const)),
);

export interface Piece {
  product: Product;
  /** Pin position in % of the figure box. */
  left: number;
  top: number;
  tag?: string;
}

export interface Look {
  key: string;
  name: string;
  description: string;
  src640: string;
  src1080: string;
  pieces: Piece[];
}

const piece = (id: string, left: number, top: number, tag?: string): Piece => ({
  product: PRODUCT_BY_ID[id],
  left,
  top,
  tag,
});

const look = (key: string, name: string, description: string, model: number, pieces: Piece[]): Look => ({
  key,
  name,
  description,
  src640: `${ASSET}model-${model}-640.webp`,
  src1080: `${ASSET}original-look-${model}.webp`,
  pieces,
});

export const LOOKS: Look[] = [
  look("bndthK", "The City Edit", "A charcoal knit and easy denim.", 1, [
    piece("tatum-5-orbit-copy", 47, 27), piece("tshirt", 48, 58), piece("sweatshirt", 45, 96),
  ]),
  look("XckgG6", "Gallery Opening", "A clean white tee and relaxed denim.", 5, [
    piece("tatum-5-orbit", 50, 28), piece("hoodie-black", 48, 58, "New"), piece("tshirt", 45, 88),
  ]),
  look("rLfAhC", "Gallery Opening", "Olive knitwear. A grounded palette.", 4, [
    piece("sweatshirt-plus", 50, 28), piece("tatum-5-orbit", 48, 58, "New"), piece("tshirt", 45, 88),
  ]),
  look("FKg67q", "Studio Day", "Black, white and laid-back denim.", 6, [
    piece("hoodie-black", 50, 28), piece("tatum-5-orbit-copy", 48, 58), piece("tshirt", 45, 88),
  ]),
  look("8KREEE", "Studio Day", "Burgundy layers. A tailored perspective.", 3, [
    piece("sweatshirt", 50, 28), piece("tatum-5-orbit", 48, 58), piece("tshirt", 45, 88),
  ]),
  look("N3bfm9", "Studio Day", "A grey crew and your favourite denim.", 2, [
    piece("hoodie", 50, 28), piece("air-jordan-12-retro-copy", 48, 58), piece("tshirt", 45, 88),
  ]),
];

export const MODEL_SIZES = "(min-width: 1800px) 540px, (min-width: 750px) 420px, 320px";

export const pickerId = (lookKey: string, n: number) => `Picker-${ID_BASE}-look_${lookKey}-${n}`;
export const optName = (lookKey: string, n: number) => `Opt-${ID_BASE}-look_${lookKey}-${n}-1`;

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const lookLabel = (i: number) => `Look ${i + 1}: ${LOOKS[i].name}`;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const formatMoney = (v: number) => money.format(v);

export const bundleFor = (l: Look) => {
  const total = l.pieces.reduce((s, p) => s + p.product.price, 0);
  return { total, bundle: Math.round(total * 0.9 * 100) / 100 };
};
