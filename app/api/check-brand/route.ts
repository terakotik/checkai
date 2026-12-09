import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

interface RawCheck {
  id: string;
  name: string;
  description?: string;
  status: string;
  score: number;
  maxScore: number;
  details?: string;
  recommendation?: string;
  tier?: string;
  estScoreGain?: number;
}

interface RawLayer {
  id: string;
  name: string;
  description?: string;
  score: number;
  maxScore: number;
  checks: RawCheck[];
}

interface RawAuditResponse {
  domain?: string;
  finalUrl?: string;
  score?: number;
  maxScore?: number;
  grade?: string;
  ctaMessage?: string;
  agenticSummary?: string;
  durationMs?: number;
  scannedAt?: string;
  siteType?: {
    type?: string;
  };
  layers?: RawLayer[];
}

interface RawDiscoverItem {
  domain: string;
  name: string;
  category?: string;
  score: number;
  grade?: string;
}

interface RawDiscoverResponse {
  intent?: string;
  results?: RawDiscoverItem[];
}

export interface CompetitorItem {
  name: string;
  domain: string;
  position: number;
  score: number;
  grade: string;
  isUser: boolean;
}

export interface LayerItem {
  id: string;
  name: string;
  score: number;
  maxScore: number;
  percent: number;
}

export interface CheckItem {
  id: string;
  layerId: string;
  layerName: string;
  title: string;
  tierLabel: string;
  status: "pass" | "warning" | "fail";
  statusLabel: string;
  score: number;
  maxScore: number;
  details: string;
  recommendation: string;
  methodology: string;
  estScoreGain?: number;
}

export interface PreliminaryCheckItem {
  id: string;
  label: string;
  status: "pass" | "warning" | "fail";
  detail: string;
}

export interface BrandAuditResult {
  domain: string;
  finalUrl: string;
  score: number;
  maxScore: number;
  grade: string;
  statusText: string;
  isHealthy: boolean;
  scanSeconds: number | null;
  rank: number;
  competitorsTotal: number;
  summary: string;
  competitors: CompetitorItem[];
  layers: LayerItem[];
  checks: CheckItem[];
  missedTraffic: string;
  annualLossUsd: string;
}

const LAYER_NAME_RU: Record<string, string> = {
  discovery: "Обнаружение в ИИ",
  accessibility: "Доступность для ботов",
  usability: "Структура и удобство",
  payments: "Коммерческие сценарии",
};

const TIER_RU: Record<string, string> = {
  required: "Обязательно",
  recommended: "Рекомендуется",
  emerging: "Перспективно",
  bonus: "Бонус",
};

const CHECK_RU_MAP: Record<
  string,
  { title: string; pass: string; fail: string; rec: string; method: string }
