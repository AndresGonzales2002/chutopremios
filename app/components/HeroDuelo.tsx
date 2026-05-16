"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function HeroDuelo() {
  const router = useRouter();

  const [animacionKey, setAnimacionKey] = useState(0);
  const [mostrarAnimacion, setMostrarAnimacion] = useState(false);

  const [montoKeiko, setMontoKeiko] = useState("50");
  const [montoRoberto, setMontoRoberto] = useState("50");

  const lanzarAnimacion = () => {
    setMostrarAnimacion(false);

    setTimeout(() => {
      setAnimacionKey((valorActual) => valorActual + 1);
      setMostrarAnimacion(true);
    }, 120);
  };

  const seleccionarCandidato = (candidato: "A" | "B", monto: string) => {
    const usuarioGuardado = localStorage.getItem("chutopremios_usuario_id");
    const montoLimpio = monto.trim() || "50";

    if (usuarioGuardado) {
      router.push(
        `/pago?candidato=${candidato}&usuario=${usuarioGuardado}&monto=${montoLimpio}`
      );
    } else {
      router.push(`/registrar?candidato=${candidato}&monto=${montoLimpio}`);
    }
  };

  useEffect(() => {
    const animacionInicial = setTimeout(() => {
      lanzarAnimacion();
    }, 180);

    const reiniciarHero = () => {
      lanzarAnimacion();
    };

    window.addEventListener("reiniciarHeroDuelo", reiniciarHero);

    return () => {
      clearTimeout(animacionInicial);
      window.removeEventListener("reiniciarHeroDuelo", reiniciarHero);
    };
  }, []);

  return (
    <section id="inicio" className="relative min-h-screen overflow-hidden">
      <style>
        {`
          @keyframes entrarDesdeIzquierda {
            0% {
              opacity: 0;
              transform: translateX(-220px);
            }
            100% {
              opacity: 1;
              transform: translateX(0);
            }
          }

          @keyframes entrarDesdeDerecha {
            0% {
              opacity: 0;
              transform: translateX(220px);
            }
            100% {
              opacity: 1;
              transform: translateX(0);
            }
          }
        `}
      </style>

      {/* Imagen de fondo */}
      <div className="absolute inset-0 bg-[url('/fondo-duelo.png')] bg-cover bg-center bg-no-repeat max-[980px]:bg-[url('/fondo-duelo-mobile.png')] max-[980px]:bg-top" />

      {/* Oscurecedor más suave */}
      <div className="absolute inset-0 bg-black/15" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl items-center px-4 py-20 sm:px-8 lg:px-10">
        <div className="grid w-full gap-12 lg:grid-cols-2">
          {/* LADO IZQUIERDO - KEIKO */}
          <div
            key={`keiko-${animacionKey}`}
            className="flex items-center"
            style={{
              opacity: mostrarAnimacion ? 1 : 0,
              animation: mostrarAnimacion
                ? "entrarDesdeIzquierda 1.8s cubic-bezier(0.22, 1, 0.36, 1) both"
                : "none",
            }}
          >
            <div className="w-full max-w-[480px]">
              <p className="mb-4 inline-flex items-center rounded-md bg-blue-500/40 px-4 py-2 text-xs font-black uppercase tracking-wide text-blue-100 shadow-lg backdrop-blur-sm">
                <span className="mr-2 h-2 w-2 rounded-full bg-blue-300" />
                Reto simpatizante: Keiko
              </p>

              <h1
                className="text-5xl font-black italic uppercase leading-[0.9] text-white sm:text-6xl lg:text-7xl"
                style={{
                  textShadow: "5px 5px 0 rgba(0,0,0,0.8)",
                  WebkitTextStroke: "1.3px rgba(0,0,0,0.45)",
                }}
              >
                ¿Apoyas a
              </h1>

              <h2
                className="mt-3 text-5xl font-black italic uppercase leading-[0.9] text-orange-500 sm:text-6xl lg:text-7xl"
                style={{
                  textShadow: "5px 5px 0 rgba(0,0,0,0.8)",
                  WebkitTextStroke: "1.2px rgba(0,0,0,0.45)",
                }}
              >
                Keiko?
              </h2>

              <p className="mt-8 max-w-[440px] text-lg font-black leading-7 text-white drop-shadow-[0_3px_5px_rgba(0,0,0,0.95)]">
                Elige el monto de tu apuesta y apuesta por tu candidato favorito
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  seleccionarCandidato("A", montoKeiko);
                }}
                className="mt-8 flex w-full max-w-[440px] items-stretch gap-3"
              >
                <div className="flex h-[64px] flex-1 items-center rounded-xl bg-black/75 px-4 shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur-sm">
                  <span className="mr-2 text-2xl font-black text-orange-500">
                    S/
                  </span>

                  <input
                    type="number"
                    min="1"
                    value={montoKeiko}
                    onChange={(e) => setMontoKeiko(e.target.value)}
                    placeholder="Monto a apostar"
                    className="w-full bg-transparent text-3xl font-black text-white outline-none placeholder:text-base placeholder:font-bold placeholder:text-white/40"
                  />
                </div>

                <button
                  type="submit"
                  className="h-[64px] rounded-xl bg-[#2F66F5] px-8 text-lg font-black uppercase tracking-wide text-white shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition hover:scale-[1.03] hover:bg-[#2557db]"
                >
                  APOSTAR
                </button>
              </form>
            </div>
          </div>

          {/* LADO DERECHO - ROBERTO */}
          <div
            key={`roberto-${animacionKey}`}
            className="flex items-center justify-end"
            style={{
              opacity: mostrarAnimacion ? 1 : 0,
              animation: mostrarAnimacion
                ? "entrarDesdeDerecha 1.8s cubic-bezier(0.22, 1, 0.36, 1) both"
                : "none",
            }}
          >
            <div className="w-full max-w-[480px] lg:text-right">
              <p className="mb-4 inline-flex items-center rounded-md bg-orange-500/40 px-4 py-2 text-xs font-black uppercase tracking-wide text-orange-100 shadow-lg backdrop-blur-sm">
                <span className="mr-2 h-2 w-2 rounded-full bg-orange-300" />
                Reto simpatizante: Roberto
              </p>

              <h2
                className="text-5xl font-black italic uppercase leading-[0.9] text-white sm:text-6xl lg:text-7xl"
                style={{
                  textShadow: "5px 5px 0 rgba(0,0,0,0.8)",
                  WebkitTextStroke: "1.3px rgba(0,0,0,0.45)",
                }}
              >
                ¿Apoyas a
              </h2>

              <h2
                className="mt-3 text-5xl font-black italic uppercase leading-[0.9] text-sky-400 sm:text-6xl lg:text-7xl"
                style={{
                  textShadow: "5px 5px 0 rgba(0,0,0,0.8)",
                  WebkitTextStroke: "1.2px rgba(0,0,0,0.45)",
                }}
              >
                Roberto?
              </h2>

              <p className="mt-8 ml-auto max-w-[440px] text-lg font-black leading-7 text-white drop-shadow-[0_3px_5px_rgba(0,0,0,0.95)]">
                Elige el monto de tu apuesta y apuesta por tu candidato favorito
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  seleccionarCandidato("B", montoRoberto);
                }}
                className="mt-8 ml-auto flex w-full max-w-[440px] items-stretch gap-3"
              >
                <div className="flex h-[64px] flex-1 items-center rounded-xl bg-black/75 px-4 shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur-sm">
                  <span className="mr-2 text-2xl font-black text-orange-500">
                    S/
                  </span>

                  <input
                    type="number"
                    min="1"
                    value={montoRoberto}
                    onChange={(e) => setMontoRoberto(e.target.value)}
                    placeholder="Monto a apostar"
                    className="w-full bg-transparent text-3xl font-black text-white outline-none placeholder:text-base placeholder:font-bold placeholder:text-white/40"
                  />
                </div>

                <button
                  type="submit"
                  className="h-[64px] rounded-xl bg-[#2F66F5] px-8 text-lg font-black uppercase tracking-wide text-white shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition hover:scale-[1.03] hover:bg-[#2557db]"
                >
                  APOSTAR
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}