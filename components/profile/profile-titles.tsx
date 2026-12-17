'use client';

import { useTranslations } from 'next-intl';
import { Award } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TitleList } from '@/components/ranking/title-badges';
import type { UserTitle } from '@/lib/titles';

const ORDER = ['GRAND_SLAM', 'MASTERS_1000', 'ATP_500'] as const;

export function ProfileTitles({ titles }: { titles: UserTitle[] }) {
  const t = useTranslations('titles');

  return (
    <Card className="mt-4 border-0 shadow-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Award className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          {t('profileTitle')}
          {titles.length > 0 && (
            <span className="text-sm font-semibold text-slate-500">({titles.length})</span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {titles.length === 0 ? (
          <p className="text-sm text-slate-500">{t('profileEmpty')}</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {ORDER.map((category) => {
              const group = titles.filter((title) => title.category === category);
              if (group.length === 0) return null;
              return (
                <section key={category} aria-labelledby={`titles-${category}`}>
                  <h3
                    id={`titles-${category}`}
                    className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500"
                  >
                    {t(`category.${category}`)} · {group.length}
                  </h3>
                  <TitleList titles={group} />
                </section>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
