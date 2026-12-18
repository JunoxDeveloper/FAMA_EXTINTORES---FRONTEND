import { useState } from "react";
import type { Socket } from "socket.io-client";
import toast from "react-hot-toast";
import { confirmar } from "../../../components/ui/Notificaciones";

/** Igual que en el servidor: mínimo 8 caracteres, sin reglas de combinación. */
export const CLAVE_MINIMA = 8;

export function useUsuarios(socket: Socket | null, role: string) {
  const [usersModal, setUsersModal] = useState(false);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userForm, setUserForm] = useState({ username: "", password: "", displayName: "", role: "worker" as string });
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [savingUser, setSavingUser] = useState(false);
  const [userError, setUserError] = useState("");
  const [claveFabrica, setClaveFabrica] = useState(false);

  const openUsersModal = () => {
    if (!socket || role !== "boss") return;
    socket.emit("auth:users:list", { role }, (res: any) => {
      if (res?.success) { setUsersList(res.users); setClaveFabrica(!!res.claveFabrica); }
    });
    setUserForm({ username: "", password: "", displayName: "", role: "worker" });
    setEditingUserId(null);
    setUserError("");
    setUsersModal(true);
  };

  const saveUser = () => {
    if (!socket) return;
    setSavingUser(true);
    setUserError("");
    if (userForm.password && userForm.password.length < CLAVE_MINIMA) {
      setSavingUser(false); setUserError(`La contraseña debe tener al menos ${CLAVE_MINIMA} caracteres`); return;
    }

    if (editingUserId) {
      socket.emit("auth:users:update", {
        role,
        userId: editingUserId,
        username: userForm.username || undefined,
        password: userForm.password || undefined,
        displayName: userForm.displayName || undefined,
        newRole: userForm.role as any,
      }, (res: any) => {
        setSavingUser(false);
        if (res?.success) {
          toast.success("Usuario actualizado");
          setEditingUserId(null);
          setUserForm({ username: "", password: "", displayName: "", role: "worker" });
          socket!.emit("auth:users:list", { role }, (r: any) => {
            if (r?.success) setUsersList(r.users);
          });
        } else setUserError(res?.error || "Error");
      });
    } else {
      if (!userForm.username || !userForm.password) { setSavingUser(false); setUserError("Usuario y contraseña requeridos"); return; }
      socket.emit("auth:users:create", {
        role,
        username: userForm.username,
        password: userForm.password,
        displayName: userForm.displayName,
        newRole: userForm.role as any,
      }, (res: any) => {
        setSavingUser(false);
        if (res?.success) {
          toast.success("Usuario creado");
          setUserForm({ username: "", password: "", displayName: "", role: "worker" });
          socket!.emit("auth:users:list", { role }, (r: any) => {
            if (r?.success) setUsersList(r.users);
          });
        } else setUserError(res?.error || "Error");
      });
    }
  };

  const deleteUser = async (userId: string) => {
    if (!socket) return;
    const ok = await confirmar({ titulo: "¿Eliminar este usuario?", mensaje: "Perderá el acceso a la aplicación.", textoConfirmar: "Eliminar", peligro: true });
    if (!ok) return;
    socket.emit("auth:users:delete", { role, userId }, (res: any) => {
      if (!res?.success) toast.error(res?.error || "No se pudo eliminar el usuario");
      if (res?.success) {
        toast.success("Usuario eliminado");
        socket!.emit("auth:users:list", { role }, (r: any) => {
          if (r?.success) setUsersList(r.users);
        });
      }
    });
  };

  return {
    usersModal,
    setUsersModal,
    usersList,
    userForm,
    setUserForm,
    editingUserId,
    setEditingUserId,
    savingUser,
    userError,
    claveFabrica,
    openUsersModal,
    saveUser,
    deleteUser,
  };
}
