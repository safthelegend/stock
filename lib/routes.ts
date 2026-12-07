/* Every site page is a React route. Assets, same-page fragments and external
   URLs use regular anchors; internal page links use Next navigation. */
export function isReactRoute(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  const path = href.split(/[?#]/)[0];
  return !path.startsWith("/assets/") && !path.startsWith("/_next/")
    && !/\.[a-z0-9]+$/i.test(path);
}
