import { DAILY_GOAL } from "@/lib/config";

export function Meter({ today, total, interviews }: { today: number; total: number; interviews: number }) {
  const pct = (Math.min(today, DAILY_GOAL) / DAILY_GOAL) * 100;
  return (
    <>
      <div className="read">
        <div><b>{today}</b><span>aplicadas hoje</span></div>
        <div><b>{total}</b><span>aplicadas no total</span></div>
        <div><b>{interviews}</b><span>entrevistas (meta 15–20)</span></div>
      </div>
      <div className="scale" role="img" aria-label={`${today} de ${DAILY_GOAL} candidaturas hoje`}>
        <div className="ruler">
          {Array.from({ length: DAILY_GOAL * 2 + 1 }, (_, i) => (
            <div key={i} className={`tick${i % 2 ? " min" : ""}`} style={{ left: `${(i / (DAILY_GOAL * 2)) * 100}%` }}>
              {i % 2 ? null : <i>{i / 2}</i>}
            </div>
          ))}
        </div>
        <div className="fill" style={{ width: `${pct}%` }} />
        <div className="ptr" style={{ left: `${pct}%` }}>
          <b style={{ transform: `translateX(-${pct}%)` }}>{today} de {DAILY_GOAL} hoje</b>
          <s />
        </div>
      </div>
    </>
  );
}
