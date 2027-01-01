import type { HeatmapPoint } from '../types/domain';

function intensityClass(count: number): string {
  // Exact neutral-to-gold heatmap ramps:
  // Dark:  #1B1B1D -> #655332 -> #B89B5E -> #D6B875
  // Light: #ECE8DF -> #D8C69C -> #A88743 -> #80652E
  if (count <= 0) {
    return 'bg-[#ECE8DF] border-[#DDD6C8] dark:bg-[#1B1B1D] dark:border-[#292824]';
  }
  if (count === 1) {
    return 'bg-[#D8C69C] border-[#C9BFA9] dark:bg-[#655332] dark:border-[#856E42]';
  }
  if (count === 2 || count === 3) {
    return 'bg-[#A88743] border-[#80652E] dark:bg-[#B89B5E] dark:border-[#D6B875]';
  }
  return 'bg-[#80652E] border-[#614C22] dark:bg-[#D6B875] dark:border-[#F0D99A]';
}

export function ActivityHeatmap({ points }: { points: HeatmapPoint[] }) {
  const byDate = new Map(points.map((p) => [p.date, p.accepted]));
  const totalSubs = points.reduce((acc, p) => acc + p.submissions, 0);
  const activeDays = points.filter((p) => p.submissions > 0).length;
  const today = new Date();
  const days: Array<{ date: string; count: number }> = [];

  for (let i = 181; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, count: byDate.get(iso) ?? 0 });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-mutedGrey">
        <span>ACTIVE DAYS: <strong className="text-softWhite">{activeDays}</strong></span>
        <span>SUBMISSIONS: <strong className="text-cerulean-electric">{totalSubs}</strong></span>
      </div>
      <div className="flex flex-wrap gap-1 overflow-x-auto pb-1">
        {days.map((day) => (
          <div
            key={day.date}
            title={`${day.date}: ${day.count} accepted`}
            className={`h-3 w-3 rounded-[2px] border transition-transform hover:scale-125 ${intensityClass(day.count)}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-mutedGrey">
        <span>180-Day UTC Activity</span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          {[0, 1, 2, 4].map((lvl) => (
            <span key={lvl} className={`h-2.5 w-2.5 rounded-[2px] border ${intensityClass(lvl)}`} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
