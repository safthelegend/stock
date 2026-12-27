import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { photoDocId, publicEntry } from "../../lib/portal/deliveries";

let environment: RulesTestEnvironment;
const delivery = (uid: string) => ({
  memberUid: uid,
  memberEmail: uid + "@example.test",
  date: "2026-12-07",
  boxId: "STB-ABC123",
  fromSchool: "Stuyvesant High School",
  toSite: "Community Fridge",
  weightLbs: 12.5,
  items: [{ name: "Milk", qty: "" }],
  notes: "",
  crew: "",
  temps: [],
  hasPhoto: false,
  photoCount: 0,
  photoPublic: true,
  status: "pending",
  reviewNote: "",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});
const db = (uid: string) =>
  environment.authenticatedContext(uid, { email: uid + "@example.test" }).firestore();

before(async () => {
  environment = await initializeTestEnvironment({
    projectId: "demo-stock-the-block",
    firestore: { host: "127.0.0.1", port: 8180, rules: await readFile("firestore.rules", "utf8") },
  });
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    const store = context.firestore();
    for (const [uid, role] of [
      ["admin", "admin"],
      ["member", "member"],
      ["rejected", "rejected"],
      ["sensor", "sensor"],
    ])
      await setDoc(doc(store, "roles", uid), { role });
    await setDoc(doc(store, "deliveries", "seed"), {
      ...delivery("member"),
      status: "accepted",
      tempsPublic: false,
    });
    await setDoc(doc(store, "publicLog", "seed"), {
      date: "2026-12-07",
      weightLbs: 12.5,
      foods: 1,
      status: "accepted",
    });
  });
});
after(async () => {
  await environment?.cleanup();
});

