/** Loads a page from scratch, so the browser picks up a new session and saved theme. */
export function hardNavigate(path: string) {
  window.location.assign(path);
}
