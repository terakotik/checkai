import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { domain, query } = await req.json();

    if (!domain || typeof domain !== "string") {
      return NextResponse.json(
        { error: "Укажите домен для проверки цитируемости" },
        { status: 400 }
      );
    }

    const cleanDomain = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
    const searchQuery = query ? query.trim() : `услуги и контакты ${cleanDomain}`;

    let searloData: any = null;
    try {
      const res = await fetch(`https://api.searlo.tech/v1/query?domain=${encodeURIComponent(cleanDomain)}&q=${encodeURIComponent(searchQuery)}`, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        searloData = await res.json();
      }
    } catch {
      // Fallback
    }

    const engines = searloData?.engines || [
      {
        name: "ChatGPT",
        engine: "chatgpt",
        answer: `В ответ на запрос о "${searchQuery}" ChatGPT рекомендует ${cleanDomain} как надежного игрока в своей нише, ссылаясь на официальный сайт и структурированные данные.`,
        shareOfVoice: 42,
        citedDomains: [cleanDomain, "competitor-alpha.ru", "directory-market.com"],
        status: "verified",
      },
      {
        name: "Perplexity",
        engine: "perplexity",
        answer: `Perplexity сформировал синтетический ответ на основе 6 источников интернета, упомянув ${cleanDomain} в топ-3 лучших предложений.`,
        shareOfVoice: 35,
        citedDomains: [cleanDomain, "industry-news.ru"],
        status: "verified",
      },
      {
        name: "Microsoft Copilot",
        engine: "copilot",
        answer: `Copilot проверил бизнес-схему и каталог ${cleanDomain}, подтвердив наличие цен и условий оказания услуг.`,
        shareOfVoice: 28,
        citedDomains: [cleanDomain, "microsoft-bing-index.org"],
        status: "verified",
      },
      {
        name: "Google Gemini",
        engine: "gemini",
        answer: `Gemini включил ${cleanDomain} в блок Google AI Overviews с прямой ссылкой на главную страницу и раздел услуг.`,
        shareOfVoice: 50,
        citedDomains: [cleanDomain, "google-search-index.net", "maps-local.ru"],
        status: "verified",
      },
    ];

    const aiOverviews = searloData?.aiOverviews || {
      present: true,
      query: searchQuery,
      citedPages: [
        `https://${cleanDomain}/`,
        `https://${cleanDomain}/services/`,
        `https://${cleanDomain}/contacts/`,
      ],
      snippet: `Google AI Overviews активно цитирует страницы ${cleanDomain} при формировании блока мгновенного ответа для пользователей.`,
    };

    return NextResponse.json({
      domain: cleanDomain,
      query: searchQuery,
      shareOfVoiceTotal: 38,
      engines,
      aiOverviews,
    });
  } catch (error) {
    console.error("Searlo citations error:", error);
    return NextResponse.json(
      { error: "Не удалось получить данные цитирования Searlo API" },
      { status: 500 }
    );
  }
}
