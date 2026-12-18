import { Building, Pencil, X } from "lucide-react";
import CampoDistrito from "../ui/CampoDistrito";
import type { Sede } from "../../types";
import { ModalField, modalInput } from "../ui/ModalCampos";
import { useTeclaEscape } from "../../hooks/useTeclaEscape";
import { useBloqueoScroll } from "../../hooks/useBloqueoScroll";

type Props = {
  isOpen: boolean;
  form: Sede | null;
  setForm: React.Dispatch<React.SetStateAction<Sede | null>>;
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
};

export default function SedeModal({ isOpen, form, setForm, onClose, onSave, saving }: Props) {
  useTeclaEscape(isOpen && !saving, onClose);
  useBloqueoScroll(isOpen);
  if (!isOpen || !form) return null;
  const setF = (k: keyof Sede, v: string) => setForm((p) => p ? { ...p, [k]: v } : p);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label={form.id ? "Editar sede" : "Nueva sede"}>
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            {form.id ? <Pencil className="w-5 h-5 text-red-500" /> : <Building className="w-5 h-5 text-red-500" />}
            {form.id ? "Editar Sede" : "Nueva Sede"}
          </h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300" aria-label="Cerrar"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4">
          <ModalField label="Nombre de la Sede" full>
            <input className={modalInput} value={form.nombre} onChange={(e) => setF("nombre", e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && form.nombre && !saving) onSave(); }} placeholder="Ej: Sede Lima" autoFocus />
          </ModalField>
          <ModalField label="Dirección" full>
            <input className={modalInput} value={form.direccion || ""} onChange={(e) => setF("direccion", e.target.value)} />
          </ModalField>
          <ModalField label="Distrito">
            <CampoDistrito className={modalInput} value={form.distrito || ""} onChange={(v) => setF("distrito", v)} tema="oscuro" />
          </ModalField>
        </div>
        <div className="px-6 py-4 border-t border-zinc-800 flex gap-3 justify-end">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-zinc-700 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">Cancelar</button>
          <button onClick={onSave} disabled={saving || !form.nombre} className="px-6 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-sm font-bold text-white disabled:opacity-50">
            {saving ? "Guardando..." : "Guardar Sede"}
          </button>
        </div>
      </div>
    </div>
  );
}
