import { IconCalendar, IconClock, IconPin } from "./icons";
import type { Session } from "@/lib/types";

/** When and where a session is: date (with conference day), time, room — each with its own icon. */
export default function SessionMeta({ session, className = "" }: { session: Session; className?: string }) {
  const items = [
    session.date && { icon: IconCalendar, text: `${session.date}`, extra: session.day ? `Day ${session.day}` : "" },
    session.time && { icon: IconClock, text: session.time, extra: "" },
    session.room && { icon: IconPin, text: session.room, extra: "" },
  ].filter(Boolean) as { icon: typeof IconClock; text: string; extra: string }[];
  if (!items.length) return null;
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted ${className}`}>
      {items.map(({ icon: Icon, text, extra }) => (
        <li key={text} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Icon width={14} height={14} className="shrink-0 text-faint" />
          <span>
            {text}
            {extra && <span className="ml-1.5 text-faint">({extra})</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
