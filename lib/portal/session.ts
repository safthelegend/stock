import type { User } from "firebase/auth";

export type PortalView =
  | { kind: "loading"; text: string }
  | { kind: "problem"; text: string }
  | { kind: "signin" }
  | { kind: "denied"; user: User; rejected: boolean }
  | { kind: "app" };
