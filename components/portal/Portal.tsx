"use client";

import PortalDashboard from "./PortalDashboard";
import { Denied, Problem, SignIn, Spin } from "./PortalGate";
import { usePortalSession } from "./usePortalSession";

/** Connect authentication state to the appropriate portal screen. */
export default function Portal() {
  const { view, context, check, signOut, getAuth } = usePortalSession();
  return (
    <main id="main" className="wrap portal-main portal-wide">
      {/* Sign-in, "checking", and "waiting for approval" screens. */}
      <div id="gate" hidden={view.kind === "app"}>
        {view.kind === "loading" ? (
          <Spin text={view.text} />
        ) : view.kind === "problem" ? (
          <Problem text={view.text} />
        ) : view.kind === "signin" ? (
          <SignIn getFb={getAuth} />
        ) : view.kind === "denied" ? (
          <Denied
            user={view.user}
            rejected={view.rejected}
            onSignOut={signOut}
            recheck={() => check(view.user, true)}
          />
        ) : null}
      </div>
      <div id="app" hidden={view.kind !== "app" || !context}>
        {view.kind === "app" && context ? (
          <PortalDashboard key={context.user.uid} context={context} onSignOut={signOut} />
        ) : null}
      </div>
    </main>
  );
}
