"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type MetodoPago = "Yape" | "Plin";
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
  qr_yape_url: string;
  qr_plin_url: string;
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

const BUCKET_COMPROBANTES = "comprobantes";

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

function limpiarNombreArchivo(nombre: string) {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9.-]/g, "");
}

async function obtenerConfiguracionEvento(): Promise<ConfiguracionEvento> {
  const { data, error } = await supabase
    .from("configuracion_evento")
    .select(
      "estado, ganador, monto_minimo, monto_maximo, porcentaje_casa, tasa_minima, tasa_base, tasa_maxima, qr_yape_url, qr_plin_url, fecha_cierre, limite_concentracion, monto_minimo_aplicar_limite"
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
    qr_yape_url: data?.qr_yape_url || "/pagos/qr-yape.png",
    qr_plin_url: data?.qr_plin_url || "/pagos/qr-plin.png",
    fecha_cierre: data?.fecha_cierre || null,
    limite_concentracion: Number(data?.limite_concentracion || 70),
    monto_minimo_aplicar_limite: Number(
      data?.monto_minimo_aplicar_limite || 100
    ),
  };
}

async function obtenerMontosAcumulados(): Promise<MontosAcumulados> {
  const { data, error } = await supabase
    .from("tickets")
    .select("candidato, monto")
    .in("estado_comprobante", ["confirmado", "falta_comprobar"]);

  if (error) {
    throw error;
  }

  const tickets = (data || []) as TicketRow[];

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

export default function ComprobanteClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [candidato, setCandidato] = useState<Candidato | null>(null);
  const [usuarioId, setUsuarioId] = useState("");
  const [monto, setMonto] = useState(0);
  const [tasa, setTasa] = useState(0);

  const [configuracion, setConfiguracion] =
    useState<ConfiguracionEvento | null>(null);

  const [montosAcumulados, setMontosAcumulados] = useState<MontosAcumulados>({
    montoA: 0,
    montoB: 0,
  });

  const [metodoPago, setMetodoPago] = useState<MetodoPago>("Yape");
  const [comprobante, setComprobante] = useState<File | null>(null);

  const [cargando, setCargando] = useState(false);
  const [cargandoConfig, setCargandoConfig] = useState(true);
  const [error, setError] = useState("");
  const [ticketGenerado, setTicketGenerado] = useState("");

  useEffect(() => {
    const candidatoParam = searchParams.get("candidato");
    const usuarioParam =
      searchParams.get("usuario") ||
      localStorage.getItem("chutopremios_usuario_id");
    const montoParam = searchParams.get("monto");
    const tasaParam = searchParams.get("tasa");

    const candidatoNormalizado = normalizarCandidato(candidatoParam);

    if (!candidatoNormalizado || !usuarioParam || !montoParam) {
      setError("Faltan datos para generar el comprobante.");
      setCargandoConfig(false);
      return;
    }

    setCandidato(candidatoNormalizado);
    setUsuarioId(usuarioParam);
    setMonto(Number(montoParam));
    setTasa(Number(tasaParam || 0));

    cargarConfiguracionInicial(candidatoNormalizado);
  }, [searchParams]);

  async function cargarConfiguracionInicial(candidatoInicial: Candidato) {
    try {
      setCargandoConfig(true);
      setError("");

      const config = await obtenerConfiguracionEvento();
      const acumulados = await obtenerMontosAcumulados();

      setConfiguracion(config);
      setMontosAcumulados(acumulados);

      const calculoInicial = await recalcularTasaReal(candidatoInicial, config);
      setTasa(calculoInicial.tasaUsuario);

      if (!config.activo) {
        setError(
          config.ganador
            ? `El evento ya fue cerrado. Ganador: Candidato ${config.ganador}.`
            : `El evento ya fue cerrado. Fecha de cierre: ${formatearFecha(
                config.fecha_cierre
              )}.`
        );
      }
    } catch (err) {
      console.error("Error al cargar configuración:", err);
      setError("No se pudo cargar la configuración del evento.");
    } finally {
      setCargandoConfig(false);
    }
  }

  const qrActual = useMemo(() => {
    if (!configuracion) {
      return metodoPago === "Yape"
        ? "/pagos/qr-yape.png"
        : "/pagos/qr-plin.png";
    }

    return metodoPago === "Yape"
      ? configuracion.qr_yape_url
      : configuracion.qr_plin_url;
  }, [metodoPago, configuracion]);

  const evaluacionConcentracion = useMemo(() => {
    if (!candidato || !configuracion) return null;

    return evaluarConcentracion(
      candidato,
      monto,
      configuracion,
      montosAcumulados
    );
  }, [candidato, monto, configuracion, montosAcumulados]);

  const gananciaEstimada = useMemo(() => {
    return monto * (tasa / 100);
  }, [monto, tasa]);

  const totalRecibir = useMemo(() => {
    return monto + gananciaEstimada;
  }, [monto, gananciaEstimada]);

  function generarCodigoTicket() {
    const fecha = Date.now();
    const random = Math.floor(Math.random() * 9000) + 1000;
    return `CHUTO-${fecha}-${random}`;
  }

  async function recalcularTasaReal(
    candidatoSeleccionado: Candidato,
    config: ConfiguracionEvento
  ) {
    const { data, error } = await supabase
      .from("tickets")
      .select("candidato, monto")
      .in("estado_comprobante", ["confirmado", "falta_comprobar"]);

    if (error) {
      throw error;
    }

    const tickets = (data || []) as TicketRow[];

    const votosA = tickets.filter(
      (ticket) => normalizarCandidato(ticket.candidato) === "A"
    ).length;

    const votosB = tickets.filter(
      (ticket) => normalizarCandidato(ticket.candidato) === "B"
    ).length;

    return calcularTasaDinamica(candidatoSeleccionado, votosA, votosB, config);
  }

  async function subirComprobanteStorage(
    archivo: File,
    codigoTicket: string,
    usuario: string
  ) {
    const nombreLimpio = limpiarNombreArchivo(archivo.name);
    const rutaArchivo = `${usuario}/${codigoTicket}-${nombreLimpio}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_COMPROBANTES)
      .upload(rutaArchivo, archivo, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from(BUCKET_COMPROBANTES)
      .getPublicUrl(rutaArchivo);

    return {
      comprobantePath: rutaArchivo,
      comprobanteUrl: data.publicUrl,
    };
  }

  async function enviarComprobante() {
    try {
      setError("");
      setTicketGenerado("");

      if (!candidato || !usuarioId || !monto) {
        setError("Faltan datos para crear el ticket.");
        return;
      }

      if (!comprobante) {
        setError("Debes subir una imagen o archivo del comprobante.");
        return;
      }

      setCargando(true);

      const config = await obtenerConfiguracionEvento();
      const acumulados = await obtenerMontosAcumulados();

      setConfiguracion(config);
      setMontosAcumulados(acumulados);

      if (!config.activo) {
        setError(
          config.ganador
            ? `El evento ya fue cerrado. Ganador: Candidato ${config.ganador}. Ya no se pueden registrar tickets.`
            : `El evento ya fue cerrado. Fecha de cierre: ${formatearFecha(
                config.fecha_cierre
              )}. Ya no se pueden registrar tickets.`
        );
        return;
      }

      if (monto < config.monto_minimo || monto > config.monto_maximo) {
        setError(
          `El monto debe estar entre S/ ${config.monto_minimo} y S/ ${config.monto_maximo}.`
        );
        return;
      }

      const evaluacion = evaluarConcentracion(
        candidato,
        monto,
        config,
        acumulados
      );

      if (evaluacion.superaLimite) {
        setError(
          `El Candidato ${candidato} alcanzó el límite temporal de participación. Con este monto llegaría a ${evaluacion.porcentajeUsuario.toFixed(
            2
          )}% y el máximo permitido es ${
            config.limite_concentracion
          }%. Puedes participar por el otro candidato para equilibrar el evento.`
        );
        return;
      }

      const codigoTicket = generarCodigoTicket();

      const calculoReal = await recalcularTasaReal(candidato, config);
      const tasaReal = calculoReal.tasaUsuario;
      const gananciaReal = monto * (tasaReal / 100);
      const totalReal = monto + gananciaReal;

      setTasa(tasaReal);

      const { comprobantePath, comprobanteUrl } =
        await subirComprobanteStorage(comprobante, codigoTicket, usuarioId);

      const { error: insertError } = await supabase.from("tickets").insert({
        codigo_ticket: codigoTicket,
        usuario_id: usuarioId,
        candidato: candidato,
        monto: monto,
        tasa_ganancia: tasaReal,
        ganancia_estimada: Number(gananciaReal.toFixed(2)),
        total_recibir: Number(totalReal.toFixed(2)),
        metodo_pago: metodoPago,
        nombre_comprobante: comprobante.name,
        comprobante_path: comprobantePath,
        comprobante_url: comprobanteUrl,
        estado_comprobante: "falta_comprobar",
        estado_resultado: "pendiente",
        premio_estado: "no_aplica",
      });

      if (insertError) {
        console.error("ERROR REAL DE SUPABASE:", {
          code: insertError.code,
          message: insertError.message,
          details: insertError.details,
          hint: insertError.hint,
        });

        setError(
          `Error Supabase: ${insertError.message} ${
            insertError.details ? "- " + insertError.details : ""
          }`
        );

        return;
      }

      setTicketGenerado(codigoTicket);
    } catch (err: any) {
      console.error("ERROR GENERAL:", err);

      setError(
        err?.message
          ? `No se pudo registrar el ticket: ${err.message}`
          : "No se pudo registrar el ticket. Revisa la consola."
      );
    } finally {
      setCargando(false);
    }
  }

  if (cargandoConfig) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white">
        <div className="absolute inset-0 z-0 bg-black/20" />
        <div className="absolute inset-0 z-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.04),rgba(7,17,11,0.28)_92%)]" />

        <div className="absolute left-0 top-0 h-2 w-full bg-gradient-to-r from-orange-300 via-amber-400 to-green-400" />
        <div className="absolute left-0 top-2 h-1.5 w-full bg-gradient-to-r from-green-400 via-yellow-300 to-orange-400 opacity-90" />

        <section className="relative z-10 mx-auto max-w-xl rounded-[2rem] border border-orange-300/45 bg-gradient-to-br from-orange-300/20 via-[#102016]/82 to-green-300/16 p-8 text-center shadow-[0_24px_65px_rgba(0,0,0,0.40),0_0_32px_rgba(249,115,22,0.20),0_0_28px_rgba(34,197,94,0.16)] backdrop-blur-xl ring-1 ring-white/20">
          <p className="text-lg font-black text-white">
            Cargando configuración de pago...
          </p>
          <p className="mt-2 text-sm text-white/55">
            Preparando la información de tu participación.
          </p>
        </section>
      </main>
    );
  }

  if (error && (!candidato || !usuarioId || !monto)) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white">
        <div className="absolute inset-0 z-0 bg-black/20" />
        <div className="absolute inset-0 z-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.04),rgba(7,17,11,0.28)_92%)]" />

        <section className="relative z-10 mx-auto max-w-xl rounded-[2rem] border border-red-300/35 bg-gradient-to-br from-red-300/16 via-[#1a0b0b]/82 to-orange-300/12 p-8 shadow-[0_24px_65px_rgba(0,0,0,0.40),0_0_28px_rgba(248,113,113,0.18)] backdrop-blur-xl ring-1 ring-white/20">
          <h1 className="mb-3 text-2xl font-black text-red-200">
            No se pudo continuar
          </h1>

          <p className="mb-6 text-white/70">{error}</p>

          <button
  onClick={() => router.push("/#participa")}
  className="w-full rounded-2xl bg-gradient-to-r from-orange-300 via-amber-400 to-green-400 px-4 py-4 font-black text-[#17091f] transition hover:scale-[1.02]"
>
  Volver a participar
</button>
        </section>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white sm:px-8 lg:px-10">
      <div className="absolute inset-0 z-0 bg-black/20" />
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_top_left,rgba(249,115,22,0.14)_0,transparent_30%),radial-gradient(circle_at_top_right,rgba(34,197,94,0.12)_0,transparent_28%),radial-gradient(circle_at_bottom,rgba(251,191,36,0.10)_0,transparent_42%)]" />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.04),rgba(7,17,11,0.28)_92%)]" />

      <div className="absolute left-0 top-0 h-2 w-full bg-gradient-to-r from-orange-300 via-amber-400 to-green-400" />
      <div className="absolute left-0 top-2 h-1.5 w-full bg-gradient-to-r from-green-400 via-yellow-300 to-orange-400 opacity-90" />

      <div className="pointer-events-none absolute left-[-70px] top-32 h-44 w-44 rounded-full border-[18px] border-orange-300/20" />
      <div className="pointer-events-none absolute right-[-60px] top-44 h-40 w-40 rounded-full border-[16px] border-green-300/20" />
      <div className="pointer-events-none absolute bottom-24 left-12 h-28 w-28 rotate-45 rounded-[2rem] border-[12px] border-yellow-300/20" />

      <section className="relative z-10 mx-auto max-w-3xl">
        <div className="mb-8 overflow-hidden rounded-[2.5rem] border border-orange-300/45 bg-gradient-to-br from-orange-300/22 via-[#102016]/84 to-green-300/18 p-6 text-center shadow-[0_26px_70px_rgba(0,0,0,0.42),0_0_34px_rgba(249,115,22,0.22),0_0_30px_rgba(34,197,94,0.17)] backdrop-blur-xl ring-1 ring-white/25 sm:p-8">
          <div className="inline-flex items-center gap-3 rounded-full border border-orange-300/40 bg-gradient-to-r from-orange-300/20 via-yellow-300/14 to-green-300/18 px-5 py-2 text-sm font-black text-orange-100 shadow-[0_12px_30px_rgba(249,115,22,0.18)] backdrop-blur">
            <span className="text-xl">🧾</span>
            ChutoPremios
          </div>

          <h1 className="mt-5 text-4xl font-black leading-tight sm:text-5xl">
            Subir
            <span className="block bg-gradient-to-r from-orange-300 via-yellow-200 to-green-300 bg-clip-text text-transparent">
              comprobante
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-white/78">
            Estás participando por el{" "}
            <span className="font-black text-orange-300">
              Candidato {candidato}
            </span>
            . Revisa tu resumen, realiza el pago y sube tu comprobante.
          </p>

          {configuracion?.fecha_cierre && (
            <p className="mt-3 text-sm font-semibold text-white/65">
              Fecha de cierre: {formatearFecha(configuracion.fecha_cierre)}
            </p>
          )}
        </div>

        <div className="mb-6 overflow-hidden rounded-[2rem] border border-orange-300/40 bg-gradient-to-br from-orange-300/16 via-[#0b1b11]/84 to-green-300/12 p-6 shadow-[0_22px_58px_rgba(0,0,0,0.38),0_0_28px_rgba(249,115,22,0.16)] backdrop-blur-xl ring-1 ring-white/20">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.25em] text-orange-300">
                Resumen del ticket
              </p>
              <h2 className="mt-2 text-2xl font-black text-white">
                Participación registrada
              </h2>
            </div>

            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-orange-300 via-yellow-300 to-green-300 text-xl font-black text-[#17091f] shadow-[0_14px_32px_rgba(249,115,22,0.28)]">
              {candidato}
            </div>
          </div>

          <div className="space-y-3 text-white/75">
            <div className="flex justify-between rounded-2xl border border-orange-300/20 bg-gradient-to-r from-white/[0.13] via-orange-300/[0.08] to-green-300/[0.07] px-4 py-3 shadow-[0_10px_24px_rgba(0,0,0,0.20)]">
              <span>Monto</span>
              <span className="font-black text-white">
                S/ {monto.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between rounded-2xl border border-orange-300/20 bg-gradient-to-r from-white/[0.13] via-orange-300/[0.08] to-green-300/[0.07] px-4 py-3 shadow-[0_10px_24px_rgba(0,0,0,0.20)]">
              <span>Tasa estimada actual</span>
              <span className="font-black text-orange-300">{tasa}%</span>
            </div>

            <div className="flex justify-between rounded-2xl border border-orange-300/20 bg-gradient-to-r from-white/[0.13] via-orange-300/[0.08] to-green-300/[0.07] px-4 py-3 shadow-[0_10px_24px_rgba(0,0,0,0.20)]">
              <span>Ganancia estimada</span>
              <span className="font-black text-emerald-300">
                S/ {gananciaEstimada.toFixed(2)}
              </span>
            </div>

            <div className="rounded-2xl border border-emerald-300/35 bg-gradient-to-r from-emerald-300/16 via-green-300/12 to-orange-300/10 px-4 py-4 shadow-[0_12px_28px_rgba(34,197,94,0.16)]">
              <div className="flex justify-between text-lg">
                <span>Total estimado si gana</span>
                <span className="font-black text-emerald-300">
                  S/ {totalRecibir.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {configuracion && (
            <p className="mt-5 rounded-2xl border border-orange-300/35 bg-gradient-to-r from-orange-300/14 via-yellow-300/10 to-green-300/10 p-4 text-sm leading-6 text-orange-100 shadow-[0_12px_28px_rgba(249,115,22,0.14)]">
              La tasa se recalcula antes de crear el ticket y queda congelada al
              enviar el comprobante. Monto permitido: S/{" "}
              {configuracion.monto_minimo} a S/ {configuracion.monto_maximo}.
            </p>
          )}
        </div>


        <div className="mb-6 rounded-[2rem] border border-green-300/35 bg-gradient-to-br from-green-300/14 via-[#0b1b11]/84 to-orange-300/10 p-6 shadow-[0_20px_52px_rgba(0,0,0,0.35),0_0_24px_rgba(34,197,94,0.15)] backdrop-blur-xl ring-1 ring-white/20">
          <h2 className="mb-4 text-xl font-black text-white">
            Método de pago
          </h2>

          <div className="grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setMetodoPago("Yape")}
              className={`rounded-2xl border px-4 py-4 font-black transition ${
                metodoPago === "Yape"
                  ? "border-orange-300/55 bg-orange-300/16 text-orange-100 ring-1 ring-orange-300/35 shadow-[0_10px_26px_rgba(249,115,22,0.18)]"
                  : "border-white/15 bg-white/[0.09] text-white/85 shadow-[0_8px_20px_rgba(0,0,0,0.16)] hover:border-orange-300/30 hover:bg-orange-300/10"
              }`}
            >
              Yape
            </button>

            <button
              type="button"
              onClick={() => setMetodoPago("Plin")}
              className={`rounded-2xl border px-4 py-4 font-black transition ${
                metodoPago === "Plin"
                  ? "border-green-300/55 bg-green-300/16 text-green-100 ring-1 ring-green-300/35 shadow-[0_10px_26px_rgba(34,197,94,0.18)]"
                  : "border-white/15 bg-white/[0.09] text-white/85 shadow-[0_8px_20px_rgba(0,0,0,0.16)] hover:border-green-300/30 hover:bg-green-300/10"
              }`}
            >
              Plin
            </button>
          </div>
        </div>

        <div className="mb-6 rounded-[2rem] border border-dashed border-orange-300/45 bg-gradient-to-br from-orange-300/14 via-[#0b1b11]/84 to-green-300/12 p-6 text-center shadow-[0_20px_52px_rgba(0,0,0,0.35),0_0_26px_rgba(249,115,22,0.16)] backdrop-blur-xl ring-1 ring-white/20">
          <p className="text-sm font-black uppercase tracking-[0.25em] text-orange-300">
            QR de pago
          </p>

          <div className="mx-auto mt-5 flex h-60 w-60 items-center justify-center overflow-hidden rounded-[2rem] border border-orange-300/35 bg-white p-4 shadow-[0_18px_45px_rgba(249,115,22,0.20),0_0_20px_rgba(34,197,94,0.12)]">
            <img
              src={qrActual}
              alt={`QR de pago ${metodoPago}`}
              className="h-full w-full object-contain"
            />
          </div>

          <p className="mt-5 text-white/70">
            Paga{" "}
            <span className="font-black text-orange-300">
              S/ {monto.toFixed(2)}
            </span>{" "}
            por {metodoPago} y luego sube tu comprobante.
          </p>
        </div>

        <div className="mb-6 rounded-[2rem] border border-green-300/35 bg-gradient-to-br from-green-300/14 via-[#0b1b11]/84 to-orange-300/10 p-6 shadow-[0_20px_52px_rgba(0,0,0,0.35),0_0_24px_rgba(34,197,94,0.15)] backdrop-blur-xl ring-1 ring-white/20">
          <label className="mb-3 block font-black text-white">
            Subir comprobante
          </label>

          <input
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => {
              setComprobante(e.target.files?.[0] || null);
              setError("");
            }}
            className="w-full rounded-2xl border border-orange-300/25 bg-white px-4 py-4 font-semibold text-[#17091f] shadow-[0_10px_26px_rgba(0,0,0,0.18)] file:mr-4 file:rounded-xl file:border-0 file:bg-gradient-to-r file:from-orange-300 file:to-green-300 file:px-4 file:py-2 file:font-black file:text-[#17091f]"
          />

          {comprobante && (
            <p className="mt-3 text-sm text-white/78">
              Archivo seleccionado:{" "}
              <span className="font-black text-orange-300">
                {comprobante.name}
              </span>
            </p>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-red-300/35 bg-red-300/14 p-4 text-sm font-semibold text-red-100 shadow-[0_12px_28px_rgba(248,113,113,0.16)]">
            {error}
          </div>
        )}

        {ticketGenerado && (
          <div className="mb-4 rounded-2xl border border-emerald-300/45 bg-gradient-to-r from-emerald-300/16 via-green-300/12 to-orange-300/10 p-5 text-emerald-100 shadow-[0_18px_45px_rgba(34,197,94,0.18)] backdrop-blur ring-1 ring-white/20">
            <p className="font-black">Ticket generado correctamente</p>
            <p className="mt-1">
              Código: <span className="font-black">{ticketGenerado}</span>
            </p>
            <p className="mt-1 text-sm">
              Tu comprobante fue subido y quedó pendiente de confirmación por el
              administrador.
            </p>
            <p className="mt-1 text-sm">
              Tasa congelada final:{" "}
              <span className="font-black">{tasa}%</span>
            </p>
          </div>
        )}

        {!ticketGenerado ? (
          <button
            onClick={enviarComprobante}
            disabled={
              cargando ||
              configuracion?.activo === false ||
              evaluacionConcentracion?.superaLimite === true
            }
            className="cp-btn-pulse w-full rounded-2xl bg-gradient-to-r from-orange-300 via-amber-400 to-green-400 px-4 py-4 font-black text-[#17091f] shadow-[0_18px_45px_rgba(249,115,22,0.30),0_0_24px_rgba(34,197,94,0.18)] transition hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="relative z-10">
              {cargando ? "Subiendo comprobante..." : "Enviar comprobante"}
            </span>
          </button>
        ) : (
          <button
            onClick={() => router.push(`/tickets?usuario=${usuarioId}`)}
            className="w-full rounded-2xl bg-gradient-to-r from-orange-300 via-amber-400 to-green-400 px-4 py-4 font-black text-[#17091f] transition hover:scale-[1.02]"
          >
            Ver mis tickets
          </button>
        )}

        <p className="mt-5 text-center text-sm leading-6 text-white/68">
          La tasa queda congelada al crear el ticket. El total mostrado es una
          estimación según la tasa registrada.
        </p>
      </section>
    </main>
  );
}