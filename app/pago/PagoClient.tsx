"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Candidato = "A" | "B";

type TicketRow = {
  candidato: string | null;
  monto: number | null;
};

type ConfiguracionEvento = {
  activo: boolean;
  ganador: string | null;
  monto_minimo: number;
  monto_maximo: number;
  porcentaje_casa: number;
  tasa_minima: number;
  tasa_base: number;
  tasa_maxima: number;
  fecha_cierre: string | null;
  limite_concentracion: number;
  monto_minimo_aplicar_limite: number;
};

type CalculoTasa = {
  votosA: number;
  votosB: number;
  diferencia: number;
  situacion: string;
  tasaA: number;
  tasaB: number;
  tasaUsuario: number;
  masVotado: Candidato | "EMPATE";
};

type MontosAcumulados = {
  montoA: number;
  montoB: number;
};

type EvaluacionConcentracion = {
  aplicaLimite: boolean;
  superaLimite: boolean;
  totalActual: number;
  nuevoTotal: number;
  nuevoMontoA: number;
  nuevoMontoB: number;
  porcentajeA: number;
  porcentajeB: number;
  porcentajeUsuario: number;
};

const DIFERENCIA_NORMAL_MAX = 10;
const DIFERENCIA_ALTA_MAX = 20;

function normalizarCandidato(valor: string | null): Candidato | null {
  if (!valor) return null;

  const texto = valor.trim().toUpperCase();

  if (texto === "A" || texto.includes("CANDIDATO A")) return "A";
  if (texto === "B" || texto.includes("CANDIDATO B")) return "B";

  return null;
}

function limitarTasa(valor: number, minimo: number, maximo: number) {
  return Math.min(maximo, Math.max(minimo, valor));
}

