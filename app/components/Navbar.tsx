"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [nombre, setNombre] = useState<string | null>(null);
  const [seccionPendiente, setSeccionPendiente] = useState<string | null>(null);
  const [menuAbierto, setMenuAbierto] = useState(false);

  const cargarUsuario = () => {
    const idGuardado = localStorage.getItem("chutopremios_usuario_id");
    const nombreGuardado = localStorage.getItem("chutopremios_nombre");

    setUsuarioId(idGuardado);
    setNombre(nombreGuardado);
  };

  useEffect(() => {
    cargarUsuario();
    setMenuAbierto(false);
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/" && seccionPendiente) {
      setTimeout(() => {
        const elemento = document.getElementById(seccionPendiente);

        if (elemento) {
          elemento.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });

          window.history.replaceState(null, "", `/#${seccionPendiente}`);
        }

        setSeccionPendiente(null);
      }, 150);
    }
  }, [pathname, seccionPendiente]);

  const irASeccion = (id: string) => {
    setMenuAbierto(false);

    if (pathname !== "/") {
      setSeccionPendiente(id);
      router.push(`/#${id}`);
      return;
    }

    const elemento = document.getElementById(id);

    if (elemento) {
      elemento.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      window.history.replaceState(null, "", `/#${id}`);
    }
  };

  const irInicio = () => {
    setMenuAbierto(false);

    if (pathname !== "/") {
      router.push("/");
      return;
    }

    window.history.replaceState(null, "", "/");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    const estaAbajo = window.scrollY > 250;

    setTimeout(
      () => {
        window.dispatchEvent(new Event("reiniciarHeroDuelo"));
      },
      estaAbajo ? 1000 : 180
    );
  };

  const cerrarSesion = () => {
    setMenuAbierto(false);

    localStorage.removeItem("chutopremios_usuario_id");
    localStorage.removeItem("chutopremios_nombre");

    setUsuarioId(null);
    setNombre(null);

    router.push("/");
  };

  return (
    <header className="sticky top-0 z-50 overflow-visible border-b border-orange-500/70 bg-[#e8b875]/95 text-[#102416] shadow-[0_12px_35px_rgba(15,23,42,0.32)] backdrop-blur-xl">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_0%,rgba(234,88,12,0.38)_0%,transparent_34%),radial-gradient(circle_at_45%_0%,rgba(250,204,21,0.30)_0%,transparent_30%),radial-gradient(circle_at_92%_0%,rgba(22,163,74,0.34)_0%,transparent_36%)]" />

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(234,88,12,0.36),rgba(255,237,213,0.34),rgba(34,197,94,0.34))]" />

      <div className="relative z-10 h-1.5 w-full bg-[linear-gradient(90deg,#ea580c_0%,#facc15_28%,#fff7ed_50%,#86efac_72%,#16a34a_100%)]" />

      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
        {/* LOGO */}
        <button
          type="button"
          onClick={irInicio}
          className="group flex shrink-0 items-center gap-3 text-left"
          aria-label="Ir al inicio"
        >
          <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-2xl border border-orange-500/60 bg-white/60 shadow-lg ring-1 ring-orange-200 transition group-hover:scale-105 group-hover:border-green-600/70">
            <img
              src="/logos/chuto.png"
              alt="Logo ChutoPremios"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>

          <div className="leading-tight">
            <p className="text-xl font-black tracking-tight sm:text-2xl">
              <span className="bg-gradient-to-r from-orange-900 via-amber-700 to-yellow-700 bg-clip-text text-transparent">
                Chuto
              </span>
              <span className="bg-gradient-to-r from-lime-900 via-green-800 to-emerald-950 bg-clip-text text-transparent">
                Premios
              </span>
            </p>

            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-green-950/80">
              Votos & premios
            </p>
          </div>
        </button>

        {/* BOTÓN HAMBURGUESA */}
        <button
          type="button"
          onClick={() => setMenuAbierto((valor) => !valor)}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-green-700/35 bg-white/45 shadow-lg transition hover:scale-105 hover:bg-white/65 lg:hidden"
          aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuAbierto}
        >
          <span className="relative h-6 w-7">
            <span
              className={`absolute left-0 h-1 w-7 rounded-full bg-[#102416] transition ${
                menuAbierto ? "top-2.5 rotate-45" : "top-0"
              }`}
            />

            <span
              className={`absolute left-0 top-2.5 h-1 w-7 rounded-full bg-[#102416] transition ${
                menuAbierto ? "opacity-0" : "opacity-100"
              }`}
            />

            <span
              className={`absolute left-0 h-1 w-7 rounded-full bg-[#102416] transition ${
                menuAbierto ? "top-2.5 -rotate-45" : "top-5"
              }`}
            />
          </span>
        </button>

        {/* LINKS */}
        <div
          className={`${
            menuAbierto ? "flex" : "hidden"
          } absolute left-5 right-5 top-full z-50 mt-3 flex-col gap-2 rounded-[1.7rem] border border-white/35 bg-[#f8e1b6]/95 p-4 text-sm font-black shadow-[0_18px_45px_rgba(15,23,42,0.28)] backdrop-blur-xl lg:static lg:z-auto lg:mt-0 lg:flex lg:w-auto lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:gap-2 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none`}
        >
          <button
            type="button"
            onClick={irInicio}
            className="rounded-full border border-orange-500/60 bg-white/30 px-4 py-2 text-left text-[#102416] shadow-sm transition hover:border-yellow-600 hover:bg-yellow-100 hover:text-orange-900 lg:text-center"
          >
            Inicio
          </button>

          <button
            type="button"
            onClick={() => irASeccion("participa")}
            className="rounded-full border border-orange-500/60 bg-white/30 px-4 py-2 text-left text-[#102416] shadow-sm transition hover:border-orange-600 hover:bg-orange-100 hover:text-orange-900 lg:text-center"
          >
            ¿Cómo funciona?
          </button>

          <button
            type="button"
            onClick={() => irASeccion("nosotros")}
            className="rounded-full border border-green-500/60 bg-white/30 px-4 py-2 text-left text-[#102416] shadow-sm transition hover:border-emerald-600 hover:bg-emerald-100 hover:text-emerald-900 lg:text-center"
          >
            Votos
          </button>

          <Link
            href="/tickets"
            onClick={() => setMenuAbierto(false)}
            className="rounded-full border border-green-500/60 bg-white/30 px-4 py-2 text-[#102416] shadow-sm transition hover:border-lime-600 hover:bg-lime-100 hover:text-green-900 lg:text-center"
          >
            Mis tickets
          </Link>

          {!usuarioId && (
            <Link
              href="/login"
              onClick={() => setMenuAbierto(false)}
              className="rounded-full border border-orange-600 bg-gradient-to-r from-orange-700 via-yellow-500 to-green-600 px-5 py-2 text-center font-black text-[#102016] shadow-lg transition hover:scale-[1.03] hover:brightness-110"
            >
              Login
            </Link>
          )}

          {usuarioId && (
            <>
              <span className="rounded-full border border-yellow-600 bg-yellow-100/65 px-4 py-2 text-sm font-black text-orange-950 shadow-sm">
                {nombre ? `Hola, ${nombre}` : "Sesión activa"}
              </span>

              <button
                type="button"
                onClick={cerrarSesion}
                className="rounded-full border border-red-300 bg-red-500 px-5 py-2 text-left font-black text-white shadow-lg transition hover:scale-[1.03] hover:bg-red-600 lg:text-center"
              >
                Cerrar sesión
              </button>
            </>
          )}
        </div>
      </nav>

      <div className="relative z-10 h-1 w-full bg-[linear-gradient(90deg,#ea580c_0%,#facc15_28%,#fff7ed_50%,#86efac_72%,#16a34a_100%)] opacity-95" />
    </header>
  );
}