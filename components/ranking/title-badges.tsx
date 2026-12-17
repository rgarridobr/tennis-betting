'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { UserTitle } from '@/lib/titles';

/**
 * Logos dos Grand Slams (public/images/titles/). Sem arquivo (null), o selo mostra a sigla.
 */
const GRAND_SLAM_ART: Record<string, string | null> = {
  AUSTRALIAN_OPEN: '/images/titles/australian-open.jpg',
  ROLAND_GARROS: '/images/titles/roland-garros.jpg',
  WIMBLEDON: '/images/titles/wimbledon.jpg',
  US_OPEN: '/images/titles/us-open.jpg',
};

/**
 * Logos por torneio (código do tournament_concepts), mostrados no tooltip/painel da bolinha.
 * O selo ao lado do nome continua sendo a bolinha da categoria. Torneio sem logo mostra só o nome.
 */
const TOURNAMENT_LOGO: Record<string, string> = {
  ROTTERDAM: '/images/titles/atp500/rotterdam.jpg',
  DALLAS: '/images/titles/atp500/dallas.jpg',
  DOHA: '/images/titles/atp500/doha.jpg',
  RIO_OPEN: '/images/titles/atp500/rio-open.jpg',
  ACAPULCO: '/images/titles/atp500/acapulco.jpg',
  DUBAI: '/images/titles/atp500/dubai.jpg',
  BARCELONA: '/images/titles/atp500/barcelona.jpg',
  MUNICH: '/images/titles/atp500/munich.jpg',
  HAMBURG: '/images/titles/atp500/hamburg.jpg',
  HALLE: '/images/titles/atp500/halle.jpg',
  QUEENS_CLUB: '/images/titles/atp500/queens-club.jpg',
  WASHINGTON: '/images/titles/atp500/washington.jpg',
  TOKYO: '/images/titles/atp500/tokyo.jpg',
  BEIJING: '/images/titles/atp500/beijing.jpg',
  VIENNA: '/images/titles/atp500/vienna.jpg',
  BASEL: '/images/titles/atp500/basel.jpg',
};

function TournamentLogo({ title }: { title: UserTitle }) {
  const src = title.category !== 'GRAND_SLAM' && title.concept_code ? TOURNAMENT_LOGO[title.concept_code] : null;
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" aria-hidden="true" className="h-16 w-auto max-w-[7rem] shrink-0 rounded-md bg-white object-contain" />;
}

/** Conteúdo do tooltip e do painel: logo (se houver) + nome do torneio. */
function TitleDetail({ title, text }: { title: UserTitle; text: string }) {
  return (
    <span className="flex max-w-[15rem] items-center gap-3">
      <TournamentLogo title={title} />
      <span>{text}</span>
    </span>
  );
}

const GRAND_SLAM_STYLE: Record<string, string> = {
  AUSTRALIAN_OPEN: 'bg-sky-600 text-white ring-sky-700/30',
  ROLAND_GARROS: 'bg-orange-700 text-white ring-orange-800/30',
  WIMBLEDON: 'bg-emerald-700 text-white ring-purple-700/60',
  US_OPEN: 'bg-blue-900 text-white ring-blue-950/30',
};

function useTitleLabel() {
  const t = useTranslations('titles');
  return (title: UserTitle) => {
    const kind =
      title.category === 'GRAND_SLAM' ? t(`slam.${title.title_key}.name`) : t(`category.${title.category}`);
    const name = title.tournament_year ? `${title.tournament_name} ${title.tournament_year}` : title.tournament_name;
    return {
      name,
      full: t('badgeLabel', { kind, tournament: name, position: title.final_position }),
    };
  };
}

function TennisBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      <path d="M3.2 4.3c3 2.1 3 9.3 0 11.4M16.8 4.3c-3 2.1-3 9.3 0 11.4" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function TitleMark({ title, size = 'sm' }: { title: UserTitle; size?: 'sm' | 'md' }) {
  const t = useTranslations('titles');
  const box = cn('shrink-0', size === 'md' ? 'h-8 min-w-8 text-[11px]' : 'h-5 min-w-5 text-[9px]');

  if (title.category === 'GRAND_SLAM') {
    const art = GRAND_SLAM_ART[title.title_key];
    if (art) {
      // eslint-disable-next-line @next/next/no-img-element
      return (
        <img
          src={art}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className={cn('shrink-0 rounded-sm bg-white object-contain', size === 'md' ? 'h-8 w-8' : 'h-6 w-6')}
        />
      );
    }
    return (
      <span
        aria-hidden="true"
        className={cn(
          box,
          'inline-flex items-center justify-center rounded-md px-1 font-black tracking-tight ring-1',
          GRAND_SLAM_STYLE[title.title_key] || 'bg-slate-700 text-white',
        )}
      >
        {t(`slam.${title.title_key}.short`)}
      </span>
    );
  }

  return (
    <TennisBall
      className={cn(
        'shrink-0',
        size === 'md' ? 'h-8 w-8' : 'h-5 w-5',
        title.category === 'MASTERS_1000' ? 'text-yellow-400' : 'text-orange-500',
      )}
    />
  );
}

