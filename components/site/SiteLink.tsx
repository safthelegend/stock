import { isReactRoute } from "@/lib/routes";
import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

/* Internal React navigation, ordinary anchors for assets and external URLs. */

export type SiteLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  children?: ReactNode;
};

export default function SiteLink({ href, children, ...rest }: SiteLinkProps) {
  if (isReactRoute(href))
    return (
      <Link href={href} {...rest}>
        {children}
      </Link>
    );
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
