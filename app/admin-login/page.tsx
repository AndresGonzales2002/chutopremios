"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();

  const [clave, setClave] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  const ingresarAdmin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!clave.trim()) {
      setMensaje("Ingresa la clave del administrador.");
      return;
    }

    setCargando(true);
    setMensaje("Verificando acceso...");

    try {
      const respuesta = await fetch("/api/admin-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password: clave.trim(),
        }),
      });

      const data = await respuesta.json();

      if (!respuesta.ok || !data.ok) {
        setMensaje(data.message || "Clave incorrecta.");
        setCargando(false);
        return;
      }

      setMensaje("Acceso concedido.");
      router.push("/admin");
      router.refresh();
    } catch (error) {
      console.error("Error al iniciar sesión admin:", error);
      setMensaje("No se pudo iniciar sesión como administrador.");
      setCargando(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070313] px-5 py-16 text-white sm:px-8 lg:px-10">
      {/* Fondo más vivo */}
      <div className="absolute inset-0 -z-30 bg-[#070313]" />
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_top_left,#facc15_0,transparent_34%),radial-gradient(circle_at_top_right,#ec4899_0,transparent_32%),radial-gradient(circle_at_bottom_left,#22c55e_0,transparent_30%),radial-gradient(circle_at_bottom_right,#8b5cf6_0,transparent_38%)] opacity-90" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(7,3,19,0.08),#070313_95%)]" />

      {/* Franjas superiores */}
      <div className="absolute left-0 top-0 h-2 w-full bg-gradient-to-r from-yellow-300 via-pink-500 to-purple-600" />
      <div className="absolute left-0 top-2 h-1.5 w-full bg-gradient-to-r from-purple-600 via-sky-400 to-yellow-300 opacity-90" />

      {/* Decoraciones */}
      <div className="pointer-events-none absolute left-[-80px] top-28 h-48 w-48 animate-[cpFloat_7s_ease-in-out_infinite] rounded-full border-[18px] border-yellow-300/20" />
      <div className="pointer-events-none absolute right-[-70px] top-44 h-44 w-44 animate-[cpFloat_8s_ease-in-out_infinite] rounded-full border-[16px] border-pink-300/20" />
      <div className="pointer-events-none absolute bottom-20 left-16 h-32 w-32 animate-[cpSpinSlow_18s_linear_infinite] rounded-[2rem] border-[12px] border-purple-300/20" />

      <section className="relative z-10 w-full max-w-md">
        <div className="overflow-hidden rounded-[2.5rem] border border-white/10 bg-white/[0.11] p-6 shadow-[0_25px_90px_rgba(0,0,0,0.42)] backdrop-blur-xl sm:p-8">
          <div className="text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-yellow-300/30 bg-yellow-300/15 text-3xl shadow-lg">
              🛡️
            </div>

            <p className="mt-5 text-sm font-black uppercase tracking-[0.28em] text-yellow-300">
              ChutoPremios
            </p>

            <h1 className="mt-3 text-4xl font-black leading-tight text-white">
              Acceso
              <span className="block bg-gradient-to-r from-yellow-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
                administrador
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-white/70">
              Ingresa la clave para acceder al panel administrativo y gestionar
              tickets, comprobantes, votos, configuración y premios.
            </p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={ingresarAdmin}>
            <div>
              <label className="mb-2 block text-sm font-black text-white/80">
                Clave de administrador
              </label>

              <input
                type="password"
                value={clave}
                onChange={(e) => {
                  setClave(e.target.value);
                  setMensaje("");
                }}
                placeholder="Ingresa la clave"
                className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 font-semibold text-[#17091f] outline-none transition focus:border-yellow-300 focus:ring-4 focus:ring-yellow-300/20"
                required
              />
            </div>

            {mensaje && (
              <div className="rounded-2xl border border-yellow-300/20 bg-yellow-300/10 p-4 text-center text-sm font-semibold text-yellow-100">
                {mensaje}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="cp-btn-pulse w-full rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-4 font-black text-[#17091f] shadow-[0_18px_45px_rgba(245,158,11,0.35)] transition hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="relative z-10">
                {cargando ? "Ingresando..." : "Ingresar al panel"}
              </span>
            </button>
          </form>

          <div className="mt-6 rounded-[2rem] border border-white/10 bg-black/20 p-5 text-center">
            <p className="text-sm text-white/55">
              ¿Quieres volver a la página principal?
            </p>

            <Link
              href="/"
              className="mt-3 inline-flex w-full items-center justify-center rounded-2xl border border-pink-300/25 bg-pink-300/10 px-5 py-3 font-black text-pink-100 transition hover:border-yellow-300/40 hover:bg-gradient-to-r hover:from-pink-500/25 hover:via-purple-500/25 hover:to-yellow-300/20 hover:text-yellow-100"
            >
              Volver al inicio
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs leading-5 text-white/45">
          Acceso privado para administración de ChutoPremios.
        </p>
      </section>
    </main>
  );
}