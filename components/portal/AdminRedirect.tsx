"use client";
/* /admin (was admin.html): Review moved to the member portal. */
import { useEffect } from "react";

export default function AdminRedirect() {
  useEffect(() => { location.replace("/members#review"); }, []);
  return <p>Review has moved to the <a href="/members#review">member portal</a>.</p>;
}
