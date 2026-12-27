import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { DROPOFFS } from "@/lib/data/dropoffs";
import { SITES } from "@/lib/data/sites";
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { readFileSync } from "node:fs";

/* A busy week for the Review tab: every status, two boxes that ran warm,
   photos, long names and notes, and accounts at each stage of approval. */
const DAY = 86_400_000;
const FOODS = ["Milk cartons", "Apples", "Yogurt cups", "Turkey sandwiches", "Baby carrots"];
const CREW = [
  { uid: "member", email: "member@example.test" },
  { uid: "priya", email: "priya.k@example.test" },
  { uid: "marcus", email: "marcus.lee@example.test" },
];
const STATUSES = ["pending", "pending", "accepted", "accepted", "rejected", "pending", "accepted"];

function queue() {
  const schools = SITES.filter((site) => site.status === "active");
  return Array.from({ length: 24 }, (_, i) => {
    const held = i === 1 || i === 9; // logged by accounts nobody has verified
    const gone = i === 13;
    const who = held
      ? { uid: "waiting", email: "waiting@example.test" }
      : gone
        ? { uid: "stranger", email: "stranger@example.test" }
        : CREW[i % CREW.length];
    const status = held ? "pending" : gone ? "rejected" : STATUSES[i % STATUSES.length];
    const logged = Date.now() - i * 0.6 * DAY - 3_600_000;
    const photos = i % 3 === 0 ? 1 + (i % 4) : 0;
    const warm = i === 2 || i === 5;
    return {
      id: "seed" + String(i).padStart(2, "0"),
      photos,
      data: {
        memberUid: who.uid,
        memberEmail: who.email,
        date: new Date(logged).toISOString().slice(0, 10),
        boxId: "STB-SEED" + String(i).padStart(2, "0"),
        fromSchool: schools[i % schools.length].name,
        toSite: DROPOFFS[(i * 5) % DROPOFFS.length].name,
        weightLbs: Math.round((6 + ((i * 7.3) % 31)) * 10) / 10,
        items: FOODS.slice(0, 1 + (i % 5)).map((name, n) => ({ name, qty: n % 2 ? "" : "24" })),
        notes: i % 4 === 0 ? "The fridge was nearly full, so we left the fruit on the shelf." : "",
        crew: i % 2 ? "Sonam, Priya, Marcus" : "",
        temps:
          i % 3 === 2
            ? Array.from({ length: 40 }, (_, m) => ({
                t: logged - (100 - m) * 60_000,
                c: Math.round((2.5 + Math.sin(m / 6) + (warm && m > 24 ? 4.5 : 0)) * 100) / 100,
              }))
            : [],
        hasPhoto: photos > 0,
        photoCount: photos,
        status,
        reviewNote: status === "rejected" ? "The weight doesn't match the photo." : "",
        ...(status === "pending"
          ? {}
          : {
              reviewedBy: "admin@example.test",
              reviewedAt: Timestamp.fromMillis(logged + 5 * 3_600_000),
            }),
        createdAt: Timestamp.fromMillis(logged),
        updatedAt: Timestamp.fromMillis(logged),
      },
    };
  });
}

