"use client";

import { errCode, errMessage } from "@/lib/portal/deliveries";
import { useEffect, useRef, useState } from "react";
import { EMPTY_STATUS_MESSAGE, type StatusMessage } from "./ui";

export function useReviewAction() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<StatusMessage>(EMPTY_STATUS_MESSAGE);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function run(fn: () => Promise<unknown>, okText: string): Promise<boolean> {
    setBusy(true);
    setMsg({ text: "Saving…", kind: "" });
    let ok = false;
    try {
      await fn();
      ok = true;
      if (alive.current) setMsg({ text: okText, kind: "ok" });
    } catch (err) {
      console.error(err);
      if (alive.current)
        setMsg({
          text:
            errCode(err) === "permission-denied"
              ? "The database refused this change. Check the rules and your admin role."
              : "Couldn't save: " + errMessage(err),
          kind: "err",
        });
    } finally {
      if (alive.current) setBusy(false);
    }
    return ok;
  }
  return { busy, msg, setMsg, run };
}
export const ReviewMessage = ({ msg }: { msg: StatusMessage }) => (
  <p className={"p-msg" + (msg.kind ? " is-" + msg.kind : "")} role="status">
    {msg.text}
  </p>
);
