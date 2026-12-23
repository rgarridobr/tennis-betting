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
  // Emblema vetorial da loja oficial de Wimbledon, recortado do logotipo da loja.
  WIMBLEDON: '/images/titles/wimbledon.svg',
  US_OPEN: '/images/titles/us-open.jpg',
};

// Compensam as margens dos arquivos para manter os selos com o mesmo tamanho visual.
const GRAND_SLAM_ART_SCALE: Record<string, string> = {
  ROLAND_GARROS: 'scale-[1.22]',
};

const TENNIS_BALL_ART = {
  MASTERS_1000: '/images/titles/masters-1000-ball.png',
  ATP_500: '/images/titles/atp-500-ball.png',
} as const;

/**
 * Logos por torneio (código do tournament_concepts), mostrados no tooltip/painel da bolinha.
 * O selo ao lado do nome continua sendo a bolinha da categoria.
 */
const TOURNAMENT_LOGO: Record<string, string> = {
  INDIAN_WELLS: '/images/titles/masters1000/indian-wells.png',
  MIAMI_OPEN: '/images/titles/masters1000/miami.png',
  MONTE_CARLO: '/images/titles/masters1000/monte-carlo.png',
  MADRID_OPEN: '/images/titles/masters1000/madrid.png',
  ROME_MASTERS: '/images/titles/masters1000/rome.png',
  CANADA_MASTERS: '/images/titles/masters1000/canada.png',
  CINCINNATI_MASTERS: '/images/titles/masters1000/cincinnati.png',
  SHANGHAI_MASTERS: '/images/titles/masters1000/shanghai.png',
  PARIS_MASTERS: '/images/titles/masters1000/paris-rolex.png',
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
  WASHINGTON: '/images/titles/atp500/washington.png',
  TOKYO: '/images/titles/atp500/tokyo.jpg',
  BEIJING: '/images/titles/atp500/beijing.jpg',
  VIENNA: '/images/titles/atp500/vienna.jpg',
  BASEL: '/images/titles/atp500/basel.jpg',
};

function GrandSlamArt({ titleKey, className }: { titleKey: string; className: string }) {
  const src = GRAND_SLAM_ART[titleKey];
  if (!src) return null;
  return (
    <span aria-hidden="true" className={cn('inline-block shrink-0 overflow-hidden rounded-full', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" className={cn('h-full w-full object-cover', GRAND_SLAM_ART_SCALE[titleKey])} />
    </span>
  );
}

function TournamentLogo({ title, compact = false }: { title: UserTitle; compact?: boolean }) {
  const src = title.category !== 'GRAND_SLAM' && title.concept_code ? TOURNAMENT_LOGO[title.concept_code] : null;
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      className={cn(
        'h-auto w-auto shrink-0 rounded-xl object-contain',
        compact ? 'max-h-14 max-w-20' : 'max-h-20 max-w-32',
      )}
    />
  );
}

function hasTitleArtwork(title: UserTitle) {
  return title.category === 'GRAND_SLAM'
    ? Boolean(GRAND_SLAM_ART[title.title_key])
    : Boolean(title.concept_code && TOURNAMENT_LOGO[title.concept_code]);
}

function TitleArtwork({ title, compact = false }: { title: UserTitle; compact?: boolean }) {
  if (title.category === 'GRAND_SLAM') {
    return <GrandSlamArt titleKey={title.title_key} className={compact ? 'h-14 w-14' : 'h-28 w-28'} />;
  }
  return <TournamentLogo title={title} compact={compact} />;
}

/** O nome acessível identifica o torneio; a imagem e o ano aparecem no painel. */
function TitleDetail({ title, text }: { title: UserTitle; text: string }) {
  if (!hasTitleArtwork(title)) {
    return <span>{text}</span>;
  }
  return (
    <span className="flex max-w-[15rem] flex-col items-center gap-2 text-center">
      <TitleArtwork title={title} />
      <span className="sr-only">{title.tournament_name}</span>
      <span>{title.tournament_year ?? title.tournament_name}</span>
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

function TitleMark({ title, size = 'sm' }: { title: UserTitle; size?: 'sm' | 'md' }) {
  const t = useTranslations('titles');
  const box = cn('shrink-0', size === 'md' ? 'h-8 min-w-8 text-[11px]' : 'h-5 min-w-5 text-[9px]');
  const imageSize = 'h-8 w-8';

  if (title.category === 'GRAND_SLAM') {
    const art = GRAND_SLAM_ART[title.title_key];
    if (art) {
      return <GrandSlamArt titleKey={title.title_key} className="h-8 w-8" />;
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
    // O fundo claro se mistura à superfície sem encobrir os detalhes da bola.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={TENNIS_BALL_ART[title.category === 'MASTERS_1000' ? 'MASTERS_1000' : 'ATP_500']}
      alt=""
      aria-hidden="true"
      loading="lazy"
      className={cn('shrink-0 object-contain mix-blend-multiply', imageSize)}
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
        const hasArtwork = hasTitleArtwork(title);
        return (
          <li key={title.tournament_id} className="flex items-center gap-3">
            <span className="flex h-14 w-20 shrink-0 items-center justify-center">
              {hasArtwork ? <TitleArtwork title={title} compact /> : <TitleMark title={title} size="md" />}
            </span>
            <span className="min-w-0 text-sm font-bold text-slate-900">
              {hasArtwork && title.tournament_year != null ? (
                <>
                  <span className="sr-only">{l.full}</span>
                  <span aria-hidden="true">{title.tournament_year}</span>
                </>
              ) : (
                <span>{l.name}</span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Selos ao lado do nome no ranking. Mostra 2 selos no celular e 3 a partir de sm;
 * o restante fica num botão "+N" que abre a lista completa.
 */
export function TitleBadges({ titles, className }: { titles: UserTitle[]; className?: string }) {
  const t = useTranslations('titles');
  if (!titles || titles.length === 0) return null;

  const MOBILE = 2;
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