/**
 * Detalhe que abre por:
 * - mouse: só ao passar por cima (clique não faz nada);
 * - toque (celular): ao tocar, e fecha ao tocar fora;
 * - teclado: ao focar com Tab, e fecha ao sair do foco ou com Esc.
 */
function HoverTapPopover({
  ariaLabel,
  buttonClassName,
  trigger,
  contentClassName,
  children,
}: {
  ariaLabel: string;
  buttonClassName: string;
  trigger: React.ReactNode;
  contentClassName: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const pointerType = React.useRef<string>('');
  const contentRef = React.useRef<HTMLDivElement>(null);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  };
  React.useEffect(() => cancelClose, []);

  // Rolar a página tira o selo de baixo do mouse sem disparar "pointerleave": fecha o painel.
  React.useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (contentRef.current?.contains(e.target as Node)) return; // rolagem dentro do painel
      setOpen(false);
    };
    window.addEventListener('scroll', close, { passive: true, capture: true });
    return () => window.removeEventListener('scroll', close, { capture: true });
  }, [open]);

  const onMouseEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    cancelClose();
    setOpen(true);
  };
  const onMouseLeave = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') scheduleClose();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className={buttonClassName}
          onPointerDown={(e) => {
            pointerType.current = e.pointerType;
          }}
          onPointerEnter={onMouseEnter}
          onPointerLeave={onMouseLeave}
          onFocus={(e) => {
            if (e.currentTarget.matches(':focus-visible')) setOpen(true);
          }}
          onBlur={scheduleClose}
          onClick={(e) => {
            // Só o toque abre/fecha pelo clique; mouse e teclado não alternam.
            const type = pointerType.current;
            pointerType.current = '';
            if (type !== 'touch' && type !== 'pen') e.preventDefault();
          }}
        >
          {trigger}
        </button>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        side="top"
        className={contentClassName}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
        onPointerEnter={onMouseEnter}
        onPointerLeave={onMouseLeave}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

/** Um selo: hover (mouse), toque (celular) ou foco (teclado) mostram logo + nome; leitor de tela lê o aria-label. */
function TitleBadge({ title }: { title: UserTitle }) {
  const label = useTitleLabel()(title);
  return (
    <HoverTapPopover
      ariaLabel={label.full}
      buttonClassName="inline-flex shrink-0 items-center justify-center rounded-full p-0.5 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
      trigger={<TitleMark title={title} />}
      contentClassName="w-auto max-w-[18rem] p-3 text-xs font-bold text-slate-900"
    >
      <TitleDetail title={title} text={label.name} />
    </HoverTapPopover>
  );
}

export function TitleList({ titles }: { titles: UserTitle[] }) {
  const label = useTitleLabel();
  return (
    <ul className="space-y-2">
      {titles.map((title) => {
        const l = label(title);
        return (
          <li key={title.tournament_id} className="flex items-center gap-3">
            <TitleMark title={title} size="md" />
            <span className="min-w-0 text-sm">
              <span className="block truncate font-bold text-slate-900">{l.name}</span>
              <span className="block text-xs text-slate-500">{l.full}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Selos ao lado do nome no ranking. Mostra 1 selo no celular e 3 a partir de sm;
 * o restante fica num botão "+N" que abre a lista completa.
 */
export function TitleBadges({ titles, className }: { titles: UserTitle[]; className?: string }) {
  const t = useTranslations('titles');
  if (!titles || titles.length === 0) return null;

  const MOBILE = 1;
  const DESKTOP = 3;

  const overflowButton = (hidden: number, visibility: string) =>
    hidden > 0 ? (
      <span role="listitem" className={visibility}>
        <HoverTapPopover
          ariaLabel={t('moreTitles', { count: hidden })}
          buttonClassName="inline-flex h-5 items-center rounded-full bg-slate-100 px-1.5 text-[10px] font-black text-slate-600 outline-none hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
          trigger={<>+{hidden}</>}
          contentClassName="max-h-72 w-72 overflow-y-auto p-3"
        >
          <p className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">
            {t('allTitles', { count: titles.length })}
          </p>
          <TitleList titles={titles} />
        </HoverTapPopover>
      </span>
    ) : null;

  return (
    <span
      role="list"
      aria-label={t('listLabel', { count: titles.length })}
      className={cn('flex shrink-0 items-center gap-0.5', className)}
    >
      {titles.slice(0, DESKTOP).map((title, i) => (
        <span role="listitem" key={title.tournament_id} className={i >= MOBILE ? 'hidden sm:inline-flex' : 'inline-flex'}>
          <TitleBadge title={title} />
        </span>
      ))}
      {overflowButton(titles.length - MOBILE, 'inline-flex sm:hidden')}
      {overflowButton(titles.length - DESKTOP, 'hidden sm:inline-flex')}
    </span>
  );
}
