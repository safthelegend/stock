import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, Timestamp } from "firebase/firestore";

async function main() {
  const projectId = "demo-stock-the-block";
  const users = [
    { localId: "member", email: "member@example.test", displayName: "Test Member", role: "member" },
    { localId: "admin", email: "admin@example.test", displayName: "Test Admin", role: "admin" },
    { localId: "waiting", email: "waiting@example.test", displayName: "Test Waiting", role: null },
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
