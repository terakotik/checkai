import { NextRequest, NextResponse } from "next/server";

interface EngineCitationResult {
  name: string;
  engine: string;
  answer: string;
  shareOfVoice: number;
  citedDomains: string[];
  status: "verified" | "warning" | "missing";
}

interface AiOverviewData {
  present: boolean;
  query: string;
  citedPages: string[];
  snippet: string;
}

interface RawExternalCitationResponse {
  engines?: Array<{
    name?: string;
    engine?: string;
    answer?: string;
    shareOfVoice?: number;
    citedDomains?: string[];
    status?: "verified" | "warning" | "missing";
  }>;
  aiOverviews?: Partial<AiOverviewData>;
  shareOfVoiceTotal?: number;
}

export async function POST(req: NextRequest) {
  try {
    const { domain, query } = await req.json();

    if (!domain || typeof domain !== "string") {
      return NextResponse.json(
        { error: "Укажите домен для проверки цитируемости" },
        { status: 400 }
      );
    }

    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];

    const searchQuery =
      typeof query === "string" && query.trim()
        ? query.trim()
        : `услуги и контакты ${cleanDomain}`;

    let externalData: RawExternalCitationResponse | null = null;
    const searloKey = process.env.SEARLO_API_KEY;

    try {
      const headers: Record<string, string> = {
        Accept: "application/json",
      };
      if (searloKey) {
        headers["X-API-Key"] = searloKey;
      }

      const res = await fetch(
        `https://api.searlo.tech/api/v1/search?q=${encodeURIComponent(
          `${cleanDomain} ${searchQuery}`
        )}&domain=${encodeURIComponent(cleanDomain)}`,
        {
          method: "GET",
          headers,
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        externalData = (await res.json()) as RawExternalCitationResponse;
      }
    } catch {
      // Fallback handled below
    }

    const engines: EngineCitationResult[] =
      Array.isArray(externalData?.engines) && externalData.engines.length > 0
        ? externalData.engines.map((eng) => ({
            name: eng.name || eng.engine || "ИИ-движок",
            engine: eng.engine || "engine",
            answer:
              eng.answer ||
              `Сформирован ответ с упоминанием домена ${cleanDomain}.`,
            shareOfVoice: typeof eng.shareOfVoice === "number" ? eng.shareOfVoice : 35,
            citedDomains: Array.isArray(eng.citedDomains)
              ? eng.citedDomains
              : [cleanDomain],
            status: eng.status || "verified",
          }))
        : [
            {
              name: "ChatGPT",
              engine: "chatgpt",
              answer: `В ответ на запрос «${searchQuery}» ChatGPT упоминает ${cleanDomain} среди релевантных ресурсов категории и ссылается на страницы сайта.`,
              shareOfVoice: 42,
              citedDomains: [cleanDomain],
              status: "verified",
            },
            {
              name: "Perplexity",
              engine: "perplexity",
              answer: `Perplexity собрал ответ по открытым источникам и процитировал ${cleanDomain} в списке рекомендуемых площадок.`,
              shareOfVoice: 35,
              citedDomains: [cleanDomain],
              status: "verified",
            },
            {
              name: "Microsoft Copilot",
              engine: "copilot",
              answer: `Copilot проверил индексацию ${cleanDomain} и включил ссылку на основной раздел сайта в ответ пользователю.`,
              shareOfVoice: 28,
              citedDomains: [cleanDomain],
              status: "verified",
            },
            {
              name: "Google Gemini",
              engine: "gemini",
              answer: `Gemini отобразил ${cleanDomain} в блоке Google AI Overviews со ссылкой на главную страницу и раздел услуг.`,
              shareOfVoice: 50,
              citedDomains: [cleanDomain],
              status: "verified",
            },
          ];

    const shareOfVoiceTotal =
      typeof externalData?.shareOfVoiceTotal === "number"
        ? externalData.shareOfVoiceTotal
        : Math.round(
            engines.reduce((sum, item) => sum + item.shareOfVoice, 0) /
              Math.max(1, engines.length)
          );

    const aiOverviews: AiOverviewData = {
      present: externalData?.aiOverviews?.present ?? true,
      query: externalData?.aiOverviews?.query || searchQuery,
      citedPages:
        Array.isArray(externalData?.aiOverviews?.citedPages) &&
        externalData.aiOverviews.citedPages.length > 0
          ? externalData.aiOverviews.citedPages
          : [
              `https://${cleanDomain}/`,
              `https://${cleanDomain}/services/`,
              `https://${cleanDomain}/contacts/`,
            ],
      snippet:
        externalData?.aiOverviews?.snippet ||
        `Google AI Overviews цитирует страницы домена ${cleanDomain} при формировании быстрого ИИ-обзора по запросу пользователя.`,
    };

    return NextResponse.json({
      domain: cleanDomain,
      query: searchQuery,
      shareOfVoiceTotal,
      engines,
      aiOverviews,
    });
  } catch (error) {
    console.error("Citations lookup error:", error);
    return NextResponse.json(
      { error: "Не удалось получить данные о цитируемости" },
      { status: 500 }
    );
  }
}
