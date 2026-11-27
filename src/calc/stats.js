import { SCALE, TEAMS } from "./constants.js";
export function computeStats(zone, players, thresholds) {
  if (!zone) return null;
  const areaM2 = (zone.w / SCALE) * (zone.h / SCALE);
  const inside = players.filter(
    (p) => p.x >= zone.x && p.x <= zone.x + zone.w && p.y >= zone.y && p.y <= zone.y + zone.h
  );
  const insideByTeam = Object.fromEntries(
    [...TEAMS.map((t) => t.key), "comodin"].map((k) => [k, inside.filter((p) => p.team === k).length])
  );
  const eii = inside.length > 0 ? areaM2 / inside.length : null;
  const poseedores = inside.filter((p) => p.role === "poseedor").length;
  const defensores = inside.filter((p) => p.role === "defensor").length;
  const minSide = Math.min(zone.w / SCALE, zone.h / SCALE);
  const teamCount = Math.max(0, ...Object.values(insideByTeam));
  const playerBand = teamCount === 0 ? null : teamCount <= 2 ? 0 : teamCount <= 4 ? 1 : teamCount <= 7 ? 2 : 3;
  const eiiBand = eii === null ? null : eii < 50 ? 0 : eii < 100 ? 1 : eii < 200 ? 2 : 3;
  const outOfTable = teamCount > 10;
  const pocos = playerBand !== null && playerBand <= 1;
  const pequeno = eiiBand !== null && eiiBand <= 1;
  const quadrant =
    playerBand === null || eiiBand === null
      ? null
      : pocos && pequeno
      ? "fuerza"
      : pocos && !pequeno
      ? "resistencia"
      : !pocos && pequeno
      ? "recuperatorio"
      : "velocidad";
  const velocidadDominante = quadrant === "velocidad";
  const hsrDistOk = minSide >= thresholds.minDistHSR;
  const hsrActive = velocidadDominante && hsrDistOk;
  const sprintDistOk = minSide >= thresholds.minDistSprint;
  const sprintActive = velocidadDominante && sprintDistOk;
  const velmaxDistOk = minSide >= thresholds.minDistVelMax;
  const velmaxActive = velocidadDominante && velmaxDistOk;
  return {
    areaM2, inside, insideByTeam, eii, minSide, teamCount, poseedores, defensores,
    playerBand, eiiBand, quadrant, hsrActive, sprintActive, velmaxActive,
    caveatForma: velocidadDominante && !hsrDistOk,
    caveatSinInteraccion: inside.length === 1,
    caveatFueraDeTabla: outOfTable,
  };
}
