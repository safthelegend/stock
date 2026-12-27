"use client";

import {
  dropoffs,
  schools,
  today,
  type ComboOption,
  type DeliveryData,
  type Item,
  type Status,
} from "@/lib/portal/deliveries";
import {
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import Combo, { type ComboHandle } from "./Combo";
import { CopyButton, PortalIcon } from "./ui";

/* ---------- the delivery fields (portal.js buildFields) ----------
   The same inputs in two places: the member's new-delivery form and the
   admin's edit form. The ref handle's read() returns a clean object or
   throws an Error whose message is shown to the user. The limits match the
   Firestore rules; if you change one, change the other.

   The box ID is never typed: a new delivery brings one from newBoxId(), and
   an existing one keeps the one it has. The school and the drop-off can only
   be picked from the partner lists. A delivery saved before those lists
   existed keeps what was typed until someone picks a partner.
   Initial values are read once (remount with a new key to start over). */

export interface FieldsHandle {
  read(): DeliveryData;
  /** whether anything has been filled in that starting over would lose */
  started(): boolean;
}

type FieldName = "date" | "from" | "to" | "items" | "weight";

export interface FieldValues {
  boxId?: string;
  status?: Status;
  date?: string;
  weightLbs?: number;
  notes?: string;
  crew?: string;
  fromSchool?: string;
  toSite?: string;
  items?: Item[];
}

let rowSeq = 0;
interface Row {
  key: number;
  name: string;
  qty: string;
}
const newRow = (it?: Partial<Item>): Row => ({
  key: ++rowSeq,
  name: (it && it.name) || "",
  qty: (it && it.qty) || "",
});

/* The label is a grid, so its text and "optional" are wrapped in one span;
   left loose they became two rows and pushed that field lower than its
   neighbour. */
const Cap = ({ text, opt }: { text: string; opt?: boolean }) => (
  <span>
    {text}
    {opt ? <span className="p-opt"> optional</span> : null}
  </span>
);

function Sec({
  n,
  title,
  text,
  children,
}: {
  n: number;
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <section className="f-sec">
      <header className="f-sec-head">
        <span className="f-num">{String(n)}</span>
        <div>
          <h3>{title}</h3>
          {text ? <p>{text}</p> : null}
        </div>
      </header>
      <div className="f-body">{children}</div>
    </section>
  );
}

export default function DeliveryFields({
  values,
  onDirections,
  ref,
}: {
  values?: FieldValues;
  /** offers directions for the trip, once both ends are picked */
  onDirections?: (trip: { from: string; to: string }) => void;
  ref?: Ref<FieldsHandle>;
}) {
  const v = values || {};
  const isNew = !v.status;
  const boxId = v.boxId || "";
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  const [date, setDate] = useState(v.date || today());
  const [weight, setWeight] = useState(v.weightLbs ? String(v.weightLbs) : "");
  const [notes, setNotes] = useState(v.notes || "");
  const [crew, setCrew] = useState(v.crew || "");
  const [rows, setRows] = useState<Row[]>(() =>
    (v.items && v.items.length ? v.items : [{}]).map(newRow),
  );

  /* What's wrong, shown right at its field: the form is longer than a phone's
     screen, so a message under the Save button alone would go unseen. */
  const [problem, setProblem] = useState<{ field: FieldName; text: string } | null>(null);
  const fixed = (field: FieldName) => setProblem((p) => (p?.field === field ? null : p));
  const problemId = (field: FieldName) =>
    problem?.field === field ? uid + "-" + field + "-err" : undefined;
  const problemText = (field: FieldName) =>
    problem?.field === field ? (
      <span id={uid + "-" + field + "-err"} className="p-msg is-err f-err">
        {problem.text}
      </span>
    ) : null;

  const dateEl = useRef<HTMLInputElement>(null);
  const weightEl = useRef<HTMLInputElement>(null);
  const itemsEl = useRef<HTMLDivElement>(null);
  const focusNew = useRef(false);
  const from = useRef<ComboHandle>(null);
  const to = useRef<ComboHandle>(null);
  const [trip, setTrip] = useState({ from: v.fromSchool || "", to: v.toSite || "" });

  const { schoolList, dropList } = useMemo(() => {
    const earlier = (value: string | undefined, list: ComboOption[]): ComboOption[] =>
      value && !list.some((x) => x.name === value)
        ? [
            {
              name: value,
              group: "Typed in before the partner list",
              meta: "Pick a partner above to replace it",
            },
          ]
        : [];
    const s = schools(),
      d = dropoffs();
    return {
      schoolList: s.concat(earlier(v.fromSchool, s)),
      dropList: d.concat(earlier(v.toSite, d)),
    };
    // Read once, like the original.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      started: () =>
        !!(weight || notes || crew || rows.some((r) => r.name)) ||
        !!(from.current?.value() || to.current?.value()),
      read() {
        const fail = (field: FieldName, text: string, focus?: { focus(): void } | null) => {
          setProblem({ field, text });
          focus?.focus();
          return new Error(text);
        };
        setProblem(null);
        const items = rows
          .map((r) => ({ name: r.name.trim(), qty: r.qty.trim() }))
          .filter((it) => it.name);
        const w = parseFloat(weight);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
          throw fail("date", "Pick the delivery date.", dateEl.current);
        if (!from.current?.value())
          throw fail("from", "Pick the school the food came from.", from.current);
        if (!to.current?.value())
          throw fail("to", "Pick where the food was delivered.", to.current);
        const firstFood = itemsEl.current?.querySelector("input");
        if (!items.length) throw fail("items", "List at least one food.", firstFood);
        if (items.length > 50)
          throw fail("items", "That's more than 50 foods. Combine some lines.", firstFood);
        if (!(w > 0 && w <= 500))
          throw fail("weight", "Weight has to be between 0.1 and 500 lbs.", weightEl.current);
        return {
          date,
          boxId,
          fromSchool: from.current!.value(),
          toSite: to.current!.value(),
          weightLbs: Math.round(w * 10) / 10,
          items,
          notes: notes.trim(),
          crew: crew.trim(),
        };
      },
    }),
    [boxId, date, weight, notes, crew, rows],
  );

  const setRow = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const removeRow = (key: number) =>
    setRows((rs) =>
      rs.length > 1
        ? rs.filter((r) => r.key !== key)
        : rs.map((r) => ({ ...r, name: "", qty: "" })),
    );

  return (
    <>
      <Sec n={1} title="Box ID" text={isNew ? "Write this on the box label." : undefined}>
        {boxId ? (
          <div className="boxid">
            <div className="boxid-text">
              <code className="boxid-v">{boxId}</code>
            </div>
            <CopyButton text={boxId} />
          </div>
        ) : (
          <div className="boxid is-none">
            <div className="boxid-text">
              <span className="p-muted">None: logged before boxes had IDs.</span>
            </div>
          </div>
        )}
      </Sec>
      <Sec n={2} title="Trip">
        <div className="p-grid p-grid-date">
          <label>
            <Cap text="Delivery date" />
            {problemText("date")}
            <input
              ref={dateEl}
              type="date"
              required
              value={date}
              aria-invalid={!!problemId("date")}
              onChange={(e) => {
                setDate(e.target.value);
                fixed("date");
              }}
            />
          </label>
        </div>
        <div className="route">
          <div className="p-field">
            <label htmlFor={"cb" + uid + "a"}>
              <Cap text="Picked up from" />
            </label>
            {problemText("from")}
            <Combo
              describedBy={problemId("from")}
              ref={from}
              id={"cb" + uid + "a"}
              options={schoolList}
              value={v.fromSchool}
              onPick={(name) => {
                setTrip((t) => ({ ...t, from: name }));
                if (name) fixed("from");
              }}
              placeholder="Search our partner schools"
              empty="No partner school matches. Only schools we work with are listed."
              detailIcon="school"
            />
          </div>
          <div className="p-field">
            <label htmlFor={"cb" + uid + "b"}>
              <Cap text="Delivered to" />
            </label>
            {problemText("to")}
            <Combo
              describedBy={problemId("to")}
              ref={to}
              id={"cb" + uid + "b"}
              options={dropList}
              value={v.toSite}
              onPick={(name) => {
                setTrip((t) => ({ ...t, to: name }));
                if (name) fixed("to");
              }}
              placeholder="Search our partner fridges"
              empty="No partner site matches. Only confirmed drop-off sites are listed."
            />
          </div>
          {onDirections && trip.from && trip.to ? (
            <button type="button" className="p-link dx-go" onClick={() => onDirections(trip)}>
              <PortalIcon name="pin" />
              How to get there
            </button>
          ) : null}
        </div>
        <label className="p-full">
          <Cap text="Who helped" />
          <textarea
            rows={2}
            maxLength={1000}
            value={crew}
            placeholder="e.g. Sonam, Sajid, Priya"
            onChange={(e) => setCrew(e.target.value)}
          />
        </label>
      </Sec>
      <Sec n={3} title="Food items" text="List each food, then weigh the whole box.">
        <fieldset className="p-fieldset">
          <legend className="vh">Foods</legend>
          {problemText("items")}
          <div className="p-item-head" aria-hidden="true">
            <span>Food</span>
            <span>
              Amount<span className="p-opt"> optional</span>
            </span>
          </div>
          <div className="p-items" ref={itemsEl}>
            {rows.map((r, i) => (
              <div className="p-item" key={r.key}>
                <input
                  type="text"
                  maxLength={80}
                  value={r.name}
                  placeholder="e.g. milk cartons"
                  aria-label="Food"
                  aria-describedby={i ? undefined : problemId("items")}
                  ref={(el) => {
                    if (el && focusNew.current && i === rows.length - 1) {
                      focusNew.current = false;
                      el.focus();
                    }
                  }}
                  onChange={(e) => {
                    setRow(r.key, { name: e.target.value });
                    fixed("items");
                  }}
                />
                <input
                  type="text"
                  maxLength={40}
                  value={r.qty}
                  placeholder="e.g. 24"
                  aria-label="Amount (optional)"
                  onChange={(e) => setRow(r.key, { qty: e.target.value })}
                />
                <button
                  type="button"
                  className="p-rm"
                  title="Remove this food"
                  aria-label="Remove this food"
                  onClick={() => removeRow(r.key)}
                >
                  <PortalIcon name="x" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="p-link p-add"
            onClick={() => {
              focusNew.current = true;
              setRows((rs) => [...rs, newRow()]);
            }}
          >
            <PortalIcon name="plus" />
            Add another food
          </button>
        </fieldset>
        <div className="p-grid">
          <label>
            <Cap text="Total weight (lbs)" />
            {problemText("weight")}
            <input
              ref={weightEl}
              type="number"
              min="0.1"
              max="500"
              step="0.1"
              required
              inputMode="decimal"
              value={weight}
              placeholder="e.g. 12.5"
              aria-invalid={!!problemId("weight")}
              onChange={(e) => {
                setWeight(e.target.value);
                fixed("weight");
              }}
            />
          </label>
        </div>
        <label className="p-full">
          <Cap text="Notes" opt />
          <textarea
            rows={3}
            maxLength={2000}
            value={notes}
            placeholder="Anything the reviewer should know"
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </Sec>
    </>
  );
}
