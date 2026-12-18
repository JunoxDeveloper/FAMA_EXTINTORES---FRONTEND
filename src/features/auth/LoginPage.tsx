import { useState } from "react";
import { io } from "socket.io-client";
import { BACKEND_URL, cargarBackendUrl } from "../../config/backend";
import { guardarSesion } from "../../config/sesion";
import type { Usuario } from "../../types";

export default function LoginPage({ onLogin }: { onLogin: (user: Usuario) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!username || !password) return;
    setLoading(true);
    setError("");

    await cargarBackendUrl();
    const s = io(BACKEND_URL);
    s.on("connect", () => {
      s.emit("auth:login", { username, password }, (res: any) => {
        setLoading(false);
        s.disconnect();
        if (res?.success) {
          const usuario = { ...res.user, token: res.token };
          guardarSesion(usuario);
          onLogin(usuario);
        } else {
          setError(res?.error || "Error de autenticación");
        }
      });
    });
    s.on("connect_error", () => {
      setLoading(false);
      setError("No se pudo conectar al servidor");
      s.disconnect();
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black tracking-[5px] text-white">FAMA</h1>
          <p className="text-red-500 text-xs font-semibold tracking-[6px] uppercase mt-1">Extintores</p>
        </div>

        <form
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4"
          onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="login-usuario" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Usuario</label>
            <input
              id="login-usuario"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-200 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20 transition-colors"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ingresa tu usuario"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="login-password" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Contraseña</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-200 focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20 transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p role="alert" className="text-red-400 text-xs font-semibold bg-red-950/40 border border-red-900/60 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !username || !password}
            className="w-full py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white font-bold text-sm disabled:opacity-50 transition-colors mt-2 focus:outline-none focus:ring-2 focus:ring-red-500/40"
          >
            {loading ? "Verificando..." : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}
