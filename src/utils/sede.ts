/** Clave de filtro por sede que usan los payloads de `servicio:list` (igual que en el backend). */
export const claveSede = (sedeId?: string | null): string =>
  sedeId === undefined ? "__todas__" : sedeId === null ? "__sin_sede__" : sedeId;
