import { useMidslandDatumLocale } from '@/hooks/useMidslandVertaling';
import { useMidslandVertaling } from '@/hooks/useMidslandVertaling';
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { addDays, startOfWeek } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Person, PersoneelHousing } from "@/types/personeel";
import { getOverbookedDays, isActiveOn } from "@/lib/personeel-utils";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { useIsMobile } from '@/hooks/use-mobile';

interface HousingCardProps {
  housing: PersoneelHousing;
  people: Person[];
}

export function HousingCard({ housing, people }: HousingCardProps) {
  const midslandLocale = useMidslandDatumLocale();

  const mt = useMidslandVertaling();

  const isMobile = useIsMobile();
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const weekEnd = addDays(weekStart, 6);

  const currentResidents = useMemo(
    () => people.filter(p => p.housing_id === housing.id && isActiveOn(p, today)),
    [people, housing.id]
  );

  const overbooked = useMemo(
    () => getOverbookedDays(housing, people, weekStart, weekEnd),
    [housing, people, weekStart, weekEnd]
  );

  const isOverbooked = overbooked.length > 0;

  return (
    <Link to={`/personeel/wonen/${housing.id}`} className={isMobile ? 'block min-w-0 min-h-11 break-words [overflow-wrap:anywhere] [&_li]:gap-2 [&_li>span:first-child]:min-w-0 [&_li>span:first-child]:flex-1 [&_li>span:last-child]:shrink-0' : 'block'}>
      <Card
        className={`rounded-[20px] transition-all hover:shadow-md ${isOverbooked ? "border-2 border-destructive" : "border-l-[6px]"}`}
        style={!isOverbooked ? { borderLeftColor: housing.color } : undefined}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className={isMobile ? 'flex items-center gap-2 text-lg min-w-0 flex-1 [&>span]:shrink-0' : 'flex items-center gap-2 text-lg'}>
              <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: housing.color }} />
              {housing.name}
            </CardTitle>
            <Badge variant={isOverbooked ? "destructive" : "secondary"}>
              {currentResidents.length}{housing.capacity != null ? ` / ${housing.capacity}` : ""}
            </Badge>
          </div>
          {isOverbooked && (
            <div className="text-xs text-destructive font-medium mt-1">{mt("\n              Overboekt op ")}{format(overbooked[0], "d MMMM", { locale: midslandLocale })}
              {overbooked.length > 1 && ` (+${overbooked.length - 1} dag${overbooked.length > 2 ? "en" : ""})`}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {currentResidents.length === 0 ? (
            <div className="text-sm text-muted-foreground italic">{mt("Niemand op dit moment")}</div>
          ) : (
            <ul className="space-y-1">
              {currentResidents.map(r => (
                <li key={r.id} className="text-sm flex items-center justify-between">
                  <span>{r.name}</span>
                  <span className="text-xs text-muted-foreground">{mt("tot ")}{format(new Date(r.end_date), "d MMM", { locale: midslandLocale })}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