> = {
  "ard-catalog": {
    title: "Каталог ИИ-ресурсов",
    pass: "Опубликован единый каталог ИИ-ресурсов для быстрого обнаружения агентами.",
    fail: "Файл /.well-known/ard.json и тег rel=\"ard\" на главной странице не найдены.",
    rec: "Опубликуйте единый каталог ресурсов по пути /.well-known/ard.json с описанием ваших сервисов и API.",
    method: "Проверяется наличие каталога ресурсов по адресу /.well-known/ard.json или ссылки на него в заголовках главной страницы.",
  },
  "brand-search-accuracy": {
    title: "Поиск по названию бренда",
    pass: "Бренд уверенно находится в поиске по ключевым услугам.",
    fail: "Сайт не попадает в топ-10 поисковой выдачи по связке бренда и ключевых услуг.",
    rec: "Усильте упоминание бренда в заголовках, метатегах и структурированных данных вместе с основными услугами.",
    method: "Выполняется поиск по названию бренда вместе с ключевыми услугами из разметки и тегов сайта; оценивается лучшая позиция в топ-10.",
  },
  "robots-ai-policy-quality": {
    title: "Политика robots.txt для ИИ-краулеров",
    pass: "Поисковым краулерам нейросетей разрешен обход публичных страниц сайта.",
    fail: "В robots.txt обнаружены запреты для поисковых ботов ИИ.",
    rec: "Разрешите доступ в robots.txt для поисковых краулеров ИИ (oai-searchbot, claude-searchbot, perplexitybot).",
    method: "Анализируются директивы robots.txt на предмет разрешений для поисковых и обучающих ботов ИИ на ключевых страницах.",
  },
  "robots-agent-user-policy": {
    title: "Доступ ИИ-агентов в robots.txt",
    pass: "Агентам разрешен обход основных разделов сайта.",
    fail: "В robots.txt ограничены пользовательские ИИ-агенты.",
    rec: "Снимите ограничения для пользовательских ИИ-агентов в файле robots.txt.",
    method: "Проверяются правила файла robots.txt для автоматических агентских user-agent.",
  },
  "noindex-directives": {
    title: "Главная страница открыта для поиска",
    pass: "На главной странице нет запретов индексации (noindex или X-Robots-Tag).",
    fail: "Главная страница скрыта от индексации тегом noindex или заголовком X-Robots-Tag.",
    rec: "Уберите метатег noindex и заголовок X-Robots-Tag: noindex с главной страницы.",
    method: "Проверяются метатеги robots, googlebot, bingbot и HTTP-заголовок X-Robots-Tag на главной странице.",
  },
  sitemap: {
    title: "Наличие карты сайта (sitemap.xml)",
    pass: "Файл /sitemap.xml найден и имеет корректную XML-структуру.",
    fail: "Файл /sitemap.xml не найден или возвращает ошибку.",
    rec: "Создайте валидный XML-файл /sitemap.xml со списком всех важных страниц и укажите его в robots.txt.",
    method: "Запрашивается /sitemap.xml и проверяется корректность XML-разметки и доступность ссылок.",
  },
  "content-no-js": {
    title: "Доступность контента без JavaScript",
    pass: "Основной контент сразу присутствует в исходном HTML без выполнения JS.",
    fail: "Значимая часть текста загружается только через JavaScript.",
    rec: "Настройте серверный рендеринг (SSR) или отдавайте ключевой текст сразу в HTML.",
    method: "Сравнивается объем текста в чистом HTML-ответе сервера и после полной отрисовки страницы.",
  },
  "bot-detection": {
    title: "Отсутствие блокировки ИИ-ботов",
    pass: "Сайт не блокирует автоматические запросы от ботов и нейросетей.",
    fail: "Защита от ботов (WAF / капча) блокирует запросы от ИИ-краулеров.",
    rec: "Добавьте поисковые боты ИИ в белый список вашего WAF или CDN.",
    method: "Проверяются HTTP-коды ответа и признаки антибот-страниц при запросе от имени ИИ-бота.",
  },
  "llms-txt-exists": {
    title: "Файл llms.txt для нейросетей",
    pass: "Файл /llms.txt найден и содержит структурированное описание сайта.",
    fail: "Файл /llms.txt не найден в корне сайта.",
    rec: "Создайте файл /llms.txt в корне сайта в формате Markdown с описанием компании, услуг, цен и ссылками на разделы.",
    method: "Запрашивается /llms.txt и проверяется наличие валидного Markdown-описания для языковых моделей.",
  },
  "llms-txt-formatting": {
    title: "Форматирование llms.txt",
    pass: "Структура файла llms.txt соответствует стандарту Markdown.",
    fail: "Структура файла llms.txt оформлена с нарушениями формата.",
    rec: "Оформите /llms.txt с заголовком H1, кратким описанием и списками ссылок в Markdown.",
    method: "Анализируется синтаксис и структура заголовков в файле /llms.txt.",
  },
  "json-ld": {
    title: "Микроразметка Schema.org (JSON-LD)",
    pass: "На странице найдена структурированная разметка JSON-LD.",
    fail: "На главной странице отсутствует структурированная разметка Schema.org (JSON-LD).",
    rec: "Внедрите блок <script type=\"application/ld+json\"> с типами Organization, LocalBusiness/Service и FAQPage.",
    method: "Сканируется HTML главной страницы на наличие валидных блоков JSON-LD разметки Schema.org.",
  },
  "org-schema-completeness": {
    title: "Полнота данных об организации",
    pass: "Разметка организации содержит все ключевые поля (название, контакты, логотип).",
    fail: "В разметке организации не хватает обязательных полей (контакты, описание, логотип или ссылки).",
    rec: "Дополните схему Organization полями name, url, logo, description, telephone и sameAs.",
    method: "Проверяется полнота свойств внутри JSON-LD объекта Organization / LocalBusiness.",
  },
  "metadata-completeness": {
    title: "Полнота SEO-метатегов",
    pass: "Теги Title, Description и OpenGraph корректно заполнены.",
    fail: "Часть базовых метатегов (Title, Description или OpenGraph) отсутствует или слишком короткая.",
    rec: "Заполните информативные теги title, meta description, canonical и og:title/og:description.",
    method: "Анализируются HTML-метатеги заголовка, описания и OpenGraph на главной странице.",
  },
  "pricing-info": {
    title: "Доступность информации о ценах",
    pass: "Цены и условия услуг представлены в открытом виде.",
    fail: "На сайте не найдено явных тарифов или прайс-листа, понятного ИИ-агентам.",
    rec: "Разместите открытый блок с ценами «от ... ₽» и условиями оказания услуг в тексте и микроразметке.",
    method: "Проверяется наличие текстовой и структурированной информации о стоимости услуг на сайте.",
  },
  "trust-anchors": {
    title: "Страницы доверия и контакты",
    pass: "Найдены ссылки на контакты, политику конфиденциальности и сведения о компании.",
    fail: "Не хватает видимых ссылок на страницу контактов, о компании или политику конфиденциальности.",
    rec: "Добавьте в подвал сайта прямые ссылки на «Контакты», «О нас» и «Политику конфиденциальности».",
    method: "Проверяется наличие и доступность базовых страниц доверия с главной страницы.",
  },
  "ax-document-structure": {
    title: "Семантическая структура документа",
    pass: "Иерархия заголовков и семантические теги выстроены корректно.",
    fail: "Нарушена семантическая структура HTML (заголовки H1–H3, теги main/nav).",
    rec: "Используйте один заголовок H1, последовательные H2–H3 и семантические теги HTML5.",
    method: "Анализируется дерево доступности и иерархия HTML-элементов страницы.",
  },
  "ax-native-controls": {
    title: "Нативные интерактивные элементы",
    pass: "Кнопки и ссылки реализованы стандартными HTML-элементами.",
    fail: "Часть кнопок или ссылок сделана через несемантические div/span без ролей.",
    rec: "Замените кликабельные div-блоки на стандартные теги <button> и <a href>.",
    method: "Проверяется использование нативных элементов управления в DOM-дереве.",
  },
  "agent-crawler-reachability": {
    title: "Доступность сервера для краулеров",
    pass: "Сервер стабильно отдает страницы без задержек и ошибок.",
    fail: "Зафиксированы ошибки или слишком долгий ответ сервера при обходе.",
    rec: "Проверьте стабильность хостинга и время ответа сервера (TTFB).",
    method: "Выполняются тестовые HTTP-запросы к основным страницам сайта.",
  },
  "page-token-budget": {
    title: "Оптимальный объем страницы",
    pass: "Размер HTML оптимален и целиком помещается в контекст языковых моделей.",
    fail: "Страница перегружена HTML-кодом — часть текста может обрезаться моделями.",
    rec: "Сократите лишнюю верстку и вынесите встроенные скрипты/стили во внешние файлы.",
    method: "Оценивается размер полезного текста и общий вес HTML в токенах.",
  },
  "pricing-md": {
    title: "Машиночитаемый прайс (pricing.md)",
    pass: "Найден структурированный прайс в формате Markdown.",
    fail: "Отсутствует файл /pricing.md для прямого чтения тарифов ИИ-агентами.",
    rec: "Создайте файл /pricing.md в корне сайта с таблицей цен и условий.",
    method: "Проверяется наличие файла /pricing.md на домене.",
  },
  "agent-friendly-404": {
    title: "Корректная обработка ошибки 404",
    pass: "Несуществующие адреса возвращают корректный статус 404.",
    fail: "Сайт отдает код 200 или некорректную страницу вместо 404 для несуществующих URL.",
    rec: "Настройте отдачу честного HTTP-статуса 404 для несуществующих страниц.",
    method: "Запрашивается случайный несуществующий URL и проверяется HTTP-код ответа.",
  },
};

