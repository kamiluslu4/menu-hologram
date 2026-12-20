/**
 * Ücretsiz ve anahtarsız yemek bilgisi + lisanslı fotoğraf servisi.
 *
 * - Açıklama: Wikipedia (önce Türkçe makale varsa o, yoksa İngilizce)
 * - Fotoğraf: yalnızca Wikimedia Commons'taki serbest lisanslı görseller.
 *   İngilizce Wikipedia'nın kendi sunucusundaki "adil kullanım" (telifli)
 *   görseller bilerek kullanılmaz.
 */

const HEADERS = { 'Api-User-Agent': 'MenuHologramPrototype/0.1' };

const FOOD_WORDS =
  /\b(dish|dishes|food|soup|stew|bread|flatbread|pastry|dessert|cake|salad|sauce|cuisine|noodles?|dumplings?|sandwich|cheese|drink|beverage|meat|rice|pasta|pie|kebab|curry|sausage|snack|porridge|cookie|biscuit|pudding|confection|casserole|appetizer|meze|fritters?|pancakes?|omelette|delicacy|condiment|stuffed|grilled|fried|baked)\b/i;

export type DishCandidate = {
  title: string;
  description?: string;
  extract?: string;
  pageImageFile?: string;
  trTitle?: string;
  score: number;
};

export type DishImage = {
  url: string;
  artist?: string;
  license?: string;
  sourcePage?: string;
};

export type DishDetail = {
  title: string;
  displayTitle: string;
  description?: string;
  summary?: string;
  summaryLang: 'tr' | 'en';
  articleUrl: string;
  image?: DishImage;
};

function qs(params: Record<string, string | number>) {
  return Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
}

async function api(host: string, params: Record<string, string | number>) {
  const url = `https://${host}/w/api.php?${qs({
    format: 'json',
    formatversion: 2,
    origin: '*',
    ...params,
  })}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Wikipedia yanıt vermedi (${res.status})`);
  return res.json();
}

function stripHtml(s?: string) {
  return s?.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() || undefined;
}

/** Menüdeki yazıyı sadeleştirir: fiyatları, numaraları, gereksiz işaretleri atar. */
export function cleanDishName(raw: string) {
  return raw
    .replace(/[\d.,]+\s*(₺|tl|try|€|eur|\$|usd|£|gbp|kr|zł|₽)/gi, '')
    .replace(/(₺|€|\$|£)\s*[\d.,]+/g, '')
    .replace(/^\s*\d+[.)-]?\s+/, '')
    .replace(/[.…_·•|]{2,}.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function searchOn(host: string, name: string): Promise<DishCandidate[]> {
  const data = await api(host, {
    action: 'query',
    generator: 'search',
    gsrsearch: name,
    gsrlimit: 8,
    redirects: 1,
    prop: 'pageimages|description|extracts|langlinks',
    piprop: 'name',
    exintro: 1,
    explaintext: 1,
    exsentences: 3,
    exlimit: 'max',
    lllang: 'tr',
    lllimit: 'max',
  });
  const pages: any[] = data?.query?.pages ?? [];
  return pages
    .map((p) => {
      const desc: string | undefined = p.description;
      const text = `${desc ?? ''} ${p.extract ?? ''}`;
      let score = 10 - (p.index ?? 10); // arama sırası
      if (FOOD_WORDS.test(desc ?? '')) score += 6;
      else if (FOOD_WORDS.test(text)) score += 3;
      if (p.pageimage) score += 2;
      if (p.title.toLowerCase() === name.toLowerCase()) score += 4;
      if (/disambiguation|anlam ayrımı/i.test(text)) score -= 20;
      return {
        title: p.title,
        description: desc,
        extract: p.extract,
        pageImageFile: p.pageimage,
        trTitle: host.startsWith('tr.') ? p.title : p.langlinks?.[0]?.title,
        score,
      } as DishCandidate;
    })
    .sort((a, b) => b.score - a.score);
}

/** Yemek adı için olası Wikipedia sayfalarını, en olası olan başta olacak şekilde döner. */
export async function searchDish(rawName: string): Promise<DishCandidate[]> {
  const name = cleanDishName(rawName);
  if (!name) return [];
  let results = await searchOn('en.wikipedia.org', name);
  if (!results.length || results[0].score < 8) {
    const tr = await searchOn('tr.wikipedia.org', name).catch(() => []);
    results = [...results, ...tr].sort((a, b) => b.score - a.score);
  }
  return results.slice(0, 6);
}

async function commonsImageInfo(fileTitles: string[]): Promise<DishImage | undefined> {
  if (!fileTitles.length) return;
  const data = await api('commons.wikimedia.org', {
    action: 'query',
    titles: fileTitles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime',
    iiurlwidth: 900,
  });
  const pages: any[] = data?.query?.pages ?? [];
  for (const title of fileTitles) {
    const p = pages.find((x) => x.title?.replace(/_/g, ' ') === title.replace(/_/g, ' '));
    const info = p?.imageinfo?.[0];
    if (!info || !/image\/(jpeg|png|webp)/.test(info.mime ?? '')) continue;
    return {
      url: info.thumburl ?? info.url,
      artist: stripHtml(info.extmetadata?.Artist?.value),
      license: stripHtml(info.extmetadata?.LicenseShortName?.value),
      sourcePage: info.descriptionurl,
    };
  }
}

async function findCommonsImage(candidate: DishCandidate): Promise<DishImage | undefined> {
  // 1) Makalenin kendi görseli Commons'ta ise (yani serbest lisanslı ise) onu kullan.
  if (candidate.pageImageFile) {
    const img = await commonsImageInfo([`File:${candidate.pageImageFile}`]).catch(() => undefined);
    if (img) return img;
  }
  // 2) Değilse Commons'ta yemek adıyla görsel ara.
  const data = await api('commons.wikimedia.org', {
    action: 'query',
    generator: 'search',
    gsrnamespace: 6,
    gsrsearch: `${candidate.title} filetype:bitmap`,
    gsrlimit: 6,
  }).catch(() => null);
  const pages: any[] = (data?.query?.pages ?? []).sort((a: any, b: any) => a.index - b.index);
  return commonsImageInfo(pages.map((p) => p.title));
}

async function turkishSummary(trTitle: string) {
  const data = await api('tr.wikipedia.org', {
    action: 'query',
    titles: trTitle,
    redirects: 1,
    prop: 'extracts|description',
    exintro: 1,
    explaintext: 1,
    exsentences: 3,
  });
  const p = data?.query?.pages?.[0];
  return p?.extract ? { summary: p.extract as string, description: p.description as string } : undefined;
}

export async function getDishDetail(c: DishCandidate): Promise<DishDetail> {
  const [image, tr] = await Promise.all([
    findCommonsImage(c).catch(() => undefined),
    c.trTitle ? turkishSummary(c.trTitle).catch(() => undefined) : Promise.resolve(undefined),
  ]);
  const isTrPage = c.trTitle === c.title;
  const host = isTrPage ? 'tr.wikipedia.org' : 'en.wikipedia.org';
  return {
    title: c.title,
    displayTitle: c.trTitle && c.trTitle !== c.title ? `${c.trTitle} (${c.title})` : c.title,
    description: tr?.description ?? c.description,
    summary: tr?.summary ?? c.extract,
    summaryLang: tr ? 'tr' : 'en',
    articleUrl: `https://${host}/wiki/${encodeURIComponent(c.title.replace(/ /g, '_'))}`,
    image,
  };
}
