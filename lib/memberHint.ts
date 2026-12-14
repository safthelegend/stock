export function rememberMember(on: boolean) {
  try {
    if (on) localStorage.setItem("stb-member", "1");
    else localStorage.removeItem("stb-member");
    window.dispatchEvent(new Event("stb-member"));
  } catch {
    /* storage blocked (e.g. some private modes): the button just stays "Sign in" */
  }
}