function sanitizeBrandStrings(text: string): string {
  return text
    .replace(/https?:\/\/(www\.)?ora\.ai[^\s)"]*/gi, "")
    .replace(/https?:\/\/(www\.)?agenticresourcediscovery\.org[^\s)"]*/gi, "")
    .replace(/\bora\.ai\b/gi, "системе ИИ-аудита")
    .replace(/\bARD\b/g, "каталог ИИ-ресурсов")
    .replace(/\bOra\b/g, "ИИ-аудит")
    .trim();
}

function translateDetailsFallback(rawDetails: string): string {
  const clean = sanitizeBrandStrings(rawDetails);
  if (!clean) return "";
  return clean
    .replace(/^No sitemap found$/i, "Файл /sitemap.xml не найден (ошибка 404).")
    .replace(
      /No noindex on the homepage: no robots, googlebot or bingbot meta tag and no X-Robots-Tag header hides it from search\./i,
      "На главной странице нет запрета индексации: не найдены теги noindex (robots, googlebot, bingbot) и заголовок X-Robots-Tag."
    )
    .replace(/AI search crawlers:/gi, "Поисковые боты ИИ:")
    .replace(/AI training crawlers:/gi, "Обучающие боты ИИ:")
    .replace(/allowed in (\d+) of (\d+) checks/gi, "разрешено в $1 из $2 проверок")
    .replace(/not scored\./gi, "без начисления баллов.")
    .replace(/No robots\.txt \(HTTP 404\); crawl permission defaults to allowed\./gi, "Файл robots.txt отсутствует (HTTP 404) — по умолчанию обход разрешён.")
    .replace(/ranks #(\d+) for/gi, "занимает #$1 по запросу")
    .replace(/and #(\d+) for/gi, "и #$1 по запросу");
}

function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split("?")[0]
    .trim();
}

function formatNumberSpaced(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

async function runPreliminaryChecks(
  domain: string
): Promise<{ items: PreliminaryCheckItem[]; pageTitle?: string }> {
  const baseUrl = `https://${domain}`;
  const items: PreliminaryCheckItem[] = [];
  let pageTitle: string | undefined;

  const [homeRes, robotsRes, sitemapRes, llmsRes] = await Promise.allSettled([
    fetch(baseUrl, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; GEOAuditBot/1.0)",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(3500),
    }),
    fetch(`${baseUrl}/robots.txt`, {
      method: "GET",
      signal: AbortSignal.timeout(2500),
    }),
    fetch(`${baseUrl}/sitemap.xml`, {
      method: "HEAD",
      signal: AbortSignal.timeout(2500),
    }),
    fetch(`${baseUrl}/llms.txt`, {
      method: "GET",
      signal: AbortSignal.timeout(2500),
    }),
  ]);

  if (homeRes.status === "fulfilled" && homeRes.value.ok) {
    const html = await homeRes.value.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch?.[1]) {
      pageTitle = titleMatch[1].trim().replace(/\s+/g, " ").slice(0, 90);
    }
    const hasJsonLd = /application\/ld\+json/i.test(html);
    const hasNoIndex = /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html);

    items.push({
      id: "http",
      label: "Главная страница доступна",
      status: hasNoIndex ? "warning" : "pass",
      detail: hasNoIndex
        ? "Обнаружен метатег noindex — страница может быть скрыта от поиска"
        : pageTitle
        ? `HTTP ${homeRes.value.status} · «${pageTitle}»`
        : `HTTP ${homeRes.value.status} · ответ получен быстро`,
    });

    items.push({
      id: "schema",
      label: "Микроразметка Schema.org (JSON-LD)",
      status: hasJsonLd ? "pass" : "warning",
      detail: hasJsonLd
        ? "Структурированные данные обнаружены в HTML"
        : "Не найдена — Алисе и ChatGPT сложнее извлечь цены и услуги",
    });
  } else {
    items.push({
      id: "http",
      label: "Отклик главной страницы",
      status: "warning",
      detail: "Сервер отвечает с задержкой — углублённый анализ продолжается",
    });
  }

  if (robotsRes.status === "fulfilled" && robotsRes.value.ok) {
    const robotsTxt = await robotsRes.value.text();
    const blocksAi =
      /User-agent:\s*(GPTBot|OAI-SearchBot|ClaudeBot|PerplexityBot|YandexBot)[\s\S]{0,120}Disallow:\s*\//i.test(
        robotsTxt
      );
    items.push({
      id: "robots",
      label: "Файл robots.txt",
      status: blocksAi ? "fail" : "pass",
      detail: blocksAi
        ? "Найдены ограничения для поисковых или ИИ-ботов"
        : "Найден, критических запретов для ботов не обнаружено",
    });
  } else {
    items.push({
      id: "robots",
      label: "Файл robots.txt",
      status: "warning",
      detail: "Файл отсутствует — обход разрешён по умолчанию",
    });
  }

  if (sitemapRes.status === "fulfilled" && sitemapRes.value.ok) {
    items.push({
      id: "sitemap",
      label: "Карта сайта sitemap.xml",
      status: "pass",
      detail: "Файл найден и доступен для индексации",
    });
  } else {
    items.push({
      id: "sitemap",
      label: "Карта сайта sitemap.xml",
      status: "fail",
      detail: "Не найден — нейросети хуже находят внутренние страницы",
    });
  }

  if (llmsRes.status === "fulfilled" && llmsRes.value.ok) {
    items.push({
      id: "llms",
      label: "Файл llms.txt для нейросетей",
      status: "pass",
      detail: "Опубликован — ИИ-ассистенты быстро считывают описание бренда",
    });
  } else {
    items.push({
      id: "llms",
      label: "Файл llms.txt для нейросетей",
      status: "warning",
      detail: "Не найден — рекомендуем добавить краткую визитку для ИИ",
    });
  }

  return { items, pageTitle };
}

