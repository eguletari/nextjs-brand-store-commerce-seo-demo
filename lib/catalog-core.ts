// Pure catalog logic: no Next.js imports, so it is unit-tested directly.
// In production this module would be replaced by a commerce API or search
// engine (Algolia, Meilisearch, Typesense); the shapes stay the same.

export type Category = { slug: string; name: string; description: string };

export type Product = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  price: number; // list price in whole Naira
  rating: number; // 1-5, one decimal
  reviewCount: number;
  image: string;
  updatedAt: string; // ISO date, used for sitemap lastmod
};

export const SORTS = ["relevance", "price-asc", "price-desc", "rating"] as const;
export type Sort = (typeof SORTS)[number];

export type ProductQuery = {
  category: string;
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  sort: Sort;
  page: number;
};

export const PAGE_SIZE = 24;

export const CATEGORIES: Category[] = [
  { slug: "t-shirts", name: "T-Shirts", description: "Branded tees printed on premium cotton." },
  { slug: "hoodies", name: "Hoodies", description: "Heavyweight hoodies for teams and events." },
  { slug: "caps", name: "Caps", description: "Embroidered caps and bucket hats." },
  { slug: "mugs", name: "Mugs", description: "Ceramic and enamel mugs with your logo." },
  { slug: "notebooks", name: "Notebooks", description: "Hardcover notebooks and planners." },
  { slug: "tote-bags", name: "Tote Bags", description: "Canvas totes for launches and conferences." },
];

const BRANDS = ["Adire Co", "Eko Print", "Kora", "Lumen", "Naija Thread", "Savanna"];
const ADJECTIVES = ["Classic", "Essential", "Premium", "Studio", "Signature", "Everyday", "Limited", "Heritage"];
const COLOURS = ["Black", "White", "Navy", "Olive", "Sand", "Burgundy", "Sky", "Charcoal"];

// Small deterministic PRNG so every build, test and server instance sees the
// same catalog without a database.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function generateCatalog(count = 600, seed = 42): Product[] {
  const rand = mulberry32(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)] as T;
  const seen = new Set<string>();
  const products: Product[] = [];

  for (let i = 0; products.length < count; i++) {
    const category = CATEGORIES[i % CATEGORIES.length] as Category;
    const brand = pick(BRANDS);
    const name = `${pick(ADJECTIVES)} ${pick(COLOURS)} ${category.name.replace(/s$/, "")}`;
    let slug = slugify(`${brand} ${name}`);
    if (seen.has(slug)) slug = `${slug}-${i}`;
    seen.add(slug);

    const day = 1 + Math.floor(rand() * 28);
    products.push({
      slug,
      name,
      brand,
      category: category.slug,
      description: `${name} by ${brand}. ${category.description} Available for single orders and bulk branding.`,
      price: Math.round((3000 + rand() * 47000) / 100) * 100,
      rating: Math.round((3 + rand() * 2) * 10) / 10,
      reviewCount: Math.floor(rand() * 400),
      image: `https://picsum.photos/seed/${slug}/800/800`,
      updatedAt: `2026-11-${String(day).padStart(2, "0")}`,
    });
  }
  return products;
}

export function brandsIn(products: Product[], category: string): string[] {
  return [...new Set(products.filter((p) => p.category === category).map((p) => p.brand))].sort();
}

export function queryProducts(products: Product[], q: ProductQuery) {
  let items = products.filter((p) => p.category === q.category);
  if (q.brands.length) items = items.filter((p) => q.brands.includes(p.brand));
  if (q.minPrice !== undefined) items = items.filter((p) => p.price >= q.minPrice!);
  if (q.maxPrice !== undefined) items = items.filter((p) => p.price <= q.maxPrice!);

  const sorted = [...items];
  if (q.sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
  if (q.sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
  if (q.sort === "rating") sorted.sort((a, b) => b.rating - a.rating);

  const total = sorted.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, q.page), pageCount);
  const start = (page - 1) * PAGE_SIZE;
  return { items: sorted.slice(start, start + PAGE_SIZE), total, page, pageCount };
}
