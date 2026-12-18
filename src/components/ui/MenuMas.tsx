import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, type LucideIcon } from "lucide-react";

/**
 * Menú «⋯» para acciones secundarias. Las acciones de peligro (eliminar, archivar)
 * van al final, en rojo y separadas, para que no se toquen por error.
 */
export type AccionMenu = { label: string; icono: LucideIcon; onClick: () => void; peligro?: boolean; oculto?: boolean; deshabilitado?: boolean };

export default function MenuMas({ acciones, tema = "oscuro", etiqueta = "Más acciones", boton, alinear = "derecha" }: {
  acciones: AccionMenu[];
  tema?: "claro" | "oscuro";
  etiqueta?: string;
  /** Contenido del botón (por defecto, el icono «⋯»). */
  boton?: ReactNode;
  alinear?: "derecha" | "izquierda";
}) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // El menú se dibuja fuera de la tarjeta/tabla (portal) para que nunca quede recortado.
  const [pos, setPos] = useState<{ top: number; left: number; arriba: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!abierto || !ref.current) { setPos(null); return; }
    const calcular = () => {
      const r = ref.current!.getBoundingClientRect();
      const alto = menuRef.current?.offsetHeight ?? 220;
      const ancho = menuRef.current?.offsetWidth ?? 220;
      const arriba = r.bottom + alto + 8 > window.innerHeight && r.top > alto + 8;
      const left = alinear === "derecha" ? Math.max(8, r.right - ancho) : Math.min(r.left, window.innerWidth - ancho - 8);
      setPos({ top: arriba ? r.top - alto - 6 : r.bottom + 6, left, arriba });
    };
    calcular();
    const id = requestAnimationFrame(calcular);
    window.addEventListener("scroll", calcular, true);
    window.addEventListener("resize", calcular);
    return () => { cancelAnimationFrame(id); window.removeEventListener("scroll", calcular, true); window.removeEventListener("resize", calcular); };
  }, [abierto, alinear]);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node) && !menuRef.current?.contains(e.target as Node)) setAbierto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setAbierto(false); } };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", esc, true);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", esc, true); };
  }, [abierto]);

  const visibles = acciones.filter((a) => !a.oculto);
  const normales = visibles.filter((a) => !a.peligro);
  const peligro = visibles.filter((a) => a.peligro);
  if (!visibles.length) return null;
  const oscuro = tema === "oscuro";
  const item = (a: AccionMenu) => (
    <button key={a.label} role="menuitem" disabled={a.deshabilitado}
      onClick={(e) => { e.stopPropagation(); setAbierto(false); a.onClick(); }}
      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-bold text-left disabled:opacity-50 ${a.peligro
        ? (oscuro ? "text-red-400 hover:bg-red-950/50" : "text-red-700 hover:bg-red-50")
        : (oscuro ? "text-zinc-200 hover:bg-zinc-800" : "text-zinc-700 hover:bg-zinc-100")}`}>
      <a.icono className="w-4 h-4 shrink-0" />{a.label}
    </button>
  );

  return (
    <div ref={ref} className="relative" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-haspopup="menu" aria-expanded={abierto} aria-label={etiqueta} title={etiqueta}
        className={boton ? "" : `w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${oscuro ? "bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"}`}>
        {boton ?? <MoreHorizontal className="w-5 h-5" />}
      </button>
      {abierto && createPortal(
        <div ref={menuRef} role="menu" onClick={(e) => e.stopPropagation()} style={{ position: "fixed", top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
          className={`z-70 min-w-52 max-w-[calc(100vw-16px)] rounded-xl border p-1.5 shadow-xl ${oscuro ? "bg-zinc-900 border-zinc-700" : "bg-white border-zinc-200"}`}>
          {normales.map(item)}
          {peligro.length > 0 && normales.length > 0 && <div className={`my-1 h-px ${oscuro ? "bg-zinc-800" : "bg-zinc-100"}`} />}
          {peligro.map(item)}
        </div>,
        document.body,
      )}
    </div>
  );
}
