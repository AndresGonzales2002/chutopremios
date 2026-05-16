"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type ResultadoVotos = {
  keiko: number;
  roberto: number;
  total: number;
};

type Ticket = {
  candidato: string | null;
  estado_comprobante: string | null;
};

type BarraVotosProps = {
  nombre: string;
  porcentaje: number;
  lado: "izquierda" | "derecha";
  colorPorcentaje: string;
  gradiente: string;
  borde: string;
  fondo: string;
};

function BarraVotos({
  nombre,
  porcentaje,
  lado,
  colorPorcentaje,
  gradiente,
  borde,
  fondo,
}: BarraVotosProps) {
  const porcentajeSeguro = Math.min(100, Math.max(0, porcentaje));
  const posicionMarcador = Math.min(96, Math.max(4, porcentajeSeguro));

  const barra = (
    <div className="relative h-[430px] w-[155px] shrink-0 sm:h-[500px] sm:w-[185px] max-[980px]:!h-[350px] max-[980px]:!w-[128px] max-[640px]:!h-[320px] max-[640px]:!w-[118px]">
      <div
        className="absolute inset-0 translate-y-3 bg-black/35 blur-xl"
        style={{
          clipPath: "polygon(22% 0%, 78% 0%, 100% 100%, 0% 100%)",
        }}
      />

      <div
        className={`absolute inset-0 overflow-hidden border-2 ${borde} bg-white/20 shadow-2xl backdrop-blur-md`}
        style={{
          clipPath: "polygon(22% 0%, 78% 0%, 100% 100%, 0% 100%)",
        }}
      >
        <div className={`absolute inset-0 ${fondo}`} />

        {[20, 40, 60, 80].map((marca) => (
          <div
            key={marca}
            className="absolute left-0 right-0 border-t border-white/25"
            style={{ bottom: `${marca}%` }}
          />
        ))}

        <div
          className={`absolute inset-x-0 bottom-0 ${gradiente} transition-all duration-700 ease-out`}
          style={{
            height: `${porcentajeSeguro}%`,
            clipPath: "polygon(22% 0%, 78% 0%, 100% 100%, 0% 100%)",
          }}
        />

        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.28)_0%,transparent_28%,transparent_70%,rgba(255,255,255,0.16)_100%)]" />
      </div>

      <div
        className="absolute left-1/2 z-20 flex -translate-x-1/2 items-center justify-center rounded-full border-2 border-white bg-black px-3 py-1 text-xs font-black text-white shadow-xl max-[640px]:px-2 max-[640px]:text-[10px]"
        style={{
          bottom: `calc(${posicionMarcador}% - 14px)`,
        }}
      >
        {porcentajeSeguro}%
      </div>
    </div>
  );

  const texto = (
    <div
      className={`max-w-[300px] lg:-translate-y-10 max-[980px]:max-w-[220px] max-[640px]:max-w-[190px] ${
        lado === "derecha" ? "text-right" : "text-left"
      }`}
    >
      <h3
        className="text-3xl font-black uppercase leading-tight text-white sm:text-4xl max-[980px]:!text-[2rem] max-[640px]:!text-[1.7rem]"
        style={{
          textShadow: "4px 4px 0 rgba(0,0,0,0.65)",
        }}
      >
        {nombre}
      </h3>

      <p
        className={`mt-4 text-7xl font-black leading-none sm:text-8xl max-[980px]:!text-[5.4rem] max-[640px]:!text-[4.7rem] ${colorPorcentaje}`}
        style={{
          textShadow: "5px 5px 0 rgba(0,0,0,0.65)",
        }}
      >
        {porcentajeSeguro}%
      </p>
    </div>
  );

  if (lado === "izquierda") {
    return (
      <div className="flex flex-col items-center gap-3 lg:-translate-x-10 lg:flex-row lg:items-end lg:justify-start xl:-translate-x-20 2xl:-translate-x-32 max-[980px]:mx-auto max-[980px]:w-full max-[980px]:max-w-[430px] max-[980px]:flex-row max-[980px]:items-center max-[980px]:justify-between max-[980px]:gap-5 max-[980px]:px-3">
        {texto}
        {barra}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 lg:translate-x-10 lg:flex-row lg:items-end lg:justify-end xl:translate-x-20 2xl:translate-x-32 max-[980px]:mx-auto max-[980px]:w-full max-[980px]:max-w-[430px] max-[980px]:flex-row max-[980px]:items-center max-[980px]:justify-between max-[980px]:gap-5 max-[980px]:px-3">
      {barra}
      {texto}
    </div>
  );
}

