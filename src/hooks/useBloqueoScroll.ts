import { useEffect } from "react";

/** Bloquea el scroll del fondo mientras `abierto` es true y restaura el valor previo al cerrar. */
export function useBloqueoScroll(abierto: boolean) {
    useEffect(() => {
        if (!abierto) return;
        const previo = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = previo; };
    }, [abierto]);
}
