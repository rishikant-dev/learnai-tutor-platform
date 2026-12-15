import { Shield, FileCheck2, Sparkles, Lock, Scale } from 'lucide-react';
import { GlassCard, Badge, PageTransition } from '../../components/ui/GlassUI';
import { AccordionApp } from '../../components/card-split-accordian';

const sections = [
  {
    id: 'purpose',
    title: '1. Platform Purpose & Educational Scope',
    icon: <Sparkles className="w-4 h-4 text-[#e1b3aa] shrink-0" />,
    content:
      'Learn AI provides AI-assisted tutoring, structured course generation, book reading tools, quizzes, flashcards, and progress analytics for educational purposes. University curriculum alignment scores are informational benchmarks comparing topic coverage against publicly listed syllabi.',
  },
  {
    id: 'copyright',
    title: '2. User-Uploaded Content & Copyright Responsibility',
    icon: <FileCheck2 className="w-4 h-4 text-[#c7cece] shrink-0" />,
    content:
      'You retain full ownership of all PDFs, notes, and books you upload. You confirm that you hold the legal right or license to upload personal study materials. Online books downloaded through our Library module come solely from open-access repositories such as Project Gutenberg and Open Library.',
  },
  {
    id: 'citations',
    title: '3. Source Transparency & Citation Policy',
    icon: <Shield className="w-4 h-4 text-emerald-300 shrink-0" />,
    content:
      'Our AI Tutor prioritizes your uploaded documents and cites exact file titles and page numbers whenever matching content is found. When a topic is absent from your files, the Tutor performs grounded online search and surfaces valid source URLs so you can verify claims independently.',
  },
  {
    id: 'security',
    title: '4. Security, Sessions & Data Protection',
    icon: <Lock className="w-4 h-4 text-[#fa4f43] shrink-0" />,
    content:
      'Accounts are secured via Clerk authentication, CSRF origin validation, rate limiting, and per-user PostgreSQL isolation. You may delete your account and uploaded files at any time from your Profile settings.',
  },
  {
    id: 'acceptable-use',
    title: '5. Acceptable Use',
    icon: <Scale className="w-4 h-4 text-[#e1b3aa] shrink-0" />,
    content:
      'Users may not attempt unauthorized scraping, URL parameter tampering, automated abuse of AI rate limits, uploading malicious binaries disguised as documents, or bypassing access controls.',
  },
];

export function TermsPage() {
  return (
    <PageTransition className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <Badge tone="indigo">Legal &amp; Transparency</Badge>
        <h1 className="text-3xl sm:text-5xl font-display font-light text-[#fcfcfa]">Terms &amp; Conditions</h1>
        <p className="exuvia-label text-[#c5b9b8]">LAST UPDATED · DECEMBER 2026</p>
      </div>

      <GlassCard className="p-6 sm:p-8">
        <AccordionApp items={sections} defaultOpenId="purpose" />
      </GlassCard>
    </PageTransition>
  );
}
