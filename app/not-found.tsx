import PageSetup from "@/components/site/PageSetup";
import SiteLink from "@/components/site/SiteLink";
import type { Metadata } from "next";

/* The 404 page: a stand-alone page with its own small stylesheet (it loaded
   none of the shared sheets) and the puzzled mascot. */

export const metadata: Metadata = {
  title: { absolute: "Page not found: Stock The Block" },
};

export default function NotFound() {
  return (
    <>
      <PageSetup sheets={[]} css="app/not-found.css" />
      <main>
        <svg
          viewBox="0 0 300 260"
          role="img"
          aria-label="Stock The Block mascot looking puzzled"
          xmlns="http://www.w3.org/2000/svg"
          style={{ width: "160px", height: "auto" }}
        >
          <rect
            x="20"
            y="20"
            width="260"
            height="200"
            rx="28"
            style={{ fill: "var(--mascot-fill)", stroke: "var(--mascot-stroke)" }}
            strokeWidth="12"
          ></rect>
          <path
            d="M26 93 L274 93"
            fill="none"
            style={{ stroke: "var(--mascot-stroke)" }}
            strokeWidth="12"
          ></path>
          <path
            d="M63 150 L128 150"
            fill="none"
            style={{ stroke: "var(--mascot-stroke)" }}
            strokeWidth="14"
            strokeLinecap="round"
          ></path>
          <path
            d="M182 163 L215 131 L247 163"
            fill="none"
            style={{ stroke: "var(--mascot-stroke)" }}
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></path>
          <path
            d="M125 192 Q151 184 176 194"
            fill="none"
            style={{ stroke: "var(--accent)" }}
            strokeWidth="14"
            strokeLinecap="round"
          ></path>
        </svg>
        <h1>This box isn&apos;t on the manifest.</h1>
        <p>
          <code>404</code>. The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
        <SiteLink className="btn" href="/">
          Back to Stock The Block
        </SiteLink>
      </main>
    </>
  );
}
