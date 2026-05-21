import type {Metadata} from 'next';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-display' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'NexusAI — AI Signal Platform',
  description: 'Indian stock market AI analysis platform. 6 AI agents analyse NSE/BSE stocks using Trend + Momentum + Volume strategy to generate BUY/SELL/HOLD signals.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className="dark">
      <head>
        <script src="https://js.puter.com/v2/"></script>
      </head>
      <body className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans bg-zinc-950 text-zinc-50 antialiased`} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
