import { ICONS, type IconName } from "@/lib/stb/icons";

/** A Lucide-style stroke icon (site.js iconSVG). Decorative (aria-hidden).
    Server- or client-safe. Default class "step-icon", like the original. */
export default function Icon({
  name,
  size = 20,
  className = "step-icon",
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
