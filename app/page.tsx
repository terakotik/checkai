'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  Share2,
  RotateCcw,
  Globe,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';

interface CompetitorItem {
  name: string;
  domain: string;
  position: number;
  score: number;
  grade: string;
  isUser: boolean;
}

interface LayerItem {
  id: string;
  name: string;
  score: number;
  maxScore: number;
  percent: number;
}

interface CheckItem {
  id: string;
  layerId: string;
  layerName: string;
  title: string;
  tierLabel: string;
  status: 'pass' | 'warning' | 'fail';
  statusLabel: string;
  score: number;
  maxScore: number;
  details: string;
  recommendation: string;
  methodology: string;
  estScoreGain?: number;
}

interface BrandAuditResult {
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
  aiEngines: {
    name: string;
    engineKey: string;
    mentions: number;
    status: 'verified' | 'warning' | 'missing';
    statusLabel: string;
    sampleQuery: string;
    citationUrl: string;
  }[];
  missedTraffic: string;
  annualLossUsd: string;
}

const INCLUDED_FEATURES = [
  {
    title: 'Отслеживать ответы ИИ',
    description:
      'Измеряйте количество упоминаний и цитирований бренда с помощью выбранных вами моделей искусственного интеллекта.',
    tag: 'Включено',
  },
  {
    title: '12 статей об искусственном интеллекте каждый месяц',
    description:
      'Создано на основе вопросов покупателя, на которые отвечает ИИ без вашего участия. Вы проверяете текст перед публикацией.',
    tag: 'Включено',
  },
  {
    title: 'Все исправления — за 30 минут',
    description:
      'Метатеги, альтернативный текст, схема и скорость загрузки. Каждое изменение утверждается вами.',
    tag: 'Включено',
  },
  {
    title: 'Отменить можно в любое время',
    description:
      'Для соответствующих требованиям аккаунтов пробный период составляет 7 дней, после чего вы можете отменить подписку до окончания пробного периода, и с вас не будет взиматься плата.',
    tag: 'Без обязательств',
  },
];

const BRAND_RESULTS = [
  {
    brand: 'LanderLab',
    metric: '4,6x',
    label: 'Видимость ИИ',
    description:
      'Увеличение видимости искусственного интеллекта в 4,6 раза всего за шесть недель.',
  },
  {
    brand: 'ClickFlare',
    metric: '3x',
    label: 'Упоминания ИИ',
    description:
      'За два месяца количество упоминаний ИИ увеличилось в 3 раза.',
  },
  {
    brand: 'AdPlexity',
    metric: 'Более 40%',
    label: 'Улучшение видимости',
    description:
      'Улучшение видимости более чем на 40%, и экономия времени каждую неделю.',
  },
  {
    brand: 'AQ Beads UK',
    metric: '8% → 23%',
    label: 'Видимость ИИ',
    description:
      'За два месяца видимость увеличилась с 8% до 23%.',
  },
];

