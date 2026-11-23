/** The study room is a focus view: no app sidebar, top bar or bottom nav. */
export function isRoomView(pathname: string | null): boolean {
  return !!pathname && /^\/app\/room\/[^/]+\/?$/.test(pathname);
}
