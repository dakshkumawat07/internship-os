import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, FolderGit2, Layers, Trophy } from 'lucide-react';
import { CANONICAL_ROLES_MVP1 } from '@internship-os/config';
import { MarketingFooter, TopNav } from '../components/layout/Layout';
import { Seal2D } from '../components/seal/Seal2D';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { ScrollReveal } from '../components/ui/ScrollReveal';
import { SideRailMarker } from '../components/ui/SideRailMarker';

const LANDING_SECTIONS = [
  { id: 'hero', label: 'Overview' },
  { id: 'difference', label: 'Difference' },
  { id: 'process', label: 'How it works' },
  { id: 'roles', label: 'Roles' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'trust', label: 'Trust' },
] as const;

const LazySeal3D = React.lazy(() => import('../components/seal/Seal3D'));

function canUseWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }
  if (window.innerWidth < 640) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

const STEPS = [
  {
    step: '01',
    title: 'Claim a target role',
    body: 'Choose Software Engineer, Backend Developer, Frontend Developer, or Data Analyst Intern to load its locked mvp-1 skill weights.',
  },
  {
    step: '02',
    title: 'Submit factual evidence',
    body: 'Log projects, repositories, hackathons, and certificates with structured facts rather than self-entered numeric scores.',
  },
  {
    step: '03',
    title: 'Run deterministic assessment',
    body: 'The pure readiness engine consolidates duplicate artifacts, applies recency decay, bounds certificates, and checks the CORE gate.',
  },
  {
    step: '04',
    title: 'Prioritize skill gaps',
    body: 'See the exact skills holding back your readiness tier, weighted by role importance and CORE gate overrides.',
  },
  {
    step: '05',
    title: 'Act and reassess',
    body: 'Complete concrete action items, add stronger evidence, and run a new snapshot while keeping every past assessment immutable.',
  },
];

const EVIDENCE_TYPES = [
  {
    icon: Layers,
    title: 'Projects',
    body: 'Full applications or scoped modules backed by deployment links, documentation, and structured rubric answers.',
  },
  {
    icon: FolderGit2,
    title: 'GitHub repositories',
    body: 'Canonicalized deterministically by URL so mirrors and later versions corroborate confidence without double-counting.',
  },
  {
    icon: Trophy,
    title: 'Hackathons',
    body: 'Team competition builds that explicitly record your individual engineering contribution instead of event prestige.',
  },
  {
    icon: Award,
    title: 'Certificates and coursework',
    body: 'Learning evidence capped at 40 standalone and 5 alongside practical work, keeping demonstrated depth primary.',
  },
];