function formatearFecha(fecha: string | null) {
  if (!fecha) return "Fecha no definida";

  const fechaObj = new Date(`${fecha}T00:00:00`);

  return fechaObj.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function fechaYaPaso(fecha: string | null) {
  if (!fecha) return false;

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const fechaCierre = new Date(`${fecha}T00:00:00`);
  fechaCierre.setHours(0, 0, 0, 0);

  return hoy > fechaCierre;
}

function calcularTasaDinamica(
  candidatoUsuario: Candidato,
  votosA: number,
  votosB: number,
  configuracion: ConfiguracionEvento
): CalculoTasa {
  const diferencia = Math.abs(votosA - votosB);

  const tasaMinima = Number(configuracion.tasa_minima || 15);
  const tasaBase = Number(configuracion.tasa_base || 30);
  const tasaMaxima = Number(configuracion.tasa_maxima || 60);

  if (diferencia === 0) {
    const tasaEmpate = limitarTasa(tasaBase, tasaMinima, tasaMaxima);

    return {
      votosA,
      votosB,
      diferencia,
      situacion: "Empate",
      tasaA: tasaEmpate,
      tasaB: tasaEmpate,
      tasaUsuario: tasaEmpate,
      masVotado: "EMPATE",
    };
  }

  const masVotado: Candidato = votosA > votosB ? "A" : "B";

  let tasaMasVotado = limitarTasa(tasaBase - 5, tasaMinima, tasaMaxima);
  let tasaMenosVotado = limitarTasa(tasaBase + 10, tasaMinima, tasaMaxima);
  let situacion = "Diferencia normal";

  if (diferencia > DIFERENCIA_NORMAL_MAX && diferencia <= DIFERENCIA_ALTA_MAX) {
    tasaMasVotado = limitarTasa(tasaBase - 10, tasaMinima, tasaMaxima);
    tasaMenosVotado = limitarTasa(tasaBase + 20, tasaMinima, tasaMaxima);
    situacion = "Diferencia alta";
  }

  if (diferencia > DIFERENCIA_ALTA_MAX) {
    tasaMasVotado = tasaMinima;
    tasaMenosVotado = tasaMaxima;
    situacion = "Diferencia muy alta";
  }

  const tasaA = masVotado === "A" ? tasaMasVotado : tasaMenosVotado;
  const tasaB = masVotado === "B" ? tasaMasVotado : tasaMenosVotado;

  const tasaUsuario = candidatoUsuario === "A" ? tasaA : tasaB;

  return {
    votosA,
    votosB,
    diferencia,
    situacion,
    tasaA,
    tasaB,
    tasaUsuario,
    masVotado,
  };
}

async function obtenerConfiguracionEvento(): Promise<ConfiguracionEvento> {
  const { data, error } = await supabase
    .from("configuracion_evento")
    .select(
      "estado, ganador, monto_minimo, monto_maximo, porcentaje_casa, tasa_minima, tasa_base, tasa_maxima, fecha_cierre, limite_concentracion, monto_minimo_aplicar_limite"
    )
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (error) {
    throw error;
  }

  const vencidoPorFecha = fechaYaPaso(data?.fecha_cierre || null);

  return {
    activo: data?.estado === "activo" && !vencidoPorFecha,
    ganador: data?.ganador || null,
    monto_minimo: Number(data?.monto_minimo || 10),
    monto_maximo: Number(data?.monto_maximo || 50),
    porcentaje_casa: Number(data?.porcentaje_casa || 20),
    tasa_minima: Number(data?.tasa_minima || 15),
    tasa_base: Number(data?.tasa_base || 30),
    tasa_maxima: Number(data?.tasa_maxima || 60),
    fecha_cierre: data?.fecha_cierre || null,
    limite_concentracion: Number(data?.limite_concentracion || 70),
    monto_minimo_aplicar_limite: Number(
      data?.monto_minimo_aplicar_limite || 100
    ),
  };
}

async function obtenerTicketsValidos() {
  const { data, error } = await supabase
    .from("tickets")
    .select("candidato, monto")
    .in("estado_comprobante", ["confirmado", "falta_comprobar"]);

  if (error) {
    throw error;
  }

  return (data || []) as TicketRow[];
}

function contarVotos(tickets: TicketRow[]) {
  const votosA = tickets.filter(
    (ticket) => normalizarCandidato(ticket.candidato) === "A"
  ).length;

  const votosB = tickets.filter(
    (ticket) => normalizarCandidato(ticket.candidato) === "B"
  ).length;

  return {
    votosA,
    votosB,
  };
}

function calcularMontosAcumulados(tickets: TicketRow[]): MontosAcumulados {
  const montoA = tickets
    .filter((ticket) => normalizarCandidato(ticket.candidato) === "A")
    .reduce((total, ticket) => total + Number(ticket.monto || 0), 0);

  const montoB = tickets
    .filter((ticket) => normalizarCandidato(ticket.candidato) === "B")
    .reduce((total, ticket) => total + Number(ticket.monto || 0), 0);

  return {
    montoA,
    montoB,
  };
}

function evaluarConcentracion(
  candidatoSeleccionado: Candidato,
  montoParticipacion: number,
  configuracion: ConfiguracionEvento,
  acumulados: MontosAcumulados
): EvaluacionConcentracion {
  const totalActual = acumulados.montoA + acumulados.montoB;

  const nuevoMontoA =
    candidatoSeleccionado === "A"
      ? acumulados.montoA + montoParticipacion
      : acumulados.montoA;

  const nuevoMontoB =
    candidatoSeleccionado === "B"
      ? acumulados.montoB + montoParticipacion
      : acumulados.montoB;

  const nuevoTotal = nuevoMontoA + nuevoMontoB;

  const porcentajeA = nuevoTotal > 0 ? (nuevoMontoA / nuevoTotal) * 100 : 0;
  const porcentajeB = nuevoTotal > 0 ? (nuevoMontoB / nuevoTotal) * 100 : 0;

  const porcentajeUsuario =
    candidatoSeleccionado === "A" ? porcentajeA : porcentajeB;

  const aplicaLimite =
    totalActual >= configuracion.monto_minimo_aplicar_limite;

  const superaLimite =
    aplicaLimite && porcentajeUsuario > configuracion.limite_concentracion;

  return {
    aplicaLimite,
    superaLimite,
    totalActual,
    nuevoTotal,
    nuevoMontoA,
    nuevoMontoB,
    porcentajeA,
    porcentajeB,
    porcentajeUsuario,
  };
}

export default function PagoClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [usuarioId, setUsuarioId] = useState("");
  const [candidato, setCandidato] = useState<Candidato>("A");
  const [montoTexto, setMontoTexto] = useState("10");

  const [configuracion, setConfiguracion] =
    useState<ConfiguracionEvento | null>(null);

  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [calculoA, setCalculoA] = useState<CalculoTasa | null>(null);
  const [calculoB, setCalculoB] = useState<CalculoTasa | null>(null);

  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");

  const monto = useMemo(() => {
    const numero = Number(montoTexto);
    return Number.isFinite(numero) ? numero : 0;
  }, [montoTexto]);

  const montosAcumulados = useMemo(() => {
    return calcularMontosAcumulados(tickets);
  }, [tickets]);

  const evaluacionConcentracion = useMemo(() => {
    if (!configuracion) return null;

    return evaluarConcentracion(
      candidato,
      monto,
      configuracion,
      montosAcumulados
    );
  }, [candidato, monto, configuracion, montosAcumulados]);

  const calculoActual = useMemo(() => {
    return candidato === "A" ? calculoA : calculoB;
  }, [candidato, calculoA, calculoB]);

  const tasaActual = calculoActual?.tasaUsuario || 0;

  const gananciaEstimada = useMemo(() => {
    return monto * (tasaActual / 100);
  }, [monto, tasaActual]);

  const totalRecibir = useMemo(() => {
    return monto + gananciaEstimada;
  }, [monto, gananciaEstimada]);

  const gananciaA = useMemo(() => {
    const tasa = calculoA?.tasaUsuario || 0;
    return monto * (tasa / 100);
  }, [monto, calculoA]);

  const gananciaB = useMemo(() => {
    const tasa = calculoB?.tasaUsuario || 0;
    return monto * (tasa / 100);
  }, [monto, calculoB]);

  useEffect(() => {
    const candidatoParam = normalizarCandidato(searchParams.get("candidato"));
    const usuarioParam =
      searchParams.get("usuario") ||
      localStorage.getItem("chutopremios_usuario_id");

    if (candidatoParam) {
      setCandidato(candidatoParam);
    }

    if (usuarioParam) {
      setUsuarioId(usuarioParam);
    }

    cargarDatos();
  }, [searchParams]);

  async function cargarDatos() {
    try {
      setCargando(true);
      setMensaje("");

      const config = await obtenerConfiguracionEvento();
      const ticketsValidos = await obtenerTicketsValidos();

      const { votosA, votosB } = contarVotos(ticketsValidos);

      const calculoParaA = calcularTasaDinamica("A", votosA, votosB, config);
      const calculoParaB = calcularTasaDinamica("B", votosA, votosB, config);

      setConfiguracion(config);
      setTickets(ticketsValidos);
      setCalculoA(calculoParaA);
      setCalculoB(calculoParaB);

      if (!config.activo) {
        setMensaje(
          config.ganador
            ? `El evento ya fue cerrado. Ganador: Candidato ${config.ganador}.`
            : `El evento ya fue cerrado. Fecha de cierre: ${formatearFecha(
                config.fecha_cierre
              )}.`
        );
      }
    } catch (error) {
      console.error("Error al cargar pago:", error);
      setMensaje("No se pudo cargar la configuración del evento.");
    } finally {
      setCargando(false);
    }
  }

  function cambiarMonto(valor: string) {
    const limpio = valor.replace(/[^\d.]/g, "");

    if (limpio === "") {
      setMontoTexto("");
      return;
    }

    setMontoTexto(limpio);
    setMensaje("");
  }

  function seleccionarMontoRapido(valor: number) {
    setMontoTexto(String(valor));
    setMensaje("");
  }

  function continuarComprobante() {
    if (!configuracion) {
      setMensaje("No se cargó la configuración del evento.");
      return;
    }

    if (!configuracion.activo) {
      setMensaje("El evento ya está cerrado. No se pueden registrar votos.");
      return;
    }

    if (!usuarioId) {
      router.push(`/registrar?candidato=${candidato}`);
      return;
    }

    if (monto < configuracion.monto_minimo) {
      setMensaje(`El monto mínimo es S/ ${configuracion.monto_minimo}.`);
      return;
    }

    if (monto > configuracion.monto_maximo) {
      setMensaje(`El monto máximo es S/ ${configuracion.monto_maximo}.`);
      return;
    }

    if (evaluacionConcentracion?.superaLimite) {
      const otroCandidato = candidato === "A" ? "B" : "A";

      setMensaje(
        `El Candidato ${candidato} superaría el límite de participación. Te recomendamos participar por el Candidato ${otroCandidato}.`
      );

      return;
    }

    router.push(
      `/comprobante?candidato=${candidato}&usuario=${usuarioId}&monto=${monto}&tasa=${tasaActual}`
    );
  }

  if (cargando) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white">
        <div className="absolute inset-0 z-0 bg-black/20" />
        <section className="relative z-10 mx-auto max-w-xl rounded-[2rem] border border-orange-300/35 bg-gradient-to-br from-orange-300/18 via-[#0a120d]/82 to-green-300/14 p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,0.38),0_0_26px_rgba(249,115,22,0.18),0_0_22px_rgba(34,197,94,0.14)] backdrop-blur-xl ring-1 ring-white/20">
          <p className="text-white/85">Cargando información de pago...</p>
        </section>
      </main>
    );
  }

  if (mensaje && configuracion?.activo === false) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white">
        <div className="absolute inset-0 z-0 bg-black/20" />

        <section className="relative z-10 mx-auto max-w-xl rounded-[2rem] border border-red-300/35 bg-gradient-to-br from-red-300/18 via-[#1a0b0b]/82 to-orange-300/12 p-8 shadow-[0_20px_50px_rgba(0,0,0,0.38),0_0_24px_rgba(248,113,113,0.18)] backdrop-blur-xl ring-1 ring-white/18">
          <h1 className="mb-3 text-2xl font-black text-red-200">
            Evento cerrado
          </h1>

          <p className="mb-6 text-white/80">{mensaje}</p>

          <button
            onClick={() => router.push("/")}
            className="w-full rounded-2xl bg-gradient-to-r from-orange-300 via-amber-400 to-green-400 px-4 py-4 font-black text-[#07110b] shadow-[0_12px_28px_rgba(251,146,60,0.25)] transition hover:scale-[1.02]"
          >
            Volver al inicio
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white sm:px-8 lg:px-10">
      <div className="absolute inset-0 z-0 bg-black/20" />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.01),rgba(7,17,11,0.34)_92%)]" />

      <div className="absolute left-0 top-0 h-2 w-full bg-gradient-to-r from-orange-300 via-amber-400 to-green-400" />
      <div className="absolute left-0 top-2 h-1.5 w-full bg-gradient-to-r from-green-400 via-yellow-300 to-orange-400 opacity-90" />

      <section className="relative z-10 mx-auto max-w-5xl">
        <div className="mb-8 rounded-[2.5rem] border border-orange-300/35 bg-gradient-to-br from-orange-300/18 via-[#0a120d]/78 to-green-300/16 p-8 text-center shadow-[0_22px_60px_rgba(0,0,0,0.38),0_0_30px_rgba(249,115,22,0.18),0_0_26px_rgba(34,197,94,0.14)] backdrop-blur-xl ring-1 ring-white/20">
          <div className="inline-flex items-center gap-3 rounded-full border border-orange-300/35 bg-orange-300/16 px-5 py-2 text-sm font-black text-orange-100 shadow-[0_10px_26px_rgba(249,115,22,0.16)] backdrop-blur ring-1 ring-white/10">
            <span className="text-xl">🎟️</span>
            ChutoPremios
          </div>

          <h1 className="mt-5 text-4xl font-black leading-tight text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)] sm:text-5xl">
            Elige tu monto de
            <span className="block bg-gradient-to-r from-orange-300 via-yellow-200 to-green-300 bg-clip-text text-transparent">
              participación
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-white/85 drop-shadow-[0_3px_10px_rgba(0,0,0,0.35)]">
            Selecciona el monto, revisa la ganancia estimada y continúa para
            subir tu comprobante de pago.
          </p>

          {configuracion?.fecha_cierre && (
            <p className="mt-3 text-sm font-semibold text-white/75">
              Fecha de cierre: {formatearFecha(configuracion.fecha_cierre)}
            </p>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="rounded-[2.5rem] border border-orange-300/35 bg-gradient-to-br from-orange-300/16 via-[#0a120d]/80 to-yellow-300/10 p-6 shadow-[0_22px_58px_rgba(0,0,0,0.38),0_0_28px_rgba(249,115,22,0.18)] backdrop-blur-xl ring-1 ring-white/18">
            <h2 className="text-2xl font-black text-white">
              Datos de participación
            </h2>

            <div className="mt-6">
              <label className="mb-2 block font-black text-white/90">
                Candidato
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setCandidato("A")}
                  className={`group relative min-h-[220px] overflow-hidden rounded-[1.4rem] border p-6 text-left transition sm:aspect-square ${
                    candidato === "A"
                      ? "border-orange-300/70 bg-gradient-to-br from-orange-300/28 via-amber-300/14 to-[#0b1a10]/70 text-orange-50 ring-2 ring-orange-300/35 shadow-[0_16px_40px_rgba(249,115,22,0.26),0_0_18px_rgba(251,191,36,0.12)]"
                      : "border-orange-300/25 bg-gradient-to-br from-white/[0.10] via-[#0b1a10]/62 to-orange-300/08 text-white/88 shadow-[0_10px_26px_rgba(0,0,0,0.24)] hover:border-orange-300/45 hover:bg-orange-300/14"
                  }`}
                >
                  <img
                    src="/logos/fuerza-popular.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-[1.18] object-contain p-3 opacity-[0.35] mix-blend-screen transition duration-700 group-hover:scale-[1.32] group-hover:opacity-[0.38]"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-orange-300/10 via-transparent to-[#12081f]/25" />

                  <div className="relative z-10 flex h-full flex-col justify-between">
                    <div>
                      <div className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-orange-300 text-xl font-black text-[#17091f] shadow-lg">
                        A
                      </div>

                      <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-white/75">
                        Votar por
                      </p>

                      <p className="mt-2 text-2xl font-black">Candidato A</p>

                      <p className="mt-2 text-base">
                        Tasa actual:{" "}
                        <span className="font-black text-orange-300">
                          {calculoA?.tasaUsuario}%
                        </span>
                      </p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCandidato("B")}
                  className={`group relative min-h-[220px] overflow-hidden rounded-[1.4rem] border p-6 text-left transition sm:aspect-square ${
                    candidato === "B"
                      ? "border-green-300/70 bg-gradient-to-br from-green-300/28 via-lime-300/12 to-[#0b1a10]/70 text-green-50 ring-2 ring-green-300/35 shadow-[0_16px_40px_rgba(34,197,94,0.26),0_0_18px_rgba(132,204,22,0.12)]"
                      : "border-green-300/25 bg-gradient-to-br from-white/[0.10] via-[#0b1a10]/62 to-green-300/08 text-white/88 shadow-[0_10px_26px_rgba(0,0,0,0.24)] hover:border-green-300/45 hover:bg-green-300/14"
                  }`}
                >
                  <div className="pointer-events-none absolute inset-0 bg-white/[0.22]" />

                  <img
                    src="/logos/jp.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-[1.11] object-contain p-3 opacity-[0.35] transition duration-700 group-hover:scale-[1.32] group-hover:opacity-[0.38]"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-green-300/10 via-transparent to-[#12081f]/25" />

                  <div className="relative z-10 flex h-full flex-col justify-between">
                    <div>
                      <div className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-green-300 text-xl font-black text-[#17091f] shadow-lg">
                        B
                      </div>

                      <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-white/75">
                        Votar por
                      </p>

                      <p className="mt-2 text-2xl font-black">Candidato B</p>

                      <p className="mt-2 text-base">
                        Tasa actual:{" "}
                        <span className="font-black text-green-300">
                          {calculoB?.tasaUsuario}%
                        </span>
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div className="mt-6">
              <label className="mb-2 block font-black text-white/90">
                Monto a participar
              </label>

              <input
                type="text"
                inputMode="decimal"
                value={montoTexto}
                onChange={(e) => cambiarMonto(e.target.value)}
                placeholder="Ejemplo: 10"
                className="w-full rounded-2xl border border-white/15 bg-white px-4 py-4 text-lg font-black text-[#17091f] shadow-[0_6px_18px_rgba(0,0,0,0.15)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/20"
              />

              {configuracion && (
                <p className="mt-2 text-sm text-white/70">
                  Monto permitido: S/ {configuracion.monto_minimo} a S/{" "}
                  {configuracion.monto_maximo}
                </p>
              )}

              <div className="mt-4 grid grid-cols-5 gap-2">
                {[10, 20, 30, 40, 50].map((valor) => (
                  <button
                    key={valor}
                    type="button"
                    onClick={() => seleccionarMontoRapido(valor)}
                    className={`rounded-xl border px-3 py-2 text-sm font-black transition ${
                      monto === valor
                        ? "border-orange-300 bg-gradient-to-r from-orange-300 via-amber-300 to-yellow-300 text-[#07110b] shadow-[0_10px_24px_rgba(249,115,22,0.28)]"
                        : "border-white/18 bg-white/[0.10] text-white/90 shadow-[0_6px_16px_rgba(0,0,0,0.16)] hover:border-orange-300/35 hover:bg-orange-300/12"
                    }`}
                  >
                    S/ {valor}
                  </button>
                ))}
              </div>
            </div>

            {calculoActual && (
              <div className="mt-6 rounded-[2rem] border border-green-300/28 bg-gradient-to-br from-green-300/14 via-[#0d1711]/82 to-orange-300/10 p-5 shadow-[0_16px_38px_rgba(0,0,0,0.32),0_0_20px_rgba(34,197,94,0.12)] ring-1 ring-white/12">
                <p className="text-sm font-black uppercase tracking-[0.25em] text-orange-300">
                  Estado actual
                </p>

                <h3 className="mt-2 text-xl font-black text-white">
                  {calculoActual.situacion}
                </h3>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-orange-300/30 bg-orange-300/14 p-4 shadow-[0_8px_20px_rgba(249,115,22,0.10)]">
                    <p className="text-sm text-white/70">Votos Candidato A</p>
                    <p className="text-2xl font-black text-orange-300">
                      {calculoActual.votosA}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-green-300/30 bg-green-300/14 p-4 shadow-[0_8px_20px_rgba(34,197,94,0.10)]">
                    <p className="text-sm text-white/70">Votos Candidato B</p>
                    <p className="text-2xl font-black text-green-300">
                      {calculoActual.votosB}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-white/75">
                  Las tasas se calculan usando los valores configurados desde el
                  panel admin y se congelan al crear el ticket.
                </p>
              </div>
            )}
          </section>

          <section className="rounded-[2.5rem] border border-green-300/35 bg-gradient-to-br from-green-300/16 via-[#0a120d]/80 to-orange-300/10 p-6 shadow-[0_22px_58px_rgba(0,0,0,0.38),0_0_28px_rgba(34,197,94,0.18)] backdrop-blur-xl ring-1 ring-white/18">
            <h2 className="text-2xl font-black text-white">
              Resumen estimado
            </h2>

            <div className="mt-6 rounded-[2rem] border border-green-300/28 bg-gradient-to-br from-green-300/14 via-[#0d1711]/82 to-orange-300/10 p-5 shadow-[0_16px_38px_rgba(0,0,0,0.32),0_0_20px_rgba(34,197,94,0.12)] ring-1 ring-white/12">
              <p className="text-sm font-semibold text-white/75">
                Estás participando por
              </p>

              <p className="mt-1 text-3xl font-black text-white">
                Candidato {candidato}
              </p>

              <div className="mt-6 space-y-3 text-white/85">
                <div className="flex justify-between">
                  <span>Monto</span>
                  <span className="font-black">S/ {monto.toFixed(2)}</span>
                </div>

                <div className="flex justify-between">
                  <span>Tasa actual</span>
                  <span className="font-black">{tasaActual}%</span>
                </div>

                <div className="flex justify-between">
                  <span>Ganancia estimada</span>
                  <span className="font-black">
                    S/ {gananciaEstimada.toFixed(2)}
                  </span>
                </div>

                <div className="border-t border-white/10 pt-3">
                  <div className="flex justify-between text-lg">
                    <span>Total estimado si gana</span>
                    <span className="font-black text-emerald-300">
                      S/ {totalRecibir.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-[2rem] border border-green-300/28 bg-gradient-to-br from-green-300/14 via-[#0d1711]/82 to-orange-300/10 p-5 shadow-[0_16px_38px_rgba(0,0,0,0.32),0_0_20px_rgba(34,197,94,0.12)] ring-1 ring-white/12">
              <h3 className="text-lg font-black text-white">
                Comparación rápida
              </h3>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setCandidato("A")}
                  className={`rounded-2xl p-4 text-left transition ${
                    candidato === "A"
                      ? "bg-orange-300/20 ring-2 ring-orange-300/35 shadow-[0_10px_26px_rgba(249,115,22,0.20)]"
                      : "bg-white/[0.10] shadow-[0_6px_18px_rgba(0,0,0,0.14)] hover:bg-white/[0.14]"
                  }`}
                >
                  <p className="font-black text-white">Candidato A</p>
                  <p className="mt-1 text-sm text-white/70">
                    Tasa: {calculoA?.tasaUsuario || 0}%
                  </p>
                  <p className="mt-2 text-lg font-black text-emerald-300">
                    S/ {(monto + gananciaA).toFixed(2)}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCandidato("B")}
                  className={`rounded-2xl p-4 text-left transition ${
                    candidato === "B"
                      ? "bg-green-300/20 ring-2 ring-green-300/35 shadow-[0_10px_26px_rgba(34,197,94,0.20)]"
                      : "bg-white/[0.10] shadow-[0_6px_18px_rgba(0,0,0,0.14)] hover:bg-white/[0.14]"
                  }`}
                >
                  <p className="font-black text-white">Candidato B</p>
                  <p className="mt-1 text-sm text-white/70">
                    Tasa: {calculoB?.tasaUsuario || 0}%
                  </p>
                  <p className="mt-2 text-lg font-black text-emerald-300">
                    S/ {(monto + gananciaB).toFixed(2)}
                  </p>
                </button>
              </div>
            </div>

            {evaluacionConcentracion && configuracion && (
              <div
                className={`mt-6 rounded-[2rem] border p-5 shadow-[0_16px_36px_rgba(0,0,0,0.28)] ring-1 ring-white/12 ${
                  evaluacionConcentracion.superaLimite
                    ? "border-red-300/35 bg-red-300/14 text-red-100"
                    : "border-emerald-300/35 bg-emerald-300/14 text-emerald-100"
                }`}
              >
                <p className="font-black">Equilibrio del evento</p>

                <p className="mt-2 text-sm">
                  Límite máximo por candidato:{" "}
                  <span className="font-black">
                    {configuracion.limite_concentracion}%
                  </span>
                </p>

                <p className="text-sm">
                  Se aplica cuando el total acumulado llega a{" "}
                  <span className="font-black">
                    S/{" "}
                    {configuracion.monto_minimo_aplicar_limite.toFixed(2)}
                  </span>
                  .
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3 shadow-[0_6px_16px_rgba(0,0,0,0.12)]">
                    <p className="text-sm">Candidato A con este monto</p>
                    <p className="text-2xl font-black">
                      {evaluacionConcentracion.porcentajeA.toFixed(2)}%
                    </p>
                    <p className="text-xs">
                      S/ {evaluacionConcentracion.nuevoMontoA.toFixed(2)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-3 shadow-[0_6px_16px_rgba(0,0,0,0.12)]">
                    <p className="text-sm">Candidato B con este monto</p>
                    <p className="text-2xl font-black">
                      {evaluacionConcentracion.porcentajeB.toFixed(2)}%
                    </p>
                    <p className="text-xs">
                      S/ {evaluacionConcentracion.nuevoMontoB.toFixed(2)}
                    </p>
                  </div>
                </div>

                {!evaluacionConcentracion.aplicaLimite && (
                  <p className="mt-3 text-sm font-semibold">
                    Todavía no se aplica el límite porque el monto acumulado
                    actual es S/{" "}
                    {evaluacionConcentracion.totalActual.toFixed(2)}.
                  </p>
                )}

                {evaluacionConcentracion.superaLimite && (
                  <p className="mt-3 text-sm font-semibold">
                    El Candidato {candidato} superaría el límite permitido. Para
                    equilibrar el evento, participa por el otro candidato.
                  </p>
                )}
              </div>
            )}

            {mensaje && (
              <div className="mt-6 rounded-2xl border border-red-300/35 bg-red-300/14 p-4 text-sm font-semibold text-red-100 shadow-[0_10px_24px_rgba(0,0,0,0.22)]">
                {mensaje}
              </div>
            )}

            <button
              type="button"
              onClick={continuarComprobante}
              disabled={
                !configuracion?.activo ||
                evaluacionConcentracion?.superaLimite === true
              }
              className="cp-btn-pulse mt-6 w-full rounded-2xl bg-gradient-to-r from-orange-300 via-amber-300 to-green-400 px-4 py-4 font-black text-[#07110b] shadow-[0_18px_42px_rgba(249,115,22,0.30),0_0_24px_rgba(34,197,94,0.20)] transition hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="relative z-10">Continuar al comprobante</span>
            </button>
          </section>
        </div>
      </section>
    </main>
  );
}