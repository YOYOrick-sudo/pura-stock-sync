import { useMidslandTaal, useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { Calendar, ExternalLink } from 'lucide-react';
import { PolarKPICard } from '@/components/polar';
import {
  useNextEvent,
  useSecondNextEvent,
  useUpcomingEventsCount,
  getDaysUntil,
  formatEventDate,
} from '@/hooks/useTerschellingEvents';

const VVV_URL = 'https://www.vvvterschelling.nl/evenementen/';

export function TerschellingEventsCard() {
  const mt = useMidslandVertaling();
  const taal = useMidslandTaal();
  const eventDatum = (datum: string) => taal === 'nl' ? formatEventDate(datum) : new Intl.DateTimeFormat(taal, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' }).format(new Date(datum));

  const next = useNextEvent();
  const second = useSecondNextEvent();
  const upcomingCount = useUpcomingEventsCount();

  if (!next) {
    return (
      <div
        onClick={() => window.open(VVV_URL, '_blank', 'noopener,noreferrer')}
        className="cursor-pointer"
        style={{ borderRadius: '20px' }}
      >
        <PolarKPICard
          compact
          title={mt("VVV Event kalender")}
          value="—"
          contentText={{
            primary: mt('Geen aankomende events'),
            secondary: mt('Bekijk vvvterschelling.nl'),
          }}
          statusColor={{
            bg: 'transparent',
            icon: <Calendar size={16} className="text-primary" />,
          }}
        />
      </div>
    );
  }

  const days = getDaysUntil(next.startDate);
  const dateLabel = eventDatum(next.startDate);

  let dayBadge: string;
  if (days === 0) dayBadge = mt('Vandaag');
  else if (days === 1) dayBadge = mt('Morgen');
  else if (days < 0) dayBadge = mt('Loopt nu');
  else dayBadge = `${mt('Nog')} ${days} ${mt('dagen')}`;

  return (
    <div
      onClick={() => window.open(VVV_URL, '_blank', 'noopener,noreferrer')}
      className="cursor-pointer group relative h-full"
      style={{ borderRadius: '20px' }}
      title={`Bekijk alle ${upcomingCount} aankomende evenementen`}
    >
      <div
        className="bg-card border border-border/60 rounded-[20px] p-6 flex flex-col gap-2 h-full min-h-[140px]"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="text-[11px] font-medium text-foreground/45 flex items-center gap-1.5">
          <Calendar size={16} className="text-primary" />{mt("\n          VVV Event kalender\n        ")}</div>
        <div className="text-[18px] font-semibold text-foreground tracking-tight leading-tight mt-1">
          {next.name}
        </div>
        <div className="text-[13px] font-medium text-foreground mt-auto">
          {dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}
        </div>
        <div className="text-xs text-muted-foreground">
          {dayBadge}
          {upcomingCount > (second ? 2 : 1) && ` · +${upcomingCount - (second ? 2 : 1)} ${mt('meer')}`}
        </div>
        {second && (
          <div className="mt-2 pt-2 border-t border-border/60 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/80">{mt("Daarna:")}</span>{' '}
            {second.name} · {eventDatum(second.startDate)}
          </div>
        )}
      </div>
      <ExternalLink
        size={14}
        className="absolute top-4 right-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
      />
    </div>
  );
}