export function LandingPage() {
  const heroRef = useRef<HTMLElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [enable3D, setEnable3D] = useState(false);

  useEffect(() => {
    setEnable3D(canUseWebGL());
  }, []);

  useEffect(() => {
    if (!enable3D) return;
    const onScroll = () => {
      const hero = heroRef.current;
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      const total = Math.max(rect.height, 1);
      const raw = Math.min(1, Math.max(0, -rect.top / (total * 0.75)));
      setScrollProgress(raw);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [enable3D]);

  return (
    <div className="min-h-screen ios-glass-ambient text-ink-primary">
      <TopNav variant="dark" />
      <SideRailMarker sections={LANDING_SECTIONS} />

      {/* Deliberate dark moment: Hero with liquid glass & scroll-driven verification seal */}
      <section id="hero" ref={heroRef} className="ios-glass-ambient-dark text-ink-on-dark overflow-hidden">
        <div className="mx-auto grid max-w-container items-center gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-24 lg:px-16">
          <ScrollReveal side="left" className="md:col-span-7">
            <h1 className="font-display text-3xl font-semibold tracking-[-0.01em] text-ink-on-dark sm:text-4xl lg:text-5xl">
              A claimed skill is not the same as demonstrated skill.
            </h1>
            <p className="mt-6 max-w-narrow font-body text-md text-ink-on-dark-muted">
              InternshipOS helps college students measure internship readiness from real work,
              pinpoint the exact CORE gaps holding them back, and follow a prioritized plan backed
              by a deterministic, auditable scoring engine.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/demo">
                <Button variant="accent" size="lg">
                  Explore recruiter demo
                </Button>
              </Link>
              <Link to="/signup">
                <Button
                  variant="secondary"
                  size="lg"
                  className="border-ink-on-dark-muted text-ink-on-dark hover:bg-primary"
                >
                  Start assessment
                </Button>
              </Link>
            </div>
            <div className="ios-brass-rule mt-10 h-px w-24" aria-hidden="true" />
            <p className="mt-4 text-xs font-ui text-ink-on-dark-muted">
              Zero black-box grading. Pure TypeScript scoring engine. Immutable assessment history.
            </p>
          </ScrollReveal>

          <ScrollReveal side="right" delayMs={120} className="flex flex-col items-center justify-center md:col-span-5">
            <div
              className="ios-liquid-glass-dark ios-liquid-sheen rounded-lg p-6 sm:p-8 flex flex-col items-center"
              style={{
                transform: `translate3d(0, ${Math.round(scrollProgress * -22)}px, 0)`,
                transition: 'transform 120ms linear',
              }}
            >
              {enable3D ? (
                <Suspense fallback={<Seal2D score={84} size={280} dark />}>
                  <LazySeal3D scrollProgress={scrollProgress} />
                </Suspense>
              ) : (
                <Seal2D score={84} size={260} dark label="InternshipOS verification seal illustration" />
              )}
              <p className="mt-2 ios-numeric text-xs text-ink-on-dark-muted">
                Evidence Aggregation v1
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Claim vs Evidence differentiator */}
      <section id="difference" className="ios-below-fold mx-auto max-w-container px-5 py-16 sm:px-8 md:py-24 lg:px-16">
        <div className="grid gap-8 md:grid-cols-2">
          <ScrollReveal side="left">
            <Panel variant="glass" sheen className="h-full p-6 sm:p-8">
              <h2 className="font-display text-2xl font-medium text-ink-secondary">
                What resumes claim
              </h2>
              <p className="mt-4 font-body text-base text-ink-secondary">
                Checklists of buzzwords, inflated repository counts, and standalone certificates that
                never distinguish a copied tutorial from a deployed, tested system you actually built.
              </p>
            </Panel>
          </ScrollReveal>

          <ScrollReveal side="right" delayMs={120}>
            <Panel variant="glass" sheen className="h-full p-6 sm:p-8 border-l-2 border-l-accent">
              <h2 className="font-display text-2xl font-medium text-ink-primary">
                What InternshipOS measures
              </h2>
              <p className="mt-4 font-body text-base text-ink-primary">
                Structured factual rubric answers scored deterministically using{' '}
                <span className="ios-numeric text-sm">(0.6 x Depth + 0.4 x Quality) x Recency</span>.
                Duplicate links consolidate into one artifact, and certificates remain capped so
                practical engineering always leads.
              </p>
            </Panel>
          </ScrollReveal>
        </div>
      </section>

      {/* How it works sequence (alternating left/right reveals) */}
      <section id="process" className="ios-below-fold border-y border-border-default bg-surface/75 py-16 md:py-24 ios-paper-grain">
        <div className="mx-auto max-w-container px-5 sm:px-8 lg:px-16">
          <ScrollReveal side="left">
            <h2 className="font-display text-3xl font-medium text-ink-primary">How it works</h2>
            <p className="mt-3 max-w-narrow font-body text-base text-ink-secondary">
              Every readiness run follows a transparent, reproducible pipeline from raw student work
              to concrete next steps.
            </p>
          </ScrollReveal>

          <ol className="mt-10 divide-y divide-border-default border-t border-border-default">
            {STEPS.map((item, idx) => (
              <li key={item.step}>
                <ScrollReveal
                  side={idx % 2 === 0 ? 'left' : 'right'}
                  delayMs={idx * 70}
                  className="grid gap-3 py-6 md:grid-cols-12 md:items-baseline md:gap-6"
                >
                  <span className="ios-numeric text-sm text-accent md:col-span-1">{item.step}</span>
                  <h3 className="font-display text-xl font-medium text-ink-primary md:col-span-4">
                    {item.title}
                  </h3>
                  <p className="font-body text-base text-ink-secondary md:col-span-7">{item.body}</p>
                </ScrollReveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Role coverage (4 locked MVP roles — left column from left, right column from right) */}
      <section id="roles" className="ios-below-fold mx-auto max-w-container px-5 py-16 sm:px-8 md:py-24 lg:px-16">
        <ScrollReveal side="up" className="max-w-narrow">
          <h2 className="font-display text-3xl font-medium text-ink-primary">
            Target role coverage
          </h2>
          <p className="mt-3 font-body text-base text-ink-secondary">
            Four locked <span className="ios-numeric text-sm">mvp-1</span> internship frameworks.
            Each role assigns explicit weights from CORE (4) to Optional (1), with a mandatory CORE
            readiness gate at 40.
          </p>
        </ScrollReveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {CANONICAL_ROLES_MVP1.map((role, idx) => (
            <ScrollReveal
              key={role.slug}
              side={idx % 2 === 0 ? 'left' : 'right'}
              delayMs={idx * 90}
            >
              <Panel variant="glass" sheen className="h-full p-6">
                <h3 className="font-display text-xl font-medium text-ink-primary">{role.name}</h3>
                <p className="mt-2 font-body text-sm text-ink-secondary">{role.description}</p>
                <dl className="mt-4 divide-y divide-border-default border-t border-border-default text-sm">
                  {role.skills.map((sk) => (
                    <div key={sk.slug} className="flex items-center justify-between py-2">
                      <dt className="font-ui text-ink-primary">{sk.name}</dt>
                      <dd className="ios-numeric text-xs text-ink-secondary">
                        {sk.importance} ({sk.weight})
                      </dd>
                    </div>
                  ))}
                </dl>
              </Panel>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Evidence types */}
      <section id="evidence" className="ios-below-fold border-t border-border-default bg-surface/75 py-16 md:py-24 ios-paper-grain">
        <div className="mx-auto max-w-container px-5 sm:px-8 lg:px-16">
          <ScrollReveal side="left">
            <h2 className="font-display text-3xl font-medium text-ink-primary">Evidence types</h2>
          </ScrollReveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {EVIDENCE_TYPES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.title} side="scale" delayMs={idx * 80}>
                  <div className="ios-liquid-glass ios-liquid-sheen h-full rounded-md p-5">
                    <Icon className="h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden="true" />
                    <h3 className="mt-4 font-display text-lg font-medium text-ink-primary">
                      {item.title}
                    </h3>
                    <p className="mt-2 font-body text-sm text-ink-secondary">{item.body}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust statement & final CTA */}
      <section id="trust" className="ios-below-fold mx-auto max-w-container px-5 py-16 sm:px-8 md:py-24 lg:px-16">
        <ScrollReveal side="scale" className="mx-auto max-w-narrow">
          <Panel variant="glass" sheen className="p-8 sm:p-12 text-center">
            <div className="ios-brass-rule mx-auto mb-8 h-px w-20" aria-hidden="true" />
            <h2 className="font-display text-3xl font-medium text-ink-primary">
              Designed for honesty and reproducibility
            </h2>
            <p className="mt-4 font-body text-base text-ink-secondary">
              A readiness score is an evidence-based estimate for self-improvement, never a claim of
              objectively measuring a student's true potential. Every calculation can be inspected down
              to the contributing evidence, configuration version, and framework version.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/signup">
                <Button variant="primary" size="lg">
                  Create free account
                </Button>
              </Link>
              <Link to="/demo">
                <Button variant="secondary" size="lg">
                  Inspect live demo
                </Button>
              </Link>
            </div>
          </Panel>
        </ScrollReveal>
      </section>

      <MarketingFooter />
    </div>
  );
}