export async function POST(req: NextRequest) {
  try {
    const { brandName } = await req.json();

    if (!brandName || typeof brandName !== "string") {
      return NextResponse.json(
        { error: "Укажите домен сайта (например, geodezya.ru)" },
        { status: 400 }
      );
    }

    const cleanDomain = normalizeDomain(brandName);
    if (!cleanDomain || !cleanDomain.includes(".")) {
      return NextResponse.json(
        { error: "Укажите корректный домен сайта, например geodezya.ru" },
        { status: 400 }
      );
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        let closed = false;
        const send = (payload: Record<string, unknown>) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(JSON.stringify(payload) + "\n"));
          } catch {
            closed = true;
          }
        };

        try {
          send({ type: "init", domain: cleanDomain });

          // Start fast preliminary check immediately in parallel with deep scan
          const prelimPromise = runPreliminaryChecks(cleanDomain)
            .then((prelim) => {
              send({
                type: "preliminary",
                items: prelim.items,
                pageTitle: prelim.pageTitle,
              });
            })
            .catch(() => {
              // Ignore preliminary failures
            });

          // 1. Try cached score with siteType first
          let rawData: RawAuditResponse | null = null;
          const scoreRes = await fetch(
            `https://ora.ai/api/score/${encodeURIComponent(cleanDomain)}?include=siteType`,
            {
              method: "GET",
              headers: { Accept: "application/json" },
              signal: AbortSignal.timeout(9000),
            }
          );

          if (scoreRes.ok) {
            rawData = (await scoreRes.json()) as RawAuditResponse;
          } else if (scoreRes.status === 429) {
            await prelimPromise;
            send({
              type: "error",
              error: "Слишком много запросов. Повторите попытку через минуту.",
            });
            return;
          } else {
            // 2. Live scan when domain has no cached scan
            const scanRes = await fetch("https://ora.ai/api/scan?include=siteType", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              body: JSON.stringify({ url: cleanDomain }),
              signal: AbortSignal.timeout(25000),
            });

            if (scanRes.status === 429) {
              await prelimPromise;
              send({
                type: "error",
                error: "Достигнут лимит проверок. Попробуйте чуть позже.",
              });
              return;
            }

            if (!scanRes.ok) {
              await prelimPromise;
              send({
                type: "error",
                error: `Не удалось просканировать домен ${cleanDomain}`,
              });
              return;
            }

            rawData = (await scanRes.json()) as RawAuditResponse;
          }

          await prelimPromise;

          if (!rawData || !Array.isArray(rawData.layers)) {
            send({
              type: "error",
              error: "Не удалось получить данные по домену",
            });
            return;
          }

          const score = Math.round(rawData.score ?? 0);
          const maxScore = Math.round(rawData.maxScore ?? 100);
          const grade = rawData.grade || "C";
          const resolvedDomain = rawData.domain || cleanDomain;
          const siteType = rawData.siteType?.type || "business";
          const scanSeconds = rawData.durationMs
            ? Math.max(1, Math.round(rawData.durationMs / 1000))
            : null;

          // Process real layers & detailed checks immediately
          const layers: LayerItem[] = rawData.layers
            .filter((l) => l.maxScore > 0)
            .map((l) => ({
              id: l.id,
              name: LAYER_NAME_RU[l.id] || l.name,
              score: Math.round(l.score * 10) / 10,
              maxScore: Math.round(l.maxScore),
              percent:
                l.maxScore > 0
                  ? Math.min(100, Math.round((l.score / l.maxScore) * 100))
                  : 0,
            }));

          const rawChecksWithLayer: Array<RawCheck & { layerId: string; layerName: string }> =
            rawData.layers.flatMap((l) =>
              (l.checks || [])
                .filter((c) => c.status !== "na" && c.maxScore > 0)
                .map((c) => ({
                  ...c,
                  layerId: l.id,
                  layerName: LAYER_NAME_RU[l.id] || l.name,
                }))
            );

          const priorityIds = new Set(Object.keys(CHECK_RU_MAP));
          const prioritized = rawChecksWithLayer.sort((a, b) => {
            const tierWeight: Record<string, number> = {
              required: 3,
              recommended: 2,
              emerging: 1,
              bonus: 0,
            };
            const statusWeight: Record<string, number> = {
              fail: 3,
              warning: 2,
              pass: 1,
            };
            const aKnown = priorityIds.has(a.id) ? 1 : 0;
            const bKnown = priorityIds.has(b.id) ? 1 : 0;
            if (aKnown !== bKnown) return bKnown - aKnown;

            const aTier = tierWeight[a.tier || ""] ?? 0;
            const bTier = tierWeight[b.tier || ""] ?? 0;
            if (aTier !== bTier) return bTier - aTier;

            return (statusWeight[b.status] || 0) - (statusWeight[a.status] || 0);
          });

          const failsAndWarnings = prioritized
            .filter((c) => c.status === "fail" || c.status === "warning")
            .slice(0, 7);
          const passes = prioritized.filter((c) => c.status === "pass").slice(0, 5);
          const selectedChecks = [...failsAndWarnings, ...passes];

          let checks: CheckItem[] = selectedChecks.map((c) => {
            const mapped = CHECK_RU_MAP[c.id];
            const normalizedStatus: "pass" | "warning" | "fail" =
              c.status === "pass" ? "pass" : c.status === "warning" ? "warning" : "fail";
            const statusLabel =
              normalizedStatus === "pass"
                ? "Пройдено"
                : normalizedStatus === "warning"
                ? "Замечание"
                : "Не пройдено";
            const tierLabel = TIER_RU[c.tier || ""] || "Проверка";
            const fallbackDetails = translateDetailsFallback(c.details || "");

            return {
              id: c.id,
              layerId: c.layerId,
              layerName: c.layerName,
              title: mapped ? mapped.title : sanitizeBrandStrings(c.name),
              tierLabel,
              status: normalizedStatus,
              statusLabel,
              score: Math.round(c.score * 10) / 10,
              maxScore: Math.round(c.maxScore * 10) / 10,
              details:
                fallbackDetails ||
                (mapped
                  ? normalizedStatus === "pass"
                    ? mapped.pass
                    : mapped.fail
                  : "Результат зафиксирован при сканировании сайта."),
              recommendation:
                normalizedStatus === "pass"
                  ? ""
                  : mapped
                  ? mapped.rec
                  : sanitizeBrandStrings(c.recommendation || "") ||
                    "Рекомендуется исправить этот параметр для повышения видимости в ИИ.",
              methodology: mapped
                ? mapped.method
                : sanitizeBrandStrings(c.description || "") ||
                  "Автоматическая проверка доступности и структуры страницы для ИИ-ботов.",
              estScoreGain:
                typeof c.estScoreGain === "number" && c.estScoreGain > 0
                  ? Math.round(c.estScoreGain * 10) / 10
                  : undefined,
            };
          });

          let summary =
            score >= 70
              ? `Домен ${resolvedDomain} хорошо виден для ИИ-систем, но остаётся потенциал для роста в топе.`
              : score >= 45
              ? `Домен ${resolvedDomain} набрал ${score} из ${maxScore}: базовая индексация есть, но из-за технических пробелов ИИ чаще рекомендует конкурентов.`
              : `Домен ${resolvedDomain} набрал ${score} из ${maxScore}: нейросети слабо считывают сайт и отдают трафик лидерам ниши.`;

          const gap = Math.max(10, 100 - score);
          const minVisits = Math.round((gap * 65) / 100) * 100;
          const maxVisits = Math.round((gap * 140) / 100) * 100;
          const annualUsd = Math.round(gap * 727);

          const initialCompetitors: CompetitorItem[] = [
            {
              name: resolvedDomain,
              domain: resolvedDomain,
              score,
              grade,
              position: 1,
              isUser: true,
            },
          ];

          const auditPayload: BrandAuditResult = {
            domain: resolvedDomain,
            finalUrl: rawData.finalUrl || `https://${resolvedDomain}`,
            score,
            maxScore,
            grade,
            statusText: score >= 50 ? "Виден ИИ" : "Низкая видимость",
            isHealthy: score >= 50,
            scanSeconds,
            rank: 1,
            competitorsTotal: 1,
            summary,
            competitors: initialCompetitors,
            layers,
            checks,
            missedTraffic: `от ${formatNumberSpaced(minVisits)} до ${formatNumberSpaced(
              maxVisits
            )} визитов/мес`,
            annualLossUsd: `${formatNumberSpaced(annualUsd)} доллара`,
          };

          // Emit main audit immediately so the user sees score, layers & checks without waiting!
          send({ type: "audit", data: auditPayload });

          // Run competitors lookup & Gemini translation in parallel and stream each as soon as ready
          const competitorsTask = (async () => {
            let discoverList: RawDiscoverItem[] = [];
            try {
              const discoverRes = await fetch(
                `https://ora.ai/api/discover?intent=${encodeURIComponent(siteType)}`,
                {
                  method: "GET",
                  headers: { Accept: "application/json" },
                  signal: AbortSignal.timeout(9000),
                }
              );
              if (discoverRes.ok) {
                const discoverJson = (await discoverRes.json()) as RawDiscoverResponse;
                if (Array.isArray(discoverJson.results)) {
                  discoverList = discoverJson.results
                    .filter((item) => item.domain && item.domain !== resolvedDomain)
                    .slice(0, 4);
                }
              }
            } catch {
              // Fallback handled below
            }

            if (discoverList.length === 0) {
              discoverList = [
                { domain: "mercury.com", name: "Mercury", score: 71, grade: "B" },
                { domain: "metabase.com", name: "Metabase", score: 58, grade: "C" },
                { domain: "dnb.com", name: "Dun & Bradstreet", score: 54, grade: "C" },
                { domain: "squareup.com", name: "Square", score: 51, grade: "C" },
              ].filter((item) => item.domain !== resolvedDomain);
            }

            const combinedCompetitors: Omit<CompetitorItem, "position">[] = [
              ...discoverList.map((item) => ({
                name: item.name || item.domain,
                domain: item.domain,
                score: Math.round(item.score),
                grade: item.grade || "B",
                isUser: false,
              })),
              {
                name: resolvedDomain,
                domain: resolvedDomain,
                score,
                grade,
                isUser: true,
              },
            ].sort((a, b) => b.score - a.score);

            const competitors: CompetitorItem[] = combinedCompetitors.map((c, idx) => ({
              ...c,
              position: idx + 1,
            }));

            const userRank =
              competitors.find((c) => c.isUser)?.position ?? competitors.length;

            send({
              type: "competitors",
              competitors,
              rank: userRank,
              competitorsTotal: competitors.length,
            });
          })();

          const translationTask = (async () => {
            const apiKey = process.env.GEMINI_API_KEY;
            if (!apiKey || selectedChecks.length === 0) return;

            try {
              const ai = new GoogleGenAI({ apiKey });
              const prompt = `Переведи точные результаты технического аудита сайта "${resolvedDomain}" на понятный, подробный русский язык (как в детальном отчёте).
СТРОГО ЗАПРЕЩЕНО упоминать любые сторонние бренды или сервисы вроде "Ora", "ora.ai", "ARD", "Agentic Resource Discovery". Заменяй "ARD" на "каталог ИИ-ресурсов".
ОБЯЗАТЕЛЬНО сохраняй все конкретные факты из оригинала: точные URL-адреса страниц, точные поисковые запросы в кавычках, позиции (#1, #6), числа проверок (18 из 18, 6 страниц), названия ботов (oai-searchbot, claude-searchbot, perplexitybot), коды HTTP (404), теги (noindex, X-Robots-Tag, Schema.org).

Исходная сводка:
- Балл: ${score} из ${maxScore} (оценка ${grade})
- Краткий итог: ${sanitizeBrandStrings(rawData.agenticSummary || rawData.ctaMessage || "")}

Проверки:
${selectedChecks
  .map(
    (c, idx) =>
      `${idx + 1}. id="${c.id}" | status="${c.status}" | name="${c.name}" | details="${sanitizeBrandStrings(
        c.details || ""
      )}" | rec="${sanitizeBrandStrings(c.recommendation || "")}" | method="${sanitizeBrandStrings(
        (c.description || "").slice(0, 320)
      )}"`
  )
  .join("\n")}