export default function NosotrosSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [animar, setAnimar] = useState(false);
  const [animacionKey, setAnimacionKey] = useState(0);

  const [resultados, setResultados] = useState<ResultadoVotos>({
    keiko: 0,
    roberto: 0,
    total: 0,
  });

  const [cargando, setCargando] = useState(true);
  const [errorResultados, setErrorResultados] = useState("");

  const cargarResultados = async () => {
    try {
      setCargando(true);
      setErrorResultados("");

      const { data, error } = await supabase
        .from("tickets")
        .select("candidato, estado_comprobante");

      if (error) throw error;

      let votosKeiko = 0;
      let votosRoberto = 0;

      (data as Ticket[] | null)?.forEach((ticket) => {
        const candidato = String(ticket.candidato || "").trim().toLowerCase();
        const estadoComprobante = String(ticket.estado_comprobante || "")
          .trim()
          .toLowerCase();

        const estaConfirmado =
          estadoComprobante === "confirmado" ||
          estadoComprobante === "confirmada" ||
          estadoComprobante === "aprobado" ||
          estadoComprobante === "aprobada" ||
          estadoComprobante === "validado" ||
          estadoComprobante === "validada";

        if (!estaConfirmado) return;

        if (
          candidato === "a" ||
          candidato === "keiko" ||
          candidato === "keiko fujimori"
        ) {
          votosKeiko += 1;
        }

        if (
          candidato === "b" ||
          candidato === "roberto" ||
          candidato === "roberto sánchez" ||
          candidato === "roberto sanchez" ||
          candidato === "roberto sánchez palomino" ||
          candidato === "roberto sanchez palomino"
        ) {
          votosRoberto += 1;
        }
      });

      setResultados({
        keiko: votosKeiko,
        roberto: votosRoberto,
        total: votosKeiko + votosRoberto,
      });
    } catch (error) {
      console.error("Error cargando resultados:", error);
      setErrorResultados("No se pudieron cargar los porcentajes de votos.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarResultados();

    const intervalo = setInterval(() => {
      cargarResultados();
    }, 10000);

    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAnimar(false);

          setTimeout(() => {
            setAnimacionKey((valor) => valor + 1);
            setAnimar(true);
          }, 80);
        } else {
          setAnimar(false);
        }
      },
      {
        threshold: 0.35,
      }
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  const porcentajeKeiko = useMemo(() => {
    if (resultados.total === 0) return 0;
    return Math.round((resultados.keiko / resultados.total) * 100);
  }, [resultados]);

  const porcentajeRoberto = useMemo(() => {
    if (resultados.total === 0) return 0;
    return Math.round((resultados.roberto / resultados.total) * 100);
  }, [resultados]);

  return (
    <section
      ref={sectionRef}
      id="nosotros"
      className="relative min-h-[1080px] overflow-hidden bg-black max-[980px]:min-h-[1320px]"
    >
      <style>
        {`
          @keyframes subirDesdeAbajo {
            0% {
              opacity: 0;
              transform: translateY(90px) scale(0.96);
              filter: blur(6px);
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
              filter: blur(0);
            }
          }
        `}
      </style>

      <div className="absolute inset-0 bg-[url('/fondo-duelo-v2.png')] bg-cover bg-center bg-no-repeat max-[980px]:bg-[url('/fondo-duelo-mobile2.png')] max-[980px]:bg-top" />
      <div className="absolute inset-0 bg-black/25" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12)_0%,transparent_44%)]" />

      <div className="absolute left-1/2 top-12 z-20 w-full max-w-5xl -translate-x-1/2 px-4 text-center">
        <div className="mx-auto inline-flex rounded-full border border-white/25 bg-black/35 px-5 py-2 text-sm font-black uppercase tracking-[0.25em] text-white/85 shadow-2xl backdrop-blur-md">
          Resultados en vivo
        </div>

        <h2
          className="mt-5 text-4xl font-black uppercase leading-tight text-white sm:text-5xl lg:text-6xl max-[980px]:hidden"
          style={{
            textShadow: "5px 5px 0 rgba(0,0,0,0.65)",
          }}
        >
          Cada participación
          <span className="block bg-gradient-to-r from-orange-300 via-yellow-200 to-emerald-300 bg-clip-text text-transparent">
            cuenta
          </span>
        </h2>

        <p
          className="mx-auto mt-4 max-w-2xl text-base font-semibold text-white/85 sm:text-lg max-[980px]:hidden"
          style={{
            textShadow: "3px 3px 0 rgba(0,0,0,0.55)",
          }}
        >
          Mira cómo avanza la competencia y apoya a tu favorito.
        </p>
      </div>

      <div className="relative z-10 mx-auto flex min-h-[1080px] w-full max-w-[1600px] items-start px-4 pb-20 pt-[440px] sm:px-6 sm:pt-[470px] lg:px-8 lg:pt-[455px] max-[980px]:min-h-[1320px] max-[980px]:pt-[470px]">
        {cargando ? (
          <div className="mx-auto rounded-3xl border border-white/30 bg-white/45 px-8 py-6 text-center text-xl font-black text-black shadow-2xl backdrop-blur-md">
            Cargando porcentajes...
          </div>
        ) : errorResultados ? (
          <div className="mx-auto rounded-3xl border border-red-300 bg-red-100/90 px-8 py-6 text-center text-lg font-black text-red-700 shadow-2xl backdrop-blur-md">
            {errorResultados}
          </div>
        ) : (
          <div
            key={animacionKey}
            className="grid w-full gap-14 lg:grid-cols-2"
          >
            <div
              className={`${animar ? "" : "opacity-0"} max-[980px]:-mt-72 max-[640px]:-mt-64`}
              style={{
                animation: animar
                  ? "subirDesdeAbajo 1s cubic-bezier(0.22, 1, 0.36, 1) both"
                  : "none",
              }}
            >
              <BarraVotos
                nombre="Keiko Fujimori"
                porcentaje={porcentajeKeiko}
                lado="izquierda"
                colorPorcentaje="text-orange-300"
                gradiente="bg-gradient-to-t from-orange-700 via-orange-500 to-yellow-300"
                borde="border-orange-200/70"
                fondo="bg-orange-950/25"
              />
            </div>

            <div
              className={`${animar ? "" : "opacity-0"} max-[980px]:mt-[340px] max-[640px]:mt-[300px]`}
              style={{
                animation: animar
                  ? "subirDesdeAbajo 1s cubic-bezier(0.22, 1, 0.36, 1) 160ms both"
                  : "none",
              }}
            >
              <BarraVotos
                nombre="Roberto Sánchez"
                porcentaje={porcentajeRoberto}
                lado="derecha"
                colorPorcentaje="text-emerald-300"
                gradiente="bg-gradient-to-t from-green-800 via-emerald-500 to-lime-300"
                borde="border-emerald-200/70"
                fondo="bg-emerald-950/25"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}