async function main() {
  const projectId = "demo-stock-the-block";
  const users = [
    { localId: "member", email: "member@example.test", displayName: "Test Member", role: "member" },
    { localId: "admin", email: "admin@example.test", displayName: "Test Admin", role: "admin" },
    { localId: "waiting", email: "waiting@example.test", displayName: "Test Waiting", role: null },
    { localId: "priya", email: "priya.k@example.test", displayName: "Priya K", role: "member" },
    {
      localId: "marcus",
      email: "marcus.lee@example.test",
      displayName: "Marcus Lee",
      role: "member",
    },
    { localId: "newbie", email: "new.member@example.test", displayName: "Ada Novak", role: null },
    {
      localId: "stranger",
      email: "stranger@example.test",
      displayName: "Sam Stranger",
      role: "rejected",
    },
  ];
  const response = await fetch(
    `http://127.0.0.1:9189/identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:batchCreate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
      body: JSON.stringify({
        users: users.map((user) => ({
          localId: user.localId,
          email: user.email,
          displayName: user.displayName,
          emailVerified: true,
          providerUserInfo: [
            {
              providerId: "google.com",
              rawId: user.email,
              email: user.email,
              displayName: user.displayName,
            },
          ],
        })),
      }),
    },
  );
  if (!response.ok)
    throw new Error(`Auth fixture setup failed: ${response.status} ${await response.text()}`);
  const environment = await initializeTestEnvironment({
    projectId,
    firestore: { host: "127.0.0.1", port: 8180 },
  });
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    const store = context.firestore();
    for (const user of users) {
      if (user.role) await setDoc(doc(store, "roles", user.localId), { role: user.role });
      await setDoc(doc(store, "members", user.localId), {
        name: user.displayName,
        email: user.email,
        createdAt: Timestamp.now(),
      });
    }
    const delivery = {
      memberUid: "member",
      memberEmail: "member@example.test",
      date: "2026-12-07",
      boxId: "STB-TEST01",
      fromSchool: "Stuyvesant High School",
      toSite: "Community Fridge – Lower East Side (Essex Market)",
      weightLbs: 12.5,
      items: [{ name: "Milk", qty: "" }],
      notes: "Local test delivery",
      crew: "Test crew",
      temps: [
        { t: Date.now() - 60000, c: 4 },
        { t: Date.now(), c: 5 },
      ],
      tempsPublic: false,
      hasPhoto: false,
      photoCount: 0,
      photoPublic: true,
      status: "pending",
      reviewNote: "",
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    await setDoc(doc(store, "deliveries", "fixture"), delivery);
    await setDoc(doc(store, "publicLog", "fixture"), {
      date: delivery.date,
      weightLbs: delivery.weightLbs,
      foods: 1,
      status: "pending",
      school: delivery.fromSchool,
      region: "Manhattan",
      site: delivery.toSite,
    });
    // Made-up contacts: real ones never go in this repo.
    const someone = (name: string, role: string) => ({
      name,
      role,
      email: name.toLowerCase() + "@example.test",
      phone: "(555) 010-0100",
    });
    for (const [order, [id, name]] of [
      ["stuy", "Stuy"],
      ["aviation", "Aviation"],
      ["bryant", "Bryant"],
    ].entries()) {
      await setDoc(doc(store, "schools", id), {
        name,
        order,
        address: "1 Example St, New York, NY",
        notes: "",
        leads: [someone("Alex", "Lead")],
        places: [
          {
            ...someone("Sam", ""),
            name: "Example Fridge",
            contact: "Sam",
            backup: false,
            kind: "Fridge",
            address: "2 Example St, New York, NY",
            when: "24/7",
            confirmed: "They told us",
            notes: "",
          },
        ],
        updatedAt: Timestamp.now(),
      });
      await setDoc(doc(store, "schoolStaff", id), {
        people: [someone("Principal", "Principal")],
        updatedAt: Timestamp.now(),
      });
      await setDoc(doc(store, "hauls", id), {
        school: id,
        date: new Date(Date.now() + (order + 1) * DAY).toISOString().slice(0, 10),
        time: "15:30",
        place: "Example Fridge",
        need: 2,
        people: order ? {} : { priya: "Priya K" },
        backups: {},
        notes: "",
        createdBy: "member",
        createdAt: Timestamp.now(),
      });
    }
    const files = ["fridgeday1.jpeg", "stbfridgeimage.jpg"];
    const pictures = files.map(
      (file) => "data:image/jpeg;base64," + readFileSync("public/assets/gallery/" + file, "base64"),
    );
    for (const { id, photos, data } of queue()) {
      await setDoc(doc(store, "deliveries", id), data);
      for (let n = 0; n < photos; n++)
        await setDoc(doc(store, "deliveryPhotos", n ? id + "_" + (n + 1) : id), {
          memberUid: data.memberUid,
          dataUrl: pictures[n % pictures.length],
        });
    }
  });
  await environment.cleanup();
  console.log(
    "Local demo fixtures ready: member@example.test, admin@example.test, waiting@example.test.",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
