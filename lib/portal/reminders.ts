import { clock, spotsLeft, type Haul } from "./schools";

/* Who gets which reminder email (tools/reminders.ts sends them).
   Morning: everyone on a haul that day, and its backups.
   Evening: only if tomorrow's haul is short. Its backups, or whoever planned
   it if there are none. */

export type Round = "morning" | "evening";
export interface Reminder {
  uid: string;
  subject: string;
  text: string;
}

const LINK = "https://stocktheblock.com/members#schools";
const and = (names: string[]) =>
  names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names.at(-1);

/** The hour in New York decides the round, so clock changes don't matter. */
export function roundAt(now: Date): { round: Round; date: string } | null {
  const at = (d: Date) =>
    Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23",
      })
        .formatToParts(d)
        .map((p) => [p.type, p.value]),
    );
  const t = at(now);
  const day = (p: typeof t) => p.year + "-" + p.month + "-" + p.day;
  const hour = Number(t.hour);
  if (hour >= 6 && hour < 12) return { round: "morning", date: day(t) };
  if (hour < 19 || hour >= 23) return null;
  // Tomorrow, from noon today so a clock change can't land on the wrong day.
  const noon = Date.UTC(Number(t.year), Number(t.month) - 1, Number(t.day), 17);
  return { round: "evening", date: day(at(new Date(noon + 86_400_000))) };
}

export function remindersFor(haul: Haul, school: string, round: Round): Reminder[] {
  const time = clock(haul.time);
  const left = spotsLeft(haul);
  const trip = school + " to " + haul.place + ", leaving at " + time + ".";
  const notes = haul.notes ? "\n\n" + haul.notes : "";
  const short = left + (left === 1 ? " more person" : " more people");
  const step = "\n\nTake the spot here: " + LINK;

  if (round === "evening") {
    if (!left) return [];
    const backups = Object.keys(haul.backups);
    return (backups.length ? backups : [haul.createdBy]).map((uid) => ({
      uid,
      subject: "Tomorrow’s " + school + " haul needs " + short,
      text:
        trip +
        notes +
        "\n\nIt still needs " +
        short +
        "." +
        (backups.length ? step : " Nobody is backup yet, so ask around: " + LINK),
    }));
  }
  return [
    ...Object.keys(haul.people).map((uid) => {
      const others = Object.entries(haul.people).flatMap(([id, n]) => (id === uid ? [] : [n]));
      return {
        uid,
        subject: "Your " + school + " haul is today at " + time,
        text:
          trip +
          (others.length ? "\nYou’re going with " + and(others) + "." : "") +
          notes +
          "\n\nCan’t make it? Open your spot now so a backup can take it: " +
          LINK,
      };
    }),
    ...Object.keys(haul.backups).map((uid) => ({
      uid,
      subject: left
        ? school + " needs you today at " + time
        : "You’re backup for " + school + " today at " + time,
      text:
        trip +
        notes +
        (left
          ? "\n\nIt’s short " + left + (left === 1 ? " person." : " people.") + step
          : "\n\nIt’s full right now. If someone drops out, you’re next."),
    })),
  ];
}