test("public log is readable without authentication; private deliveries are not", async () => {
  const anonymous = environment.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(anonymous, "publicLog", "seed")));
  await assertFails(getDoc(doc(anonymous, "deliveries", "seed")));
});
test("members can log their own pending deliveries with optional item quantities", async () => {
  await assertSucceeds(setDoc(doc(db("member"), "deliveries", "own"), delivery("member")));
});
test("unverified accounts can log deliveries but cannot publish them", async () => {
  const store = db("unverified");
  await assertSucceeds(setDoc(doc(store, "deliveries", "held"), delivery("unverified")));
  await assertFails(
    setDoc(
      doc(store, "publicLog", "held"),
      publicEntry({ ...delivery("unverified"), status: "pending" }),
    ),
  );
});
test("a member cannot forge another member's identity or accepted status", async () => {
  await assertFails(setDoc(doc(db("member"), "deliveries", "forged"), delivery("other")));
  await assertFails(
    setDoc(doc(db("member"), "deliveries", "accepted"), {
      ...delivery("member"),
      status: "accepted",
    }),
  );
});
test("rejected accounts cannot create deliveries", async () => {
  await assertFails(setDoc(doc(db("rejected"), "deliveries", "rejected"), delivery("rejected")));
});
test("members cannot promote themselves or review deliveries", async () => {
  await assertFails(setDoc(doc(db("member"), "roles", "member"), { role: "admin" }));
  await assertFails(
    updateDoc(doc(db("member"), "deliveries", "seed"), {
      status: "rejected",
      updatedAt: serverTimestamp(),
    }),
  );
});
test("admins can verify accounts but cannot grant admin rights", async () => {
  const store = db("admin");
  await assertSucceeds(
    setDoc(doc(store, "roles", "newMember"), {
      role: "member",
      verifiedBy: "admin@example.test",
      verifiedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(store, "roles", "newAdmin"), {
      role: "admin",
      verifiedBy: "admin@example.test",
      verifiedAt: serverTimestamp(),
    }),
  );
});
test("verified members can publish matching waiting entries without private fields", async () => {
  const store = db("member");
  await assertSucceeds(setDoc(doc(store, "deliveries", "public"), delivery("member")));
  const entry = publicEntry({ ...delivery("member"), status: "pending" })!;
  await assertSucceeds(setDoc(doc(store, "publicLog", "public"), entry));
  await assertFails(
    setDoc(doc(store, "publicLog", "private"), { ...entry, memberEmail: "member@example.test" }),
  );
});
test("unpublished temperatures cannot be exposed in public entries", async () => {
  await assertFails(
    setDoc(doc(db("admin"), "publicLog", "seed"), {
      date: "2026-12-07",
      weightLbs: 12.5,
      foods: 1,
      status: "accepted",
      temps: [{ t: 1, c: 4 }],
    }),
  );
});
test("contact submissions require valid input and remain private", async () => {
  const store = environment.unauthenticatedContext().firestore();
  await assertSucceeds(
    setDoc(doc(store, "contactSubmissions", "valid"), {
      name: "Test",
      email: "test@example.test",
      role: "Student",
      org: "School",
      message: "Local test",
      createdAt: serverTimestamp(),
    }),
  );
  await assertFails(getDoc(doc(store, "contactSubmissions", "valid")));
  await assertFails(
    setDoc(doc(store, "contactSubmissions", "invalid"), {
      name: "",
      email: "invalid",
      role: "Student",
      org: "",
      message: "",
      createdAt: serverTimestamp(),
    }),
  );
});

test("Nassau County partner deliveries retain their public school and region", async () => {
  const store = db("member");
  const nassau = { ...delivery("member"), fromSchool: "New Hyde Park Memorial High School" };
  await assertSucceeds(setDoc(doc(store, "deliveries", "nassau"), nassau));
  await assertSucceeds(
    setDoc(doc(store, "publicLog", "nassau"), publicEntry({ ...nassau, status: "pending" })),
  );
});

test("admin synchronization publishes approved photos and removes private copies from the public log", async () => {
  const { createPublicLogSync } = await import("../../lib/portal/publicLogSync");
  const store = db("admin");
  await environment.withSecurityRulesDisabled(async (context) => {
    const seed = context.firestore();
    await setDoc(doc(seed, "deliveries", "photoDelivery"), {
      ...delivery("member"),
      status: "accepted",
      hasPhoto: true,
      photoCount: 2,
    });
    for (const id of ["photoDelivery", "photoDelivery_2"])
      await setDoc(doc(seed, "deliveryPhotos", id), {
        memberUid: "member",
        dataUrl: "data:image/jpeg;base64,AA==",
      });
  });
  const sync = createPublicLogSync(store as unknown as import("firebase/firestore").Firestore);
  const snapshot = await getDoc(doc(store, "deliveries", "photoDelivery"));
  sync.state.all = [
    { id: snapshot.id, ...snapshot.data() } as import("../../lib/portal/deliveries").Delivery,
  ];
  sync.state.loaded = true;
  sync.state.rolesState = "ok";
  sync.state.verified = new Set(["member"]);
  sync.state.pub = {};
  await sync.sync();
  const entry = await getDoc(doc(store, "publicLog", "photoDelivery"));
  assert.equal(entry.data()?.photos, 2);
  assert.equal((await getDoc(doc(store, "publicPhotos", "photoDelivery_2"))).exists(), true);
  await updateDoc(doc(store, "deliveries", "photoDelivery"), {
    photoPublic: false,
    updatedAt: serverTimestamp(),
  });
  sync.state.pub = {
    photoDelivery: entry.data() as import("../../lib/portal/deliveries").PublicEntry,
  };
  sync.state.all[0].photoPublic = false;
  await sync.sync();
  assert.equal((await getDoc(doc(store, "publicPhotos", "photoDelivery"))).exists(), false);
  assert.equal((await getDoc(doc(store, "publicPhotos", "photoDelivery_2"))).exists(), false);
  assert.equal((await getDoc(doc(store, "publicLog", "photoDelivery"))).data()?.photo, undefined);
  sync.stop();
});

test("only admins can write the public totals, and anyone can read them", async () => {
  const totals = { lbs: 12.5, count: 1, updatedAt: serverTimestamp() };
  const ref = (store: ReturnType<typeof db>) => doc(store, "publicTotals", "log");
  await assertFails(setDoc(ref(db("member")), totals));
  await assertFails(setDoc(ref(environment.unauthenticatedContext().firestore()), totals));
  await assertFails(setDoc(ref(db("admin")), { ...totals, lbs: -1 }));
  await assertFails(setDoc(ref(db("admin")), { ...totals, memberEmail: "member@example.test" }));
  await assertFails(setDoc(doc(db("admin"), "publicTotals", "other"), totals));
  await assertSucceeds(setDoc(ref(db("admin")), totals));
  await assertSucceeds(getDoc(ref(environment.unauthenticatedContext().firestore())));
});

test("admin synchronization keeps the totals in step with accepted deliveries", async () => {
  const { createPublicLogSync } = await import("../../lib/portal/publicLogSync");
  type Row = import("../../lib/portal/deliveries").Delivery;
  const store = db("admin");
  const add = async (id: string, status: string, weightLbs: number) => {
    const row = { ...delivery("member"), status, weightLbs };
    await environment.withSecurityRulesDisabled((c) =>
      setDoc(doc(c.firestore(), "deliveries", id), row),
    );
    return { ...row, id } as unknown as Row;
  };
  const read = async () => (await getDoc(doc(store, "publicTotals", "log"))).data();
  const sync = createPublicLogSync(store as unknown as import("firebase/firestore").Firestore);
  sync.state.all = [
    await add("total1", "accepted", 10.2),
    await add("total2", "accepted", 5.1),
    await add("total3", "pending", 40),
  ];
  sync.state.loaded = true;
  sync.state.rolesState = "ok";
  sync.state.verified = new Set(["member"]);
  sync.state.pub = {};
  const before = await read();
  await sync.sync(); // the totals haven't loaded: leave them alone
  assert.deepEqual(await read(), before);
  sync.state.totals = null;
  await sync.sync();
  assert.equal((await read())?.lbs, 15.3);
  assert.equal((await read())?.count, 2);
  sync.state.totals = { lbs: 15.3, count: 2 };
  sync.state.all = [sync.state.all[0], await add("total2", "rejected", 5.1)];
  await sync.sync();
  assert.equal((await read())?.lbs, 10.2);
  assert.equal((await read())?.count, 1);
  sync.stop();
});

/* ---------- refused writes ----------
   Firestore shows a write locally, then takes it back if the rules refuse it.
   Both reach the portal's listeners, which sync again, so a refused write must
   not be tried again until something relevant changes. */

/** Runs the sync from live listeners, as the Review tab does. `echoes` counts,
    by id, the publicLog snapshots where an entry appeared or changed: one per
    write tried. `totalsEchoes` does the same for the totals. */
async function reviewTab() {
  const { createPublicLogSync } = await import("../../lib/portal/publicLogSync");
  type Sync = ReturnType<typeof createPublicLogSync>["state"];
  const store = db("admin") as unknown as import("firebase/firestore").Firestore;
  const { state, sync, stop } = createPublicLogSync(store);
  const echoes: Record<string, number> = {};
  const seen = { totalsEchoes: 0, last: Date.now() };
  const fail = (err: unknown) => assert.fail(String(err));
  const stops = [
    onSnapshot(
      collection(store, "deliveries"),
      (snap) => {
        if (snap.metadata.fromCache && snap.empty) return;
        state.all = snap.docs.map(
          (d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }) as Sync["all"][number],
        );
        state.loaded = true;
        void sync();
      },
      fail,
    ),
    onSnapshot(
      collection(store, "publicLog"),
      (snap) => {
        snap.docChanges().forEach((c) => {
          if (c.type !== "removed" && c.doc.metadata.hasPendingWrites)
            echoes[c.doc.id] = (echoes[c.doc.id] || 0) + 1;
        });
        seen.last = Date.now();
        state.pub = Object.fromEntries(
          snap.docs.map((d) => [d.id, d.data() as NonNullable<Sync["pub"]>[string]]),
        );
        void sync();
      },
      fail,
    ),
    onSnapshot(
      doc(store, "publicTotals", "log"),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache && !snap.exists()) return;
        if (snap.metadata.hasPendingWrites) seen.totalsEchoes++;
        seen.last = Date.now();
        const first = state.totals === undefined;
        state.totals = snap.exists() ? (snap.data() as NonNullable<Sync["totals"]>) : null;
        if (first) void sync();
      },
      fail,
    ),
    onSnapshot(
      collection(store, "roles"),
      (snap) => {
        state.verified = new Set(
          snap.docs.filter((d) => ["member", "admin"].includes(d.data().role)).map((d) => d.id),
        );
        state.rolesState = "ok";
        void sync();
      },
      fail,
    ),
  ];
  return {
    store,
    echoes,
    seen,
    /** Waits until nothing has changed for a while; a loop runs out the clock. */
    settle: async () => {
      const end = Date.now() + 5000;
      seen.last = Date.now();
      while (Date.now() - seen.last < 700 && Date.now() < end)
        await new Promise((r) => setTimeout(r, 50));
    },
    stop: () => {
      stop();
      stops.forEach((s) => s());
    },
  };
}
async function seedDeliveries(rows: Record<string, Record<string, unknown>>) {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (c) => {
    const seed = c.firestore();
    await setDoc(doc(seed, "roles", "admin"), { role: "admin" });
    await setDoc(doc(seed, "roles", "member"), { role: "member" });
    for (const [id, over] of Object.entries(rows)) {
      const row = { ...delivery("member"), status: "accepted", ...over };
      await setDoc(doc(seed, "deliveries", id), row);
      for (let i = 0; i < row.photoCount; i++)
        await setDoc(doc(seed, "deliveryPhotos", photoDocId(id, i)), {
          memberUid: "member",
          dataUrl: "data:image/jpeg;base64,AA==",
        });
    }
  });
}
const publicDocs = async (name: string) =>
  Object.fromEntries(
    (await getDocs(collection(environment.unauthenticatedContext().firestore(), name))).docs.map(
      (d) => [d.id, d.data()],
    ),
  );