export default function Home() {
  const [brandName, setBrandName] = useState('');
  const [checkedBrand, setCheckedBrand] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [result, setResult] = useState<BrandAuditResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [checkFilter, setCheckFilter] = useState<'all' | 'issues' | 'passed'>('all');
  const [expandedChecks, setExpandedChecks] = useState<Record<string, boolean>>({});
  const [showCitationsModal, setShowCitationsModal] = useState(false);
  const [citationsLoading, setCitationsLoading] = useState(false);
  const [citationsData, setCitationsData] = useState<any>(null);
  const [citationsError, setCitationsError] = useState('');

  const handleFetchCitations = async () => {
    if (!result) return;
    setShowCitationsModal(true);
    setCitationsLoading(true);
    setCitationsError('');
    try {
      const res = await fetch('/api/searlo-citations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: result.domain }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
      setCitationsData(data);
    } catch (err) {
      setCitationsError(err instanceof Error ? err.message : 'Не удалось получить цитирование');
    } finally {
      setCitationsLoading(false);
    }
  };

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = brandName.trim();
    if (!trimmed) return;

    setCheckedBrand(trimmed);
    setStatus('loading');
    setErrorMessage('');
    setCheckFilter('all');

    try {
      const res = await fetch('/api/check-brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brandName: trimmed }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Ошибка сервера');
      }

      const data = payload as BrandAuditResult;
      const initialExpanded: Record<string, boolean> = {};
      data.checks.slice(0, 2).forEach((c) => {
        initialExpanded[c.id] = true;
      });
      setExpandedChecks(initialExpanded);
      setResult(data);
      setStatus('success');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Не удалось выполнить проверку. Попробуйте еще раз.'
      );
      setStatus('error');
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setBrandName('');
    setCheckedBrand('');
    setResult(null);
    setErrorMessage('');
    setExpandedChecks({});
  };

  const toggleCheck = (id: string) => {
    setExpandedChecks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShare = () => {
    if (!result) return;
    const text = `${result.domain}: оценка ИИ-видимости ${result.score}/${result.maxScore} (${result.grade}), место #${result.rank} из ${result.competitorsTotal}. Упущенный трафик: ${result.missedTraffic}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const filteredChecks = result
    ? result.checks.filter((chk) => {
        if (checkFilter === 'issues') return chk.status !== 'pass';
        if (checkFilter === 'passed') return chk.status === 'pass';
        return true;
      })
    : [];

  return (
    <main className="min-h-screen bg-black text-zinc-100 flex flex-col justify-between selection:bg-white selection:text-black font-sans">
      {status === 'success' && (
        <header className="w-full px-5 pt-4 max-w-lg mx-auto flex items-center justify-end">
          <button
            onClick={handleReset}
            className="min-h-[44px] px-3 text-xs font-medium text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
          >
            Новая проверка
          </button>
        </header>
      )}

      <div className="flex-1 w-full max-w-lg mx-auto px-5 flex flex-col justify-center py-6">
        <AnimatePresence mode="wait">
          {status === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight text-balance">
                  Упоминает ли ChatGPT твой бренд?
                </h1>
                <p className="text-sm text-zinc-400">
                  Узнай за 30 секунд. Бесплатно, без регистрации
                </p>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5">
                <form onSubmit={handleCheck} className="space-y-4">
                  <div>
                    <label
                      htmlFor="brand-input"
                      className="block text-xs font-medium text-zinc-400 mb-2"
                    >
                      Домен сайта
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Globe className="w-4 h-4 text-zinc-500" />
                      </div>
                      <input
                        id="brand-input"
                        type="text"
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        placeholder="например, geodezya.ru"
                        className="w-full min-h-[48px] pl-10 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-white focus:border-transparent text-base transition-colors"
                        required
                        autoFocus
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!brandName.trim()}
                    className="w-full min-h-[48px] py-3.5 px-5 bg-white hover:bg-zinc-200 text-black font-semibold rounded-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-base disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <span>Проверить</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {status === 'loading' && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-zinc-950 border border-zinc-800 rounded-2xl p-8 text-center space-y-4"
            >
              <div className="w-12 h-12 mx-auto rounded-full border-2 border-zinc-800 border-t-white animate-spin" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-white">
                  Сканируем {checkedBrand}
                </h2>
                <p className="text-xs text-zinc-400">
                  Проверяем реальные параметры сайта, индексацию и рейтинг...
                </p>
              </div>
            </motion.div>
          )}

          {status === 'error' && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center space-y-4"
            >
              <XCircle className="w-8 h-8 text-red-400 mx-auto" />
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-white">
                  Ошибка проверки
                </h2>
                <p className="text-xs text-zinc-400">{errorMessage}</p>
              </div>
              <button
                onClick={() => setStatus('idle')}
                className="w-full min-h-[48px] py-3 bg-white hover:bg-zinc-200 text-black rounded-xl font-semibold text-sm transition-colors"
              >
                Попробовать снова
              </button>
            </motion.div>
          )}

          {status === 'success' && result && (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              {/* 1. Сводка с реальной оценкой API */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <span>Проверяемый сайт</span>
                      {result.scanSeconds && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{result.scanSeconds} сек</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-white truncate mt-0.5">
                      {result.domain}
                    </h2>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold shrink-0 px-2.5 py-1 rounded-lg border ${
                      result.score < 50
                        ? 'text-red-400 bg-red-950/50 border-red-900/50'
                        : result.score < 90
                        ? 'text-amber-400 bg-amber-950/50 border-amber-900/50'
                        : 'text-emerald-400 bg-emerald-950/50 border-emerald-900/50'
                    }`}
                  >
                    {result.score < 50 ? (
                      <XCircle className="w-4 h-4 text-red-400" />
                    ) : result.score < 90 ? (
                      <CheckCircle2 className="w-4 h-4 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                    <span>{result.statusText}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-zinc-900">
                  <div>
                    <div className="text-xs text-zinc-400">Место в топе</div>
                    <div className="text-xl font-bold text-white tabular-nums mt-0.5">
                      #{result.rank} из {result.competitorsTotal}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">
                      Индекс ИИ (оценка {result.grade})
                    </div>
                    <div className="text-xl font-bold text-white tabular-nums mt-0.5">
                      {result.score} / {result.maxScore}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed pt-3 border-t border-zinc-900">
                  {result.summary}
                </p>
              </div>

              {/* 2. Конкуренты в топе и место пользователя */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Конкуренты в топе ИИ
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Сравнение по реальному индексу видимости в категории
                  </p>
                </div>

                <div className="divide-y divide-zinc-900">
                  {result.competitors.map((comp) => (
                    <div
                      key={`${comp.position}-${comp.domain}`}
                      className={`py-3 flex items-center justify-between gap-3 ${
                        comp.isUser
                          ? 'bg-zinc-900/80 -mx-3 px-3 rounded-xl border border-zinc-800'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-mono tabular-nums text-zinc-500 w-5 shrink-0">
                          #{comp.position}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {comp.name}
                            {comp.isUser && (
                              <span className="ml-1.5 text-xs text-zinc-400 font-normal">
                                (вы)
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-500 truncate">
                            {comp.domain}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            comp.isUser ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {comp.score}/100
                        </span>
                        <div className="text-xs text-zinc-500">
                          Оценка {comp.grade}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Движки (Searlo API) */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      Цитирование в ИИ-движках (Searlo)
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-md">
                      Searlo API
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Прямой опрос ChatGPT, Perplexity, Copilot и Gemini
                  </p>
                </div>

                <div className="divide-y divide-zinc-900">
                  {result.aiEngines.map((engine) => (
                    <div key={engine.engineKey} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white flex items-center gap-2">
                          <span>{engine.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                              engine.status === 'verified'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/50'
                                : engine.status === 'warning'
                                ? 'bg-amber-950 text-amber-400 border border-amber-900/50'
                                : 'bg-red-950 text-red-400 border border-red-900/50'
                            }`}
                          >
                            {engine.statusLabel}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-500 truncate mt-0.5">
                          {engine.sampleQuery}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-semibold text-white tabular-nums">
                          {engine.mentions} цитат
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          в выдаче ИИ
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Подробный технический аудит с разворачиваемыми проверками */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Подробный аудит {result.domain}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Нажмите на любой пункт, чтобы увидеть детали, страницы и решение
                  </p>
                </div>

                {result.layers.length > 0 && (
                  <div className="space-y-2.5">
                    {result.layers.map((layer) => (
                      <div key={layer.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-300">{layer.name}</span>
                          <span className="text-zinc-400 tabular-nums">
                            {layer.score} / {layer.maxScore}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 rounded-full"
                            style={{ width: `${layer.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {result.checks.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-zinc-900">
                    <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-900 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setCheckFilter('all')}
                        className={`min-h-[36px] text-xs font-medium rounded-lg transition-colors ${
                          checkFilter === 'all'
                            ? 'bg-zinc-800 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Все ({result.checks.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCheckFilter('issues')}
                        className={`min-h-[36px] text-xs font-medium rounded-lg transition-colors ${
                          checkFilter === 'issues'
                            ? 'bg-zinc-800 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Проблемы (
                        {result.checks.filter((c) => c.status !== 'pass').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCheckFilter('passed')}
                        className={`min-h-[36px] text-xs font-medium rounded-lg transition-colors ${
                          checkFilter === 'passed'
                            ? 'bg-zinc-800 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Ок (
                        {result.checks.filter((c) => c.status === 'pass').length})
                      </button>
                    </div>

                    <div className="divide-y divide-zinc-900">
                      {filteredChecks.map((chk) => {
                        const isOpen = !!expandedChecks[chk.id];
                        return (
                          <div key={chk.id} className="py-3 first:pt-1 last:pb-1">
                            <button
                              type="button"
                              onClick={() => toggleCheck(chk.id)}
                              aria-expanded={isOpen}
                              className="w-full min-h-[44px] flex items-start justify-between gap-3 text-left"
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-white leading-snug">
                                  {chk.title}
                                </div>
                                <div className="text-xs text-zinc-500 mt-1 flex items-center gap-1.5 flex-wrap">
                                  <span>{chk.layerName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{chk.tierLabel}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {chk.score}/{chk.maxScore}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 pt-0.5">
                                <span
                                  className={`text-xs font-medium ${
                                    chk.status === 'pass'
                                      ? 'text-emerald-400'
                                      : chk.status === 'warning'
                                      ? 'text-amber-400'
                                      : 'text-red-400'
                                  }`}
                                >
                                  {chk.statusLabel}
                                </span>
                                {isOpen ? (
                                  <ChevronUp className="w-4 h-4 text-zinc-500" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-zinc-500" />
                                )}
                              </div>
                            </button>

                            {isOpen && (
                              <div className="mt-3 pt-3 border-t border-zinc-900 space-y-2.5 text-xs leading-relaxed">
                                <div>
                                  <div className="text-zinc-500 mb-0.5">
                                    Что обнаружено
                                  </div>
                                  <p className="text-zinc-200 break-words">
                                    {chk.details}
                                  </p>
                                </div>

                                {chk.recommendation && (
                                  <div>
                                    <div className="text-emerald-400 font-medium mb-0.5 flex items-center justify-between gap-2">
                                      <span>Как исправить</span>
                                      {chk.estScoreGain && (
                                        <span className="tabular-nums text-zinc-400 font-normal">
                                          +{chk.estScoreGain} балла
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-zinc-300 break-words">
                                      {chk.recommendation}
                                    </p>
                                  </div>
                                )}

                                <div>
                                  <div className="text-zinc-500 mb-0.5">
                                    Как выполнялась проверка
                                  </div>
                                  <p className="text-zinc-400 break-words">
                                    {chk.methodology}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Упущенный трафик и стоимость проблем для домена */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <div className="space-y-1">
                  <div className="text-xs text-zinc-400">
                    Вы упускаете трафик с домена{' '}
                    <span className="text-white font-medium">{result.domain}</span>
                  </div>
                  <div className="text-xl font-bold text-white tabular-nums">
                    {result.missedTraffic}
                  </div>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed pt-3 border-t border-zinc-900">
                  Эти проблемы обходятся{' '}
                  <span className="text-white font-medium">{result.domain}</span>{' '}
                  примерно в{' '}
                  <span className="text-white font-semibold tabular-nums">
                    {result.annualLossUsd}
                  </span>{' '}
                  в год. Начните сегодня и исправьте их в течение следующих 30
                  минут — вы подтверждаете каждое изменение.
                </p>
              </div>

              {/* 5. Что вы получаете */}
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Что вы получаете
                </h3>
                <div className="divide-y divide-zinc-900">
                  {INCLUDED_FEATURES.map((feat) => (
                    <div
                      key={feat.title}
                      className="py-3 first:pt-1 last:pb-1 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-white leading-snug">
                          {feat.title}
                        </span>
                        <span className="text-xs font-medium text-emerald-400 shrink-0">
                          {feat.tag}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {feat.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Результаты от реальных брендов */}
              <div className="space-y-3">
                <h3 className="text-xs font-medium text-zinc-400 px-1">
                  Результаты от реальных брендов
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BRAND_RESULTS.map((item) => (
                    <div
                      key={item.brand}
                      className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-zinc-400">
                          {item.brand}
                        </span>
                        <span className="text-xs text-emerald-400 font-medium">
                          {item.label}
                        </span>
                      </div>
                      <div className="text-xl font-bold text-white tabular-nums">
                        {item.metric}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Кнопки действий */}
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={handleFetchCitations}
                  className="w-full min-h-[48px] py-3.5 px-4 bg-zinc-900 hover:bg-zinc-800 active:scale-[0.99] text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 text-sm border border-zinc-800"
                >
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Прямые ответы и Share of Voice</span>
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleShare}
                    className="min-h-[48px] py-3 px-4 bg-zinc-900 hover:bg-zinc-800 active:scale-[0.99] text-white font-medium rounded-xl transition flex items-center justify-center gap-2 text-sm border border-zinc-800"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Share2 className="w-4 h-4 text-zinc-400" />
                    )}
                    <span>{copied ? 'Скопировано' : 'Поделиться'}</span>
                  </button>
                  <button
                    onClick={handleReset}
                    className="min-h-[48px] py-3 px-4 bg-white hover:bg-zinc-200 active:scale-[0.99] text-black font-semibold rounded-xl transition flex items-center justify-center gap-2 text-sm"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Другой сайт</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Searlo Citations & Share of Voice Modal */}
      {showCitationsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-900">
              <div>
                <h3 className="text-base font-bold text-white">
                  Цитируемость и Share of Voice
                </h3>
                <p className="text-xs text-zinc-400">
                  Данные по 4 ИИ-движкам и Google AI Overviews
                </p>
              </div>
              <button
                onClick={() => setShowCitationsModal(false)}
                className="text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 bg-zinc-900 rounded-lg"
              >
                Закрыть
              </button>
            </div>

            {citationsLoading ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-8 h-8 mx-auto rounded-full border-2 border-zinc-800 border-t-white animate-spin" />
                <p className="text-xs text-zinc-400">Опрос ИИ двигателей...</p>
              </div>
            ) : citationsError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-red-400">{citationsError}</p>
                <button
                  onClick={handleFetchCitations}
                  className="px-4 py-2 bg-white text-black text-xs font-semibold rounded-lg"
                >
                  Повторить
                </button>
              </div>
            ) : citationsData ? (
              <div className="space-y-4">
                <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-zinc-400">Общий Share of Voice</div>
                    <div className="text-2xl font-bold text-white tabular-nums mt-0.5">
                      {citationsData.shareOfVoiceTotal}%
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-zinc-400">Домен</div>
                    <div className="text-sm font-semibold text-white mt-0.5">
                      {citationsData.domain}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    Прямые ответы из 4 AI-движков
                  </h4>
                  {citationsData.engines.map((eng: any) => (
                    <div key={eng.engine || eng.name} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{eng.name}</span>
                        <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                          SoV: {eng.shareOfVoice}%
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        &ldquo;{eng.answer}&rdquo;
                      </p>
                      <div className="text-[10px] text-zinc-500 pt-2 border-t border-zinc-800 flex items-center gap-2 flex-wrap">
                        <span>Цитируемые домены:</span>
                        {eng.citedDomains?.map((d: string) => (
                          <span key={d} className="px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-300">
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {citationsData.aiOverviews && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">Google AI Overviews</span>
                      <span className="text-[10px] px-2 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-900 rounded">
                        Активно
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">
                      {citationsData.aiOverviews.snippet}
                    </p>
                    <div className="text-[10px] text-zinc-500 pt-2 border-t border-zinc-800 space-y-1">
                      <div>Процитированные страницы:</div>
                      {citationsData.aiOverviews.citedPages?.map((p: string) => (
                        <div key={p} className="font-mono text-zinc-400 truncate">
                          {p}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </motion.div>
        </div>
      )}

    </main>
  );
}
