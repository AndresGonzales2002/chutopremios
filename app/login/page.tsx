"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [dni, setDni] = useState("");
  const [celular, setCelular] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  const iniciarSesion = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const dniLimpio = dni.trim();
    const celularLimpio = celular.trim();

    if (dniLimpio.length !== 8) {
      setMensaje("El DNI debe tener 8 dígitos.");
      return;
    }

    if (celularLimpio.length !== 9) {
      setMensaje("El celular debe tener 9 dígitos.");
      return;
    }

    setCargando(true);
    setMensaje("Buscando usuario...");

    const { data, error } = await supabase
      .from("usuarios")
      .select("id, nombre_completo, dni, celular")
      .eq("dni", dniLimpio)
      .eq("celular", celularLimpio)
      .single();

    setCargando(false);

    if (error || !data) {
      console.error("Error login:", error);
      setMensaje("No encontramos un usuario con ese DNI y celular.");
      return;
    }

    localStorage.setItem("chutopremios_usuario_id", data.id);
    localStorage.setItem("chutopremios_nombre", data.nombre_completo);

    router.push(`/tickets?usuario=${data.id}`);
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[url('/candidatos/fondo-naranja-verde1.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white sm:px-8 lg:px-10">
      {/* Fondo */}
      <div className="absolute inset-0 z-0 bg-black/10" />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05),rgba(7,17,11,0.22)_92%)]" />

      {/* Franjas superiores */}
      <div className="absolute left-0 top-0 z-0 h-2 w-full bg-gradient-to-r from-orange-300 via-amber-400 to-green-400" />
      <div className="absolute left-0 top-2 z-0 h-1.5 w-full bg-gradient-to-r from-green-400 via-yellow-300 to-orange-400 opacity-90" />

      {/* Decoraciones */}
      <div className="pointer-events-none absolute left-[-70px] top-32 z-0 h-44 w-44 rounded-full border-[18px] border-orange-300/25" />
      <div className="pointer-events-none absolute right-[-60px] top-44 z-0 h-40 w-40 rounded-full border-[16px] border-green-300/25" />
      <div className="pointer-events-none absolute bottom-24 left-12 z-0 h-28 w-28 rotate-45 rounded-[2rem] border-[12px] border-yellow-300/25" />

      <section className="relative z-10 w-full max-w-md">
        <div className="overflow-hidden rounded-[2.5rem] border border-orange-300/40 bg-gradient-to-br from-orange-300/25 via-[#102016]/85 to-green-300/20 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.38),0_0_34px_rgba(249,115,22,0.22),0_0_34px_rgba(34,197,94,0.18)] backdrop-blur-xl ring-1 ring-white/25 sm:p-8">
          {/* Encabezado */}
          <div className="text-center">
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-orange-300/45 bg-gradient-to-br from-orange-300 via-yellow-300 to-green-300 text-3xl shadow-[0_16px_35px_rgba(249,115,22,0.32)]">
              🎟️
            </div>

            <p className="text-sm font-black uppercase tracking-[0.28em] text-orange-200">
              ChutoPremios
            </p>

            <h1 className="mt-3 text-4xl font-black leading-tight text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
              Iniciar
              <span className="block bg-gradient-to-r from-orange-300 via-yellow-200 to-green-300 bg-clip-text text-transparent">
                sesión
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-white/80">
              Ingresa con tu DNI y número de celular para revisar tus tickets,
              comprobantes, resultados y premios.
            </p>
          </div>

          {/* Formulario */}
          <form className="mt-8 space-y-5" onSubmit={iniciarSesion}>
            <div>
              <label className="mb-2 block text-sm font-black text-white/90">
                DNI
              </label>

              <input
                type="text"
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))}
                maxLength={8}
                placeholder="Ingresa tu DNI"
                className="w-full rounded-2xl border border-white/15 bg-white px-4 py-4 font-semibold text-[#17091f] shadow-[0_8px_22px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-black text-white/90">
                Número de celular
              </label>

              <input
                type="text"
                value={celular}
                onChange={(e) =>
                  setCelular(e.target.value.replace(/\D/g, ""))
                }
                maxLength={9}
                placeholder="Ejemplo: 987654321"
                className="w-full rounded-2xl border border-white/15 bg-white px-4 py-4 font-semibold text-[#17091f] shadow-[0_8px_22px_rgba(0,0,0,0.18)] outline-none transition focus:border-green-300 focus:ring-4 focus:ring-green-300/25"
                required
              />
            </div>

            {mensaje && (
              <div className="rounded-2xl border border-orange-300/30 bg-orange-300/15 p-4 text-center text-sm font-semibold text-orange-100 shadow-[0_10px_25px_rgba(249,115,22,0.16)]">
                {mensaje}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="cp-btn-pulse w-full rounded-2xl bg-gradient-to-r from-orange-300 via-amber-400 to-green-400 px-6 py-4 font-black text-[#07110b] shadow-[0_18px_42px_rgba(249,115,22,0.30),0_0_24px_rgba(34,197,94,0.18)] transition hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="relative z-10">
                {cargando ? "Ingresando..." : "Ingresar"}
              </span>
            </button>
          </form>

          {/* Ir a participar */}
          <div className="mt-8 rounded-[2rem] border border-orange-300/35 bg-orange-300/15 p-5 text-center shadow-[0_14px_30px_rgba(249,115,22,0.16)] backdrop-blur">
            <p className="text-sm text-white/75">¿Aún no participaste?</p>

            <Link
              href="/#participa"
              className="mt-3 inline-flex w-full items-center justify-center rounded-2xl border border-orange-300/35 bg-orange-300/15 px-5 py-3 font-black text-orange-100 transition hover:bg-orange-300 hover:text-[#17091f]"
            >
              Ir a Participa
            </Link>
          </div>

          {/* Admin */}
          <div className="mt-5 rounded-[2rem] border border-green-300/35 bg-green-300/15 p-5 shadow-[0_14px_30px_rgba(34,197,94,0.16)] backdrop-blur">
            <p className="text-center text-sm font-semibold text-green-100/90">
              Acceso exclusivo para administrador
            </p>

            <Link
              href="/admin-login"
              className="mt-3 block w-full rounded-2xl border border-green-300/35 bg-green-300/15 px-5 py-3 text-center font-black text-green-100 shadow-lg transition hover:border-orange-300/45 hover:bg-gradient-to-r hover:from-green-400/30 hover:via-yellow-300/25 hover:to-orange-400/30 hover:text-white"
            >
              Entrar como administrador
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs leading-5 text-white/70 drop-shadow-[0_3px_10px_rgba(0,0,0,0.35)]">
          Usa los mismos datos registrados al momento de participar.
        </p>
      </section>
    </main>
  );
}