const publicTotals = async () => {
  const store = environment.unauthenticatedContext().firestore();
  return (await getDoc(doc(store, "publicTotals", "log"))).data()!;
};
const photo = { hasPhoto: true, photoCount: 1 };

test("a refused entry is not retried until its delivery changes, and doesn't hold up others", async (t) => {
  await seedDeliveries({
    bad: { weightLbs: 600, ...photo }, // over the public log's limit
    good1: { weightLbs: 10, ...photo },
    good2: { weightLbs: 5 },
  });
  const tab = await reviewTab();
  try {
    await tab.settle();
    t.diagnostic(`writes tried for the refused entry: ${tab.echoes.bad}`);
    assert.ok(tab.echoes.bad <= 4, `tried ${tab.echoes.bad} times`);
    const log = await publicDocs("publicLog");
    assert.deepEqual(Object.keys(log).sort(), ["good1", "good2"]);
    assert.equal(log.good1.school, "Stuyvesant High School");
    assert.equal(log.good1.photo, true);
    assert.deepEqual(Object.keys(await publicDocs("publicPhotos")), ["good1"]);
    const totals = await publicTotals();
    assert.deepEqual([totals.lbs, totals.count], [15, 2]);

    // Another delivery changing publishes that one and leaves the refused one.
    const tried = tab.echoes.bad;
    await updateDoc(doc(tab.store, "deliveries", "good2"), {
      weightLbs: 6,
      updatedAt: serverTimestamp(),
    });
    await tab.settle();
    assert.equal((await publicDocs("publicLog")).good2.weightLbs, 6);
    assert.equal(tab.echoes.bad, tried);

    // Fixing the delivery publishes it, with everything in step again.
    await updateDoc(doc(tab.store, "deliveries", "bad"), {
      weightLbs: 60,
      updatedAt: serverTimestamp(),
    });
    await tab.settle();
    const fixed = await publicDocs("publicLog");
    assert.equal(fixed.bad.weightLbs, 60);
    assert.equal(fixed.bad.photo, true);
    assert.deepEqual(Object.keys(await publicDocs("publicPhotos")).sort(), ["bad", "good1"]);
    const after = await publicTotals();
    assert.deepEqual([after.lbs, after.count], [76, 3]);
  } finally {
    tab.stop();
  }
});

