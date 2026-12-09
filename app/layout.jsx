import { Geist, Geist_Mono, Bebas_Neue, IBM_Plex_Sans_Thai, Instrument_Serif } from 'next/font/google'
import './globals.css'
import { LanguageProvider } from '@/components/LanguageProvider'
import { ACCENT_SCRIPT } from '@/components/site/accent'
import { THEME_SCRIPT } from '@/components/site/theme'
import SiteAnalytics from '@/components/site/SiteAnalytics'

// UI and headings
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
});

// Dates, years and the name in the sidebar
const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
});

// One italic accent word per heading (Latin only; Thai falls back to IBM Plex Sans Thai)
const serif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-serif',
});

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ['latin'],
  variable: '--font-bebas',
});

// Thai glyphs for the language switch; Geist and Bebas Neue have none
const thai = IBM_Plex_Sans_Thai({
  weight: ['400', '500', '600', '700'],
  subsets: ['thai'],
  variable: '--font-thai',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://saranphattree-me.vercel.app'

// Both spellings of the name are in the title, the description and the structured data below,
// so a search for either one (Thai or English) can match this site.
const siteTitle = 'Saranphat Treepian (ศรัณย์ภัทร ตรีเพียร) · AI Engineer Portfolio'
const siteDescription =
  'Portfolio of Saranphat Treepian (ศรัณย์ภัทร ตรีเพียร, Max), Computer Engineering student at Sripatum University ' +
  'and AI Engineer: AI agents, backend and full-stack projects, experience and CV.'

// Who the site is about, in the schema.org form Google reads (https://schema.org/Person)
const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Saranphat Treepian',
  alternateName: ['ศรัณย์ภัทร ตรีเพียร', 'Max'],
  url: siteUrl,
  image: `${siteUrl}/assets/hero/dev4.png`,
  jobTitle: 'AI Engineer',
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Sripatum University' },
  address: { '@type': 'PostalAddress', addressLocality: 'Bangkok', addressCountry: 'TH' },
  sameAs: [
    'https://github.com/SaranphatTreepien',
    'https://www.linkedin.com/in/saranphat-treepien-4284402b2',
  ],
}

export const metadata = {
  title: siteTitle,
  description: siteDescription,
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: '/',
  },
  // Google Search Console ownership check (the "HTML tag" method). Keep it even after verifying:
  // Google re-checks, and removing it loses access. NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION overrides it.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || 'Gw6DXXZffPTZbg3LLCSoNXutTJF0iBeUkPSpkwprBGU',
  },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: siteUrl,
    siteName: 'Saranphat Treepian',
    type: 'website',
    locale: 'en_US',
    alternateLocale: ['th_TH'],
    images: [
      {
        url: '/assets/hero/dev4.png',
        width: 1200,
        height: 630,
        alt: 'Saranphat Portfolio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: ['/assets/hero/dev4.png'],
  },
}

const HEAD_SCRIPT = THEME_SCRIPT + ACCENT_SCRIPT

export default function RootLayout({ children }) {
  return (
    // Dark is the server default. Before the first paint the head script picks day or night from the time in Thailand
    // (or today's manual choice) and today's accent colour, so the page never flashes
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
      </head>
      <body
        className={`antialiased ${geist.variable} ${geistMono.variable} ${serif.variable} ${bebasNeue.variable} ${thai.variable}`}
        suppressHydrationWarning={true}
      >
        <LanguageProvider>{children}</LanguageProvider>
        {/* Vercel Analytics, Speed Insights and Microsoft Clarity; leaves out the admin's own browsers */}
        <SiteAnalytics />
      </body>
    </html>
  )
}