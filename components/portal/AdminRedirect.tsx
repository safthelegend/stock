"use client";

import { useEffect } from "react";

/* /admin (was admin.html): Review moved to the member portal. */

export default function AdminRedirect() {
  useEffect(() => {
    location.replace("/members#review");
  }, []);
  return (
    <p>
      Review has moved to the <a href="/members#review">member portal</a>.
    </p>
  );
}
