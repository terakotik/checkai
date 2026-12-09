import type {Metadata} from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'Упоминает ли ChatGPT твой бренд? — AI Brand Checker',
  description: 'Узнай за 30 секунд упоминаемость твоего бренда в ChatGPT, Claude и Perplexity. Бесплатно, без регистрации.',
  openGraph: {
    title: 'Упоминает ли ChatGPT твой бренд? — AI Brand Checker',
    description: 'Узнай за 30 секунд упоминаемость твоего бренда в ChatGPT, Claude и Perplexity.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Упоминает ли ChatGPT твой бренд? — AI Brand Checker',
    description: 'Узнай за 30 секунд упоминаемость твоего бренда в ChatGPT, Claude и Perplexity.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="ru">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
