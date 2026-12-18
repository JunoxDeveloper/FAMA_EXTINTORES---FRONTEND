import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { BookOpen, Check, Plus, Trash2, X } from "lucide-react";
import { confirmar } from "../../../components/ui/Notificaciones";
import { useTeclaEscape } from "../../../hooks/useTeclaEscape";
import { useBloqueoScroll } from "../../../hooks/useBloqueoScroll";
import ScrollableRow from "../../../components/ui/ScrollableRow";

export default function CatalogosModal({ isOpen, onClose, catalogs, socket, userRole, comoPagina = false }: any) {
  const [activeTab, setActiveTab] = useState("marca");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [archivedItems, setArchivedItems] = useState<any[]>([]);
  const [newValue, setNewValue] = useState("");

  useEffect(() => {
    if (isOpen && socket) {
      socket.emit("catalog:deleted:list", { role: userRole }, (res: any) => {
        if (res?.success) setArchivedItems(res.list);
      });
    }
  }, [isOpen, catalogs, socket, userRole]);

  useTeclaEscape(isOpen && !comoPagina, onClose);
  useBloqueoScroll(isOpen && !comoPagina);

  if (!isOpen) return null;

  const notificar = (exito: string) => (res: any) => {
    if (res?.success) toast.success(exito);
    else toast.error(res?.error || "No se pudo completar la acción");
  };

  const recargarArchivados = () => {
    socket.emit("catalog:deleted:list", { role: userRole }, (res: any) => {
      if (res?.success) setArchivedItems(res.list);
    });
  };

  const TABS = [
    { id: "marca", label: "Marcas" },
    { id: "agente", label: "Agentes" },
    { id: "motivo_baja", label: "Motivos Baja" },
    { id: "servicio_extra", label: "Servicios Extra" },
    { id: "categoria_inventario", label: "Categorías Inventario" },
    { id: "capacidad", label: "Calidad de Polvo" },
    { id: "etiqueta_certificado", label: "Normas y Etiquetas de Certificado" },
  ];

  const getList = () => {
    let items = [];
    if (showArchived) {
      items = archivedItems.filter(i => i.type === activeTab);
    } else {
      if (activeTab === "marca") items = catalogs.marcas || [];
      else if (activeTab === "agente") items = catalogs.agentes || [];
      else if (activeTab === "motivo_baja") items = catalogs.motivosBaja || [];
      else if (activeTab === "servicio_extra") items = catalogs.serviciosExtra || [];
      else if (activeTab === "categoria_inventario") items = catalogs.categoriasInventario || [];
      else if (activeTab === "capacidad") items = catalogs.capacidades || [];
      else if (activeTab === "etiqueta_certificado") items = catalogs.etiquetasCertificado || [];
    }

    return [...items].sort((a, b) => (a.value || "").localeCompare(b.value || "", "es"));
  };

  const handleCreate = () => {
    if (!newValue.trim()) return;
    socket.emit("catalog:create", { role: userRole, type: activeTab, value: newValue.trim() }, notificar(`"${newValue.trim()}" agregado`));
    setNewValue("");
  };

  const handleSave = (id: number) => {
    if (!editValue.trim()) return;
    socket.emit("catalog:update", { role: userRole, id, value: editValue.trim() }, notificar("Cambios guardados"));
    setEditingId(null);
  };

  const handleSoftDelete = async (id: number) => {
    const ok = await confirmar({ titulo: "¿Archivar este elemento?", mensaje: "Ya no aparecerá en las opciones del formulario.", textoConfirmar: "Archivar" });
    if (!ok) return;
    socket.emit("catalog:softDelete", { role: userRole, id }, notificar("Elemento archivado"));
  };

  const handleRestore = (id: number) => {
    socket.emit("catalog:restore", { role: userRole, id }, (res: any) => {
      notificar("Elemento restaurado")(res);
      recargarArchivados();
    });
  };

  const handleHardDelete = async (id: number) => {
    const ok = await confirmar({ titulo: "¿Eliminar permanentemente?", mensaje: "Esta acción destruirá el registro de la base de datos.", textoConfirmar: "Eliminar para siempre", peligro: true });
    if (!ok) return;
    socket.emit("catalog:hardDelete", { role: userRole, id }, (res: any) => {
      notificar("Elemento eliminado")(res);
      if (showArchived) recargarArchivados();
    });
  };

  return (
    <div className={comoPagina ? "" : "fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"} role={comoPagina ? undefined : "dialog"} aria-modal={comoPagina ? undefined : true} aria-label={comoPagina ? undefined : "Gestión de catálogos"}>
      <div className={comoPagina ? "bg-zinc-900/40 border border-zinc-800/60 rounded-2xl w-full flex flex-col" : "bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"}>
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50 shrink-0">
          <div className="flex items-center gap-4">
            {comoPagina ? <h1 className="text-xl font-black text-white flex items-center gap-2.5"><BookOpen className="w-5 h-5 text-red-500" />Catálogos</h1> : <h3 className="text-lg font-black text-white flex items-center gap-2"><BookOpen className="w-5 h-5 text-red-500" />Gestión de Catálogos</h3>}
            {archivedItems.some(i => i.type === activeTab) && (
              <button
                onClick={() => setShowArchived(!showArchived)}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all ${showArchived ? "bg-red-950/50 border-red-900/50 text-red-400" : "bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white"}`}
              >
                {showArchived ? "Ocultar Archivados" : "Ver Archivados"}
              </button>
            )}
          </div>
          {!comoPagina && <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-500 hover:text-white transition-colors" aria-label="Cerrar"><X className="w-4 h-4" /></button>}
        </div>

        <div className="p-4 bg-zinc-900/20 border-b border-zinc-800 shrink-0">
          <ScrollableRow className="gap-2" botonesSiempreVisibles>
            {TABS.map(t => (
              <button key={t.id} onClick={() => { setActiveTab(t.id); setEditingId(null); setShowArchived(false); }}
                className={`shrink-0 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === t.id ? "bg-red-600 text-white shadow-md" : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 border border-zinc-800"}`}>
                {t.label}
              </button>
            ))}
          </ScrollableRow>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
          {!showArchived && (
            <div className="flex items-center gap-2 mb-1">
              <input
                autoFocus
                className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-red-500"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Nuevo valor..."
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <button onClick={handleCreate} disabled={!newValue.trim()} className="flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white text-xs font-bold transition-all disabled:opacity-40 disabled:pointer-events-none"><Plus className="w-3.5 h-3.5" />Agregar</button>
            </div>
          )}
          {getList().map((item: any) => (
            <div key={item.id} className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${showArchived ? "bg-red-950/10 border-red-900/30" : "bg-zinc-900/40 border-zinc-800/60 hover:bg-zinc-900"}`}>
              {editingId === item.id && !showArchived ? (
                <input autoFocus className="flex-1 bg-zinc-950 border border-red-500/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500" value={editValue} onChange={(e) => setEditValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSave(item.id)} />
              ) : (
                <span className={`flex-1 text-sm font-bold truncate ${showArchived ? "text-zinc-500 line-through" : "text-zinc-200"}`}>{item.value}</span>
              )}

              <div className="flex items-center gap-1.5 shrink-0">
                {editingId === item.id && !showArchived ? (
                  <>
                    <button onClick={() => handleSave(item.id)} className="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white flex items-center justify-center transition-all" aria-label="Guardar"><Check className="w-4 h-4" /></button>
                    <button onClick={() => setEditingId(null)} className="w-8 h-8 rounded-lg bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white flex items-center justify-center transition-all" aria-label="Cancelar"><X className="w-4 h-4" /></button>
                  </>
                ) : showArchived ? (
                  <>
                    <button onClick={() => handleRestore(item.id)} className="px-3 py-1.5 rounded-lg bg-emerald-950/30 text-emerald-500 hover:bg-emerald-900/50 text-xs font-bold transition-all">Restaurar</button>
                    {userRole === "boss" && <button onClick={() => handleHardDelete(item.id)} className="w-8 h-8 rounded-lg border border-red-900/50 text-red-500 hover:bg-red-900 hover:text-white flex items-center justify-center transition-all text-xs" title="Eliminar Permanente" aria-label="Eliminar permanentemente"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </>
                ) : (
                  <>
                    <button onClick={() => { setEditingId(item.id); setEditValue(item.value); }} className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white text-xs font-bold transition-all">Editar</button>
                    <button onClick={() => handleSoftDelete(item.id)} className="px-3 py-1.5 rounded-lg bg-red-950/30 text-red-400 hover:bg-red-900/50 hover:text-red-300 text-xs font-bold transition-all" title="Archivar (para borrarlo para siempre, búscalo luego en «Ver archivados»)">Archivar</button>
                  </>
                )}
              </div>
            </div>
          ))}
          {getList().length === 0 && (
            <div className="text-center py-10 text-zinc-500 text-sm font-medium">No hay elementos {showArchived ? "archivados" : "activos"} en esta categoría.</div>
          )}
        </div>
      </div>
    </div>
  );
}
