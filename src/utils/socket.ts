import type { Socket } from "socket.io-client";

/**
 * Emite un evento con acuse y devuelve una promesa: resuelve si `res.success` es verdadero
 * y rechaza con el `error` del servidor (o por tiempo de espera agotado).
 */
export const emitir = <T,>(socket: Socket, evento: string, datos: unknown = {}, timeout = 30000) =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("El servidor no respondió")), timeout);
    socket.emit(evento, datos, (res: { success?: boolean; error?: string }) => {
      clearTimeout(t);
      if (res?.success) resolve(res as T);
      else reject(new Error(res?.error || "Error del servidor"));
    });
  });
