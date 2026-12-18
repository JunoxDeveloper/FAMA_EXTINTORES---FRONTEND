import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { sanitizarHtmlBold } from "../utils/parrafo";

/** Selector de segmento (filtros de tipo de certificado, identificación, etc.). */
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="grid gap-1 bg-zinc-950 border border-zinc-800 rounded-xl p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-2 py-2 rounded-lg text-[11px] font-bold leading-tight transition-all ${value === opt.value ? "bg-red-700 text-white shadow-sm" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/** Chip para activar/desactivar una columna de la tabla del certificado. */
export function ColumnaChip({ activa, label, ayuda, onToggle }: { activa: boolean; label: string; ayuda: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={ayuda}
      className={`flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-full text-xs font-bold border transition-all ${activa ? "bg-red-700/90 border-red-600 text-white shadow-sm" : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"}`}
    >
      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs shrink-0 ${activa ? "bg-white text-red-700" : "border border-zinc-600"}`}>
        {activa && <Check className="w-3 h-3" strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}

/** Editor del párrafo del certificado con soporte de negrita (contentEditable + execCommand). */
export function EditorParrafo({ valorInicial, onChange }: { valorInicial: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const cambioPropio = useRef(false);
  const [negritaActiva, setNegritaActiva] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    if (cambioPropio.current) {
      cambioPropio.current = false;
      return;
    }
    ref.current.innerHTML = valorInicial;
  }, [valorInicial]);

  const actualizarEstadoNegrita = () => {
    try { setNegritaActiva(document.queryCommandState("bold")); } catch { /* navegador sin soporte */ }
  };

  const handleInput = () => {
    if (!ref.current) return;
    const html = sanitizarHtmlBold(ref.current.innerHTML);
    cambioPropio.current = true;
    onChange(html);
    actualizarEstadoNegrita();
  };

  const aplicarNegrita = () => {
    ref.current?.focus();
    document.execCommand("bold");
    handleInput();
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl p-1.5 w-fit">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={aplicarNegrita}
          title="Negrita (aplica al texto seleccionado)"
          className={`w-9 h-9 rounded-lg flex items-center justify-center font-serif text-base font-black transition-all ${negritaActiva ? "bg-red-700 text-white" : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"}`}
        >
          B
        </button>
        <span className="text-xs text-zinc-500 px-2">Selecciona texto y pulsa para poner o quitar negrita</span>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onMouseUp={actualizarEstadoNegrita}
        onKeyUp={actualizarEstadoNegrita}
        className="min-h-32 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 leading-relaxed focus:outline-none focus:border-red-600"
      />
    </div>
  );
}
