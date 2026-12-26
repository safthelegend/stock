import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { publicEntry } from "../../lib/portal/deliveries";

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
