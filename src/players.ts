export const colors = [
  "#ffc69f",
  "#adcffc",
  "#d7c0fa",
  "#97dec5",
  "#ffd574",
  "#ffb3c2",
  "#b6dded",
  "#d3e788",
];
export type Player = { id: string; name: string; color: string };
export const uid = () => crypto.randomUUID();
export const guest = (i: number): Player => ({
  id: uid(),
  name: "Joueur " + (i + 1),
  color: colors[i % colors.length],
});
export const initials = (name: string) =>
  name.match(/^Joueur (\d+)$/)?.[1] ||
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => Array.from(s)[0])
    .join("")
    .toUpperCase();
