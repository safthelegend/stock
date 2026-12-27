/* Each school's logo background, so its page can carry the same color. The
   keys are the logos in public/assets/schools/stocky/. `ink` is whichever of
   black or white reads better on it. */
const COLORS: Record<string, { bg: string; ink: string }> = {
  aviation: { bg: "#ffd101", ink: "#000000" },
  "bard-queens": { bg: "#c4162a", ink: "#ffffff" },
  bayside: { bg: "#1d4fa8", ink: "#ffffff" },
  "bronx-science": { bg: "#007060", ink: "#ffffff" },
  "brooklyn-latin": { bg: "#460866", ink: "#ffffff" },
  "brooklyn-tech": { bg: "#172863", ink: "#ffffff" },
  bryant: { bg: "#1246d6", ink: "#ffffff" },
  cardozo: { bg: "#16295e", ink: "#ffffff" },
  "clara-barton": { bg: "#e3a21a", ink: "#000000" },
  ctea: { bg: "#161414", ink: "#ffffff" },
  hospitality: { bg: "#0f6b66", ink: "#ffffff" },
  "james-madison": { bg: "#151515", ink: "#ffffff" },
  "john-adams": { bg: "#21264d", ink: "#ffffff" },
  midwood: { bg: "#1e2bc9", ink: "#ffffff" },
  "new-hyde-park": { bg: "#2a36b8", ink: "#ffffff" },
  "rachel-carson": { bg: "#111a57", ink: "#ffffff" },
  "scholars-academy": { bg: "#7fbce8", ink: "#000000" },
  stuy: { bg: "#d5282a", ink: "#ffffff" },
  wellspring: { bg: "#5fc0c6", ink: "#000000" },
  whitney: { bg: "#ba9f63", ink: "#000000" },
};
export const schoolColor = (id: string) => COLORS[id] || { bg: "#2e5a22", ink: "#ffffff" };