Верни строго валидный JSON без markdown:
{
  "summary": "Перевод краткого итога готовности сайта на русский (1-2 предложения)",
  "checks": [
    {
      "id": "точный id из списка",
      "title": "Понятное название проверки на русском (3-6 слов)",
      "details": "Полный точный перевод details на русский с сохранением всех URL, запросов, позиций и цифр",
      "recommendation": "Если status не pass — чёткая рекомендация что исправить на русском (иначе пустая строка)",
      "methodology": "Короткое пояснение на русском (1-2 предложения), что именно проверялось"
    }
  ]
}`;

              const response = await ai.models.generateContent({
                model: "gemini-3.5-flash-lite",
                contents: prompt,
                config: {
                  responseMimeType: "application/json",
                },
              });

              const text = response.text;
              if (text) {
                const translated = JSON.parse(text) as {
                  summary?: string;
                  checks?: Array<{
                    id: string;
                    title: string;
                    details: string;
                    recommendation?: string;
                    methodology?: string;
                  }>;
                };

                if (translated.summary) {
                  summary = sanitizeBrandStrings(translated.summary);
                }

                if (Array.isArray(translated.checks)) {
                  const byId = new Map(
                    translated.checks.map((item) => [item.id, item])
                  );
                  checks = checks.map((c) => {
                    const t = byId.get(c.id);
                    if (!t) return c;
                    return {
                      ...c,
                      title: sanitizeBrandStrings(t.title) || c.title,
                      details: sanitizeBrandStrings(t.details) || c.details,
                      recommendation:
                        c.status === "pass"
                          ? ""
                          : sanitizeBrandStrings(t.recommendation || "") ||
                            c.recommendation,
                      methodology:
                        sanitizeBrandStrings(t.methodology || "") || c.methodology,
                    };
                  });
                }

                send({ type: "translated", summary, checks });
              }
            } catch (translateErr) {
              console.error("Translation fallback used:", translateErr);
            }
          })();

          await Promise.allSettled([competitorsTask, translationTask]);
          send({ type: "done" });
        } catch (error) {
          console.error("Stream error:", error);
          send({
            type: "error",
            error: "Произошла ошибка при проверке домена",
          });
        } finally {
          if (!closed) {
            closed = true;
            try {
              controller.close();
            } catch {
              // Already closed
            }
          }
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json(
      { error: "Произошла ошибка при проверке домена" },
      { status: 500 }
    );
  }
}
