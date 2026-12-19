import type { SheetKey } from "@/lib/css/sheets";
import fs from "node:fs";
import path from "node:path";
import PageAttrs from "./PageAttrs";

/* Page-owned styles preserve the original cascade, including selector
   specificity and !important. React removes this style element on navigation,
   so styles from a previous page cannot leak into the next one. */

export interface PageSetupProps {
  sheets: SheetKey[];
  css?: string;
  lateCss?: string;
  bodyClass?: string;
  bodyAttrs?: Record<string, string>;
  htmlAttrs?: Record<string, string>;
}

function readCss(file: string): string {
  return fs.readFileSync(path.join(process.cwd(), file), "utf8");
}

export default function PageSetup({
  sheets,
  css,
  lateCss,
  bodyClass,
  bodyAttrs,
  htmlAttrs,
}: PageSetupProps) {
  const files: Record<SheetKey, string> = {
    leaflet: "vendor/leaflet.css",
    site: "site.css",
    mainpage: "mainpage.css",
    scenes: "scenes.css",
    design: "design.css",
    map: "map.css",
    cardboard: "cardboard.css",
    portal: "portal.css",
  };
  const selected = new Set(sheets);
  const shared = (keys: SheetKey[]) =>
    keys.filter((key) => selected.has(key)).map((key) => readCss("styles/source/" + files[key]));
  const styles = [
    ...shared(["leaflet", "site", "mainpage", "scenes"]),
    css ? readCss(css) : "",
    ...shared(["design", "map", "cardboard", "portal"]),
    lateCss ? readCss(lateCss) : "",
  ].join("\n");
  const dataCss = Array.from(new Set(sheets)).join(" ");
  const js =
    "(function(){var h=document.documentElement,b=document.body;" +
    "h.setAttribute('data-css'," +
    JSON.stringify(dataCss) +
    ");" +
    (bodyClass ? "b.className=(b.className+' '+" + JSON.stringify(bodyClass) + ").trim();" : "") +
    Object.entries(bodyAttrs || {})
      .map(([k, v]) => "b.setAttribute(" + JSON.stringify(k) + "," + JSON.stringify(v) + ");")
      .join("") +
    Object.entries(htmlAttrs || {})
      .map(([k, v]) => "h.setAttribute(" + JSON.stringify(k) + "," + JSON.stringify(v) + ");")
      .join("") +
    "})();";
  return (
    <>
      {/* Inside innerHTML so React never creates (or warns about) a client-side
          <script>; the HTML parser still runs it on a full page load. */}
      <span
        hidden
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: "<script>" + js.replace(/</g, "\\u003c") + "</script>" }}
      />
      <style data-page-styles="" dangerouslySetInnerHTML={{ __html: styles }} />
      <PageAttrs css={dataCss} bodyClass={bodyClass} bodyAttrs={bodyAttrs} htmlAttrs={htmlAttrs} />
    </>
  );
}
