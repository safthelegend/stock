import { boxFace } from "@/lib/stb/box";

/** The small box avatar (box.js boxFace), as an inline <svg class="bx-mini">
    inside a <span>. Server- or client-safe. For the team cards:
    <BoxFace className="p-ava" tint="#ECF3E1" ink="#3B592A" />  */
export default function BoxFace({
  tint,
  ink,
  tone,
  label,
  className,
  svgClassName,
}: {
  tint?: string;
  ink?: string;
  tone?: "green";
  label?: string;
  className?: string;
  svgClassName?: string;
}) {
  return (
    <span
      className={className}
      aria-hidden={label ? undefined : "true"}
      dangerouslySetInnerHTML={{ __html: boxFace({ tint, ink, tone, label, cls: svgClassName }) }}
    />
  );
}
