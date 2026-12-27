/* Emails people about their hauls. .github/workflows/reminders.yml runs it.

   Needs FIREBASE_SERVICE_ACCOUNT (a key's JSON) and GMAIL_APP_PASSWORD, kept
   as GitHub secrets. Without them it does nothing. The repo and its logs are
   public, so this never prints a name, an email address or an error's text. */
import { remindersFor, roundAt } from "@/lib/portal/reminders";
import type { Haul } from "@/lib/portal/schools";
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { createTransport } from "nodemailer";

const FROM = "stockingtheblock@gmail.com";

async function main() {
  const { FIREBASE_SERVICE_ACCOUNT: key, GMAIL_APP_PASSWORD: pass } = process.env;
  if (!key || !pass) return console.log("Reminders aren't set up yet. Nothing sent.");
  const now = roundAt(new Date());
  if (!now) return console.log("Not a reminder hour in New York. Nothing sent.");

  initializeApp({ credential: cert(JSON.parse(key)) });
  const db = getFirestore();
  const mail = createTransport({ service: "gmail", auth: { user: FROM, pass } });

  // What's been sent this round, so a second run never emails anyone twice.
  const log = db.doc("reminders/" + now.date + "-" + now.round);
  const sent = new Set<string>((await log.get()).data()?.sent || []);
  const hauls = await db.collection("hauls").where("date", "==", now.date).get();
  let ok = 0,
    failed = 0;
  for (const row of hauls.docs) {
    const haul = { ...row.data(), id: row.id } as Haul;
    const school = (await db.doc("schools/" + haul.school).get()).data()?.name || "Your school";
    for (const r of remindersFor(haul, school, now.round)) {
      const id = haul.id + ":" + r.uid;
      if (sent.has(id)) continue;
      try {
        const to = (await db.doc("members/" + r.uid).get()).data()?.email;
        if (!to) throw new Error("no address");
        await mail.sendMail({
          from: { name: "Stock The Block", address: FROM },
          to,
          subject: r.subject,
          text: r.text,
        });
        await log.set({ sent: FieldValue.arrayUnion(id) }, { merge: true });
        ok++;
      } catch {
        failed++;
      }
    }
  }
  console.log(`${now.round}: ${hauls.size} hauls, ${ok} emails sent, ${failed} failed.`);
  if (failed) process.exitCode = 1;
}
main().catch(() => {
  console.error("Reminders failed. Check the two secrets.");
  process.exitCode = 1;
});