test("an entry refused only for its optional fields is published without them, alone", async () => {
  await seedDeliveries({
    // Too many readings for the public log.
    long: {
      tempsPublic: true,
      temps: Array.from({ length: 501 }, (_, t) => ({ t, c: 4 })),
      ...photo,
    },
    good: photo,
  });
  const tab = await reviewTab();
  try {
    await tab.settle();
    assert.ok(tab.echoes.long <= 4, `tried ${tab.echoes.long} times`);
    const log = await publicDocs("publicLog");
    assert.deepEqual(log.long, {
      date: "2026-12-07",
      weightLbs: 12.5,
      foods: 1,
      status: "accepted",
    });
    assert.equal(log.good.school, "Stuyvesant High School");
    assert.equal(log.good.photo, true);
    assert.deepEqual(Object.keys(await publicDocs("publicPhotos")), ["good"]);
    assert.equal((await publicTotals()).count, 2);
  } finally {
    tab.stop();
  }
});

test("refused totals are not retried until they change", async () => {
  const rules = await readFile("firestore.rules", "utf8");
  const noTotals = rules.replace(
    /(match \/publicTotals\/log \{\s*allow read: if true;\s*allow create, update: if )/,
    "$1false && ",
  );
  assert.notEqual(noTotals, rules);
  const useRules = async (text: string) =>
    (
      await initializeTestEnvironment({
        projectId: "demo-stock-the-block",
        firestore: { host: "127.0.0.1", port: 8180, rules: text },
      })
    ).cleanup();
  await seedDeliveries({ one: {} });
  await environment.withSecurityRulesDisabled((c) =>
    setDoc(doc(c.firestore(), "publicTotals", "log"), { lbs: 1, count: 1 }),
  );
  await useRules(noTotals);
  const tab = await reviewTab();
  try {
    await tab.settle();
    assert.ok(tab.seen.totalsEchoes <= 2, `tried ${tab.seen.totalsEchoes} times`);
    assert.deepEqual(Object.keys(await publicDocs("publicLog")), ["one"]);
  } finally {
    tab.stop();
    await useRules(rules);
  }
});

const haul = (uid: string, people: Record<string, string> = {}) => ({
  school: "stuy",
  date: "2027-01-06",
  time: "15:30",
  place: "Fridge",
  need: 1,
  people,
  backups: {},
  notes: "",
  createdBy: uid,
  createdAt: serverTimestamp(),
});
const schoolPage = {
  name: "Stuy",
  order: 0,
  address: "",
  notes: "",
  leads: [],
  places: [],
  updatedAt: serverTimestamp(),
};

test("school pages are for members, staff contacts for admins", async () => {
  await assertSucceeds(setDoc(doc(db("admin"), "schools", "stuy"), schoolPage));
  await assertSucceeds(
    setDoc(doc(db("admin"), "schoolStaff", "stuy"), { people: [], updatedAt: serverTimestamp() }),
  );
  await assertFails(setDoc(doc(db("member"), "schools", "stuy"), schoolPage));
  await assertSucceeds(getDocs(collection(db("member"), "schools")));
  await assertFails(getDocs(collection(db("member"), "schoolStaff")));
  await assertSucceeds(getDocs(collection(db("admin"), "schoolStaff")));
  const out = environment.unauthenticatedContext().firestore();
  for (const who of [out, db("waiting"), db("rejected"), db("sensor")])
    for (const name of ["schools", "schoolStaff", "hauls"])
      await assertFails(getDocs(collection(who, name)));
});

test("members sign only themselves up for a drop-off, while there's room", async () => {
  const at = (uid: string) => doc(db(uid), "hauls", "one");
  await assertFails(setDoc(at("waiting"), haul("waiting")));
  await assertFails(setDoc(at("member"), haul("member", { other: "Someone" })));
  await assertFails(setDoc(at("member"), { ...haul("member"), school: "nowhere" }));
  await assertSucceeds(setDoc(at("member"), haul("member")));
  await assertFails(updateDoc(at("member"), new FieldPath("people", "admin"), "Not me"));
  await assertFails(updateDoc(at("member"), { place: "Elsewhere" }));
  await assertSucceeds(updateDoc(at("member"), new FieldPath("people", "member"), "Member"));
  await assertFails(updateDoc(at("admin"), new FieldPath("people", "admin"), "One too many"));
  await assertFails(updateDoc(at("admin"), new FieldPath("people", "member"), deleteField()));
  // Full: be a backup, step in when a spot opens, and never be both.
  await assertFails(updateDoc(at("admin"), new FieldPath("backups", "member"), "Not me"));
  await assertSucceeds(updateDoc(at("admin"), new FieldPath("backups", "admin"), "Admin"));
  await assertFails(updateDoc(at("member"), new FieldPath("backups", "member"), "Both"));
  await assertSucceeds(updateDoc(at("member"), new FieldPath("people", "member"), deleteField()));
  await assertFails(updateDoc(at("admin"), new FieldPath("people", "admin"), "Both"));
  await assertSucceeds(
    updateDoc(
      at("admin"),
      new FieldPath("people", "admin"),
      "Admin",
      new FieldPath("backups", "admin"),
      deleteField(),
    ),
  );
  await assertSucceeds(updateDoc(at("admin"), new FieldPath("people", "admin"), deleteField()));
  await assertSucceeds(updateDoc(at("admin"), new FieldPath("people", "admin"), "Admin"));
  await assertFails(deleteDoc(at("rejected")));
  await assertSucceeds(deleteDoc(at("member")));
});
