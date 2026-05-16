"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type Ticket = {
  id: string;
  codigo_ticket: string;
  candidato: "A" | "B";
  monto: number;
  tasa_ganancia: number;
  ganancia_estimada: number;
  total_recibir: number;
  estado_comprobante: string;
  estado_resultado: string;
  premio_estado: string;
  metodo_pago: string | null;
  comprobante_nombre: string | null;
  nombre_comprobante: string | null;
  comprobante_url: string | null;
  comprobante_path: string | null;
  created_at: string;
};

const WHATSAPP_NUMBER = "51999999999";

const WHATSAPP_TEXT = encodeURIComponent(
  "Hola, tengo una consulta sobre mi ticket de ChutoPremios."
);

export default function TicketsPage() {
  const [usuarioId, setUsuarioId] = useState("");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const usuarioUrl = params.get("usuario");

    if (usuarioUrl) {
      localStorage.setItem("chutopremios_usuario_id", usuarioUrl);
      setUsuarioId(usuarioUrl);
      cargarTickets(usuarioUrl);
      return;
    }

    const usuarioGuardado = localStorage.getItem("chutopremios_usuario_id");

    if (usuarioGuardado) {
      setUsuarioId(usuarioGuardado);
      cargarTickets(usuarioGuardado);
    } else {
      setCargando(false);
      setMensaje("No se detectó usuario. Inicia sesión para ver tus tickets.");
    }
  }, []);

  const cargarTickets = async (idUsuario: string) => {
    setCargando(true);
    setMensaje("");

    const { data, error } = await supabase
      .from("tickets")
      .select("*")
      .eq("usuario_id", idUsuario)
      .order("created_at", { ascending: false });

    setCargando(false);

    if (error) {
      console.error("Error al cargar tickets:", error);
      setMensaje(`Error al cargar tickets: ${error.message}`);
      return;
    }

    setTickets((data || []) as Ticket[]);
  };

  const textoEstadoComprobante = (estado: string) => {
    if (estado === "falta_comprobar") return "Falta comprobar";
    if (estado === "confirmado") return "Confirmado";
    if (estado === "rechazado") return "Rechazado";
    if (estado === "pendiente_pago") return "Pendiente de pago";
    return estado;
  };

  const estiloEstadoComprobante = (estado: string) => {
    if (estado === "confirmado") {
      return "border border-emerald-300/30 bg-emerald-300/15 text-emerald-200";
    }

    if (estado === "falta_comprobar") {
      return "border border-yellow-300/30 bg-yellow-300/15 text-yellow-200";
    }

    if (estado === "rechazado") {
      return "border border-red-300/30 bg-red-300/15 text-red-200";
    }

    return "border border-white/10 bg-white/[0.08] text-white/70";
  };

  const textoResultado = (estado: string) => {
    if (estado === "ganador") return "Ganador";
    if (estado === "perdedor") return "Perdedor";
    if (estado === "pendiente") return "Pendiente";
    return estado;
  };

  const estiloResultado = (estado: string) => {
    if (estado === "ganador") {
      return "border border-emerald-300/30 bg-emerald-300/15 text-emerald-200";
    }

    if (estado === "perdedor") {
      return "border border-red-300/30 bg-red-300/15 text-red-200";
    }

    return "border border-white/10 bg-white/[0.08] text-white/70";
  };

  const textoPremio = (estado: string) => {
    if (estado === "pendiente_pago") return "Pendiente de pago";
    if (estado === "pagado") return "Pagado";
    if (estado === "observado") return "Observado";
    if (estado === "no_aplica") return "No aplica";
    return estado;
  };

  const estiloPremio = (estado: string) => {
    if (estado === "pendiente_pago") {
      return "border border-yellow-300/30 bg-yellow-300/15 text-yellow-200";
    }

    if (estado === "pagado") {
      return "border border-emerald-300/30 bg-emerald-300/15 text-emerald-200";
    }

    if (estado === "observado") {
      return "border border-red-300/30 bg-red-300/15 text-red-200";
    }

    return "border border-white/10 bg-white/[0.08] text-white/70";
  };

  const mensajePrincipal = (ticket: Ticket) => {
    if (ticket.estado_comprobante === "falta_comprobar") {
      return {
        titulo: "Tu comprobante está en revisión",
        texto: "Cuando el administrador confirme tu pago, tu voto será registrado oficialmente.",
        estilo: "border-yellow-300/25 bg-yellow-300/10 text-yellow-100",
      };
    }

    if (ticket.estado_comprobante === "rechazado") {
      return {
        titulo: "Comprobante rechazado",
        texto: "Tu comprobante no fue aprobado. Este ticket no cuenta como voto.",
        estilo: "border-red-300/25 bg-red-300/10 text-red-100",
      };
    }

    if (
      ticket.estado_comprobante === "confirmado" &&
      ticket.estado_resultado === "pendiente"
    ) {
      return {
        titulo: "Participación confirmada",
        texto: "Tu voto ya fue registrado. Ahora debes esperar el cierre del evento.",
        estilo: "border-sky-300/25 bg-sky-300/10 text-sky-100",
      };
    }

    if (ticket.estado_resultado === "ganador") {
      return {
        titulo: "¡Felicidades, ganaste!",
        texto: `Tu candidato resultó ganador. Total a recibir: S/ ${Number(
          ticket.total_recibir
        ).toFixed(2)}.`,
        estilo: "border-emerald-300/25 bg-emerald-300/10 text-emerald-100",
      };
    }

    if (ticket.estado_resultado === "perdedor") {
      return {
        titulo: "Tu candidato no resultó ganador",
        texto: "Este ticket quedó como perdedor en el evento.",
        estilo: "border-red-300/25 bg-red-300/10 text-red-100",
      };
    }

    return {
      titulo: "Ticket registrado",
      texto: "Tu ticket fue registrado correctamente.",
      estilo: "border-white/10 bg-white/[0.07] text-white/70",
    };
  };

  const mensajeRegalo = (ticket: Ticket) => {
    if (ticket.estado_comprobante === "rechazado") {
      return null;
    }

    if (ticket.estado_resultado === "perdedor") {
      return null;
    }

    if (ticket.estado_comprobante === "falta_comprobar") {
      return {
        titulo: "🎁 Regalo sorpresa pendiente",
        texto: "Tu ticket podrá acceder a beneficios sorpresa cuando el comprobante sea confirmado por el administrador.",
        estilo: "border-amber-300/25 bg-amber-300/10 text-amber-100",
      };
    }

    if (
      ticket.estado_comprobante === "confirmado" &&
      ticket.estado_resultado === "pendiente"
    ) {
      return {
        titulo: "🎁 Más sorpresa para ti",
        texto: "Tu ticket ya participa, mantiene su tasa congelada y puede acceder a beneficios sorpresa del evento si tu candidato resulta ganador.",
        estilo: "border-purple-300/25 bg-purple-300/10 text-purple-100",
      };
    }

    if (ticket.estado_resultado === "ganador") {
      return {
        titulo: "🎁 Premio + sorpresa",
        texto: "Felicidades. Tu ticket ganador conserva su premio estimado y puede acceder a beneficios adicionales del evento.",
        estilo: "border-emerald-300/25 bg-emerald-300/10 text-emerald-100",
      };
    }

    return {
      titulo: "🎁 Más sorpresa para ti",
      texto: "Tu ticket mantiene su tasa congelada y puede acceder a beneficios sorpresa del evento si tu candidato gana.",
      estilo: "border-purple-300/25 bg-purple-300/10 text-purple-100",
    };
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-naranja-verde1.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white sm:px-8 lg:px-10">
      {/* Fondo */}
      <div className="absolute inset-0 z-0 bg-white/5" />
      <div className="absolute inset-0 z-0 bg-black/10" />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.08),rgba(7,17,11,0.18)_92%)]" />

      {/* Franjas superiores */}
      <div className="absolute left-0 top-0 z-0 h-2 w-full bg-gradient-to-r from-orange-300 via-amber-300 to-green-400" />
      <div className="absolute left-0 top-2 z-0 h-1.5 w-full bg-gradient-to-r from-green-400 via-yellow-300 to-orange-400 opacity-90" />

      {/* Decoraciones */}
      <div className="pointer-events-none absolute left-[-70px] top-32 z-0 h-44 w-44 rounded-full border-[18px] border-orange-300/20" />
      <div className="pointer-events-none absolute right-[-60px] top-44 z-0 h-40 w-40 rounded-full border-[16px] border-green-300/20" />
      <div className="pointer-events-none absolute bottom-24 left-12 z-0 h-28 w-28 rotate-45 rounded-[2rem] border-[12px] border-yellow-300/20" />

      <section className="relative z-10 mx-auto max-w-6xl">
        {/* Encabezado */}
        <div className="mb-8 overflow-hidden rounded-[2.5rem] border border-orange-300/35 bg-[#12351f]/78 p-6 shadow-[0_18px_45px_rgba(0,0,0,0.28),0_0_24px_rgba(249,115,22,0.12),0_0_24px_rgba(34,197,94,0.10)] backdrop-blur-xl sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-3 rounded-full border border-orange-300/35 bg-orange-300/15 px-5 py-2 text-sm font-black text-orange-100 shadow-lg backdrop-blur">
                <span className="text-xl">🎟️</span>
                ChutoPremios
              </div>

              <h1 className="mt-5 text-4xl font-black leading-tight text-white sm:text-5xl">
                Mis
                <span className="block bg-gradient-to-r from-orange-300 via-yellow-200 to-green-300 bg-clip-text text-transparent">
                  tickets
                </span>
              </h1>

              <p className="mt-4 max-w-2xl text-white/82">
                Aquí podrás ver el estado de tus participaciones, comprobantes,
                resultados y premios registrados.
              </p>
            </div>

            {usuarioId && (
              <button
                type="button"
                onClick={() => cargarTickets(usuarioId)}
                className="rounded-2xl border border-orange-300/35 bg-orange-300/15 px-5 py-3 font-black text-orange-100 shadow-[0_10px_25px_rgba(249,115,22,0.16)] transition hover:bg-orange-300 hover:text-[#17091f]"
              >
                Actualizar tickets
              </button>
            )}
          </div>
        </div>

        {/* Estados generales */}
        {cargando && (
          <div className="rounded-[2rem] border border-orange-300/30 bg-[#12351f]/76 p-8 text-center text-white/82 shadow-[0_16px_38px_rgba(0,0,0,0.26)] backdrop-blur-xl">
            Cargando tickets...
          </div>
        )}

        {!cargando && mensaje && (
          <div className="rounded-[2rem] border border-orange-300/30 bg-orange-300/15 p-8 text-center text-orange-100 shadow-[0_16px_38px_rgba(0,0,0,0.26)] backdrop-blur-xl">
            {mensaje}
          </div>
        )}

        {!cargando && !mensaje && tickets.length === 0 && (
          <div className="rounded-[2rem] border border-orange-300/30 bg-[#12351f]/76 p-8 text-center text-white/82 shadow-[0_16px_38px_rgba(0,0,0,0.26)] backdrop-blur-xl">
            Todavía no tienes tickets registrados.
          </div>
        )}

        {/* Tickets */}
        {!cargando && tickets.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {tickets.map((ticket) => {
              const mensaje = mensajePrincipal(ticket);
              const regalo = mensajeRegalo(ticket);
              const nombreComprobante =
                ticket.nombre_comprobante || ticket.comprobante_nombre;

              return (
                <div
                  key={ticket.id}
                  className="group relative overflow-hidden rounded-[2.5rem] border border-white/20 bg-[#12351f]/76 p-5 shadow-[0_18px_45px_rgba(0,0,0,0.28),0_0_18px_rgba(249,115,22,0.08)] backdrop-blur-xl transition hover:-translate-y-1 hover:border-orange-300/35 hover:bg-[#12351f]/84 sm:p-6"
                >
                  <div
                    className={`absolute left-0 top-0 h-full w-2 ${
                      ticket.candidato === "A"
                        ? "bg-gradient-to-b from-orange-300 via-amber-300 to-yellow-300"
                        : "bg-gradient-to-b from-green-300 via-emerald-300 to-lime-300"
                    }`}
                  />

                  <div className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-orange-300/16 blur-3xl" />
                  <div className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-green-400/16 blur-3xl" />

                  <div className="relative z-10">
                    <div className="mb-5 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-white/65">
                          Ticket
                        </p>
                        <h2 className="mt-1 break-all text-xl font-black text-white">
                          {ticket.codigo_ticket}
                        </h2>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-black ${estiloEstadoComprobante(
                          ticket.estado_comprobante
                        )}`}
                      >
                        {textoEstadoComprobante(ticket.estado_comprobante)}
                      </span>
                    </div>

                    <div
                      className={`mb-5 overflow-hidden rounded-2xl border p-5 ${
                        ticket.candidato === "A"
                          ? "border-orange-300/30 bg-orange-300/14"
                          : "border-green-300/30 bg-green-300/14"
                      }`}
                    >
                      <p className="text-sm text-white/72">
                        Candidato elegido
                      </p>

                      <div className="mt-2 flex items-center justify-between">
                        <p className="text-2xl font-black text-white">
                          Candidato {ticket.candidato}
                        </p>

                        <div
                          className={`grid h-12 w-12 place-items-center rounded-xl text-lg font-black text-[#17091f] ${
                            ticket.candidato === "A"
                              ? "bg-orange-300"
                              : "bg-green-300"
                          }`}
                        >
                          {ticket.candidato}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`mb-5 rounded-2xl border p-4 ${mensaje.estilo}`}
                    >
                      <p className="font-black">{mensaje.titulo}</p>
                      <p className="mt-1 text-sm leading-6">{mensaje.texto}</p>
                    </div>

                    {regalo && (
                      <div
                        className={`mb-5 rounded-2xl border p-4 ${regalo.estilo}`}
                      >
                        <p className="font-black">{regalo.titulo}</p>
                        <p className="mt-1 text-sm leading-6">
                          {regalo.texto}
                        </p>
                      </div>
                    )}

                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between rounded-2xl border border-white/15 bg-white/[0.10] px-4 py-3 shadow-[0_6px_14px_rgba(0,0,0,0.12)]">
                        <span className="text-white/72">Monto pagado:</span>
                        <span className="font-black text-white">
                          S/ {Number(ticket.monto).toFixed(2)}
                        </span>
                      </div>

                      <div className="flex justify-between rounded-2xl border border-white/15 bg-white/[0.10] px-4 py-3 shadow-[0_6px_14px_rgba(0,0,0,0.12)]">
                        <span className="text-white/72">Método:</span>
                        <span className="font-black text-white">
                          {ticket.metodo_pago || "No registrado"}
                        </span>
                      </div>

                      <div className="flex justify-between rounded-2xl border border-white/15 bg-white/[0.10] px-4 py-3 shadow-[0_6px_14px_rgba(0,0,0,0.12)]">
                        <span className="text-white/72">Tasa congelada:</span>
                        <span className="font-black text-orange-300">
                          {Number(ticket.tasa_ganancia).toFixed(0)}%
                        </span>
                      </div>

                      <div className="flex justify-between rounded-2xl border border-white/15 bg-white/[0.10] px-4 py-3 shadow-[0_6px_14px_rgba(0,0,0,0.12)]">
                        <span className="text-white/72">
                          Ganancia estimada:
                        </span>
                        <span className="font-black text-emerald-300">
                          S/ {Number(ticket.ganancia_estimada).toFixed(2)}
                        </span>
                      </div>

                      <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-4">
                        <div className="flex justify-between gap-4">
                          <span className="font-semibold text-white/80">
                            Premio estimado si gana:
                          </span>
                          <span className="font-black text-emerald-300">
                            S/ {Number(ticket.total_recibir).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
                        <span className="text-white/72">Resultado:</span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-black ${estiloResultado(
                            ticket.estado_resultado
                          )}`}
                        >
                          {textoResultado(ticket.estado_resultado)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
                        <span className="text-white/72">
                          Estado del premio:
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-black ${estiloPremio(
                            ticket.premio_estado
                          )}`}
                        >
                          {textoPremio(ticket.premio_estado)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.10] p-4 shadow-[0_6px_14px_rgba(0,0,0,0.12)]">
                      <p className="text-sm font-black text-white">
                        Comprobante
                      </p>

                      <p className="mt-1 text-sm text-white/72">
                        {nombreComprobante || "No registrado"}
                      </p>

                      {ticket.comprobante_url ? (
                        <a
                          href={ticket.comprobante_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex rounded-xl bg-gradient-to-r from-orange-300 via-amber-300 to-green-400 px-4 py-2 text-sm font-black text-[#17091f] shadow-[0_10px_22px_rgba(249,115,22,0.18)] transition hover:scale-[1.02]"
                        >
                          Ver comprobante
                        </a>
                      ) : (
                        <p className="mt-3 text-sm text-white/55">
                          Aún no hay archivo disponible.
                        </p>
                      )}
                    </div>

                    {ticket.estado_resultado === "ganador" && (
                      <div className="mt-5 rounded-2xl border border-emerald-300/25 bg-emerald-300/10 p-4">
                        <p className="text-sm leading-6 text-emerald-100">
                          Guarda este ticket. El administrador usará tus datos
                          registrados para coordinar el pago del premio.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* WhatsApp */}
        <div className="mt-8 overflow-hidden rounded-[2.5rem] border border-green-300/30 bg-[#12351f]/76 p-6 shadow-[0_18px_45px_rgba(0,0,0,0.28),0_0_18px_rgba(34,197,94,0.10)] backdrop-blur-xl">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.25em] text-emerald-300">
                Soporte
              </p>

              <h3 className="mt-2 text-xl font-black text-white">
                ¿Tienes alguna duda o consulta?
              </h3>

              <p className="mt-2 text-sm leading-6 text-white/82">
                Puedes comunicarte con nosotros por WhatsApp para recibir ayuda
                sobre tu ticket, comprobante o premio.
              </p>
            </div>

            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_TEXT}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cp-btn-pulse inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-green-500 px-5 py-4 text-sm font-black text-white shadow-[0_18px_45px_rgba(34,197,94,0.28)] transition hover:scale-[1.03]"
            >
              <span className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white text-green-600">
                ☎
              </span>
              <span className="relative z-10">Contactar por WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Acciones */}
        <div className="mt-8 flex flex-col gap-3 md:flex-row">
         <a
  href="/#participa"
  className="inline-block rounded-2xl bg-gradient-to-r from-orange-300 via-amber-300 to-green-400 px-5 py-4 text-center font-black text-[#17091f] shadow-[0_12px_28px_rgba(249,115,22,0.20)] transition hover:scale-[1.02]"
>
  Volver a participar
</a>

          {usuarioId && (
            <button
              type="button"
              onClick={() => cargarTickets(usuarioId)}
              className="rounded-2xl border border-green-300/30 bg-[#12351f]/76 px-5 py-4 font-black text-white shadow-[0_10px_24px_rgba(0,0,0,0.18)] transition hover:bg-[#12351f]/88"
            >
              Actualizar tickets
            </button>
          )}
        </div>
      </section>
    </main>
  );
}