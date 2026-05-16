"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type NumeroInput = number | "";

type Usuario = {
  nombre_completo: string | null;
  dni: string | null;
  celular: string | null;
  correo: string | null;
};

type Ticket = {
  id: string;
  codigo_ticket: string;
  usuario_id: string;
  candidato: "A" | "B";
  monto: number;
  tasa_ganancia: number;
  ganancia_estimada: number;
  total_recibir: number;
  estado_comprobante: string;
  estado_resultado: string;
  premio_estado: string;
  metodo_pago: string | null;
  comprobante_nombre?: string | null;
  nombre_comprobante?: string | null;
  comprobante_url?: string | null;
  comprobante_path?: string | null;
  created_at: string;
  confirmado_at: string | null;
  rechazado_at: string | null;
  pagado_at: string | null;
  usuarios: Usuario | null;
};

type ConfiguracionEvento = {
  id: string;
  nombre_evento: string;
  frase_principal: string;
  monto_minimo: NumeroInput;
  monto_maximo: NumeroInput;
  porcentaje_casa: NumeroInput;
  tasa_minima: NumeroInput;
  tasa_base: NumeroInput;
  tasa_maxima: NumeroInput;
  limite_concentracion: NumeroInput;
  monto_minimo_aplicar_limite: NumeroInput;
  fecha_cierre: string;
  estado: string;
  ganador: string | null;
  qr_yape_url: string;
  qr_plin_url: string;
  created_at?: string;
};

type CampoNumericoConfig =
  | "monto_minimo"
  | "monto_maximo"
  | "porcentaje_casa"
  | "tasa_minima"
  | "tasa_base"
  | "tasa_maxima"
  | "limite_concentracion"
  | "monto_minimo_aplicar_limite";

export default function AdminPage() {
  const router = useRouter();

  const [adminAutorizado, setAdminAutorizado] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");

  const [configuracion, setConfiguracion] =
    useState<ConfiguracionEvento | null>(null);

  const [guardandoConfig, setGuardandoConfig] = useState(false);
  const [mensajeConfig, setMensajeConfig] = useState("");

  const cargarConfiguracionEvento = async (limpiarMensaje = true) => {
    if (limpiarMensaje) setMensajeConfig("");

    const { data, error } = await supabase
      .from("configuracion_evento")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (error) {
      console.error("Error al cargar configuración:", error);
      setMensajeConfig(`Error al cargar configuración: ${error.message}`);
      return;
    }

    setConfiguracion({
      ...(data as ConfiguracionEvento),
      monto_minimo: Number(data.monto_minimo || 10),
      monto_maximo: Number(data.monto_maximo || 50),
      porcentaje_casa: Number(data.porcentaje_casa || 20),
      tasa_minima: Number(data.tasa_minima || 15),
      tasa_base: Number(data.tasa_base || 30),
      tasa_maxima: Number(data.tasa_maxima || 60),
      limite_concentracion: Number(data.limite_concentracion || 70),
      monto_minimo_aplicar_limite: Number(
        data.monto_minimo_aplicar_limite || 100
      ),
    });
  };

  const cargarTickets = async () => {
    setCargando(true);
    setMensaje("");

    const { data, error } = await supabase
      .from("tickets")
      .select(
        `
        *,
        usuarios (
          nombre_completo,
          dni,
          celular,
          correo
        )
      `
      )
      .order("created_at", { ascending: false });

    setCargando(false);

    if (error) {
      console.error("Error al cargar tickets:", error);
      setMensaje(`Error al cargar tickets: ${error.message}`);
      return;
    }

    setTickets((data || []) as Ticket[]);
  };

  useEffect(() => {
    setAdminAutorizado(true);
    cargarTickets();
    cargarConfiguracionEvento();
  }, []);

  const cerrarSesionAdmin = async () => {
    await fetch("/api/admin-logout", {
      method: "POST",
    });

    router.push("/admin-login");
    router.refresh();
  };

  const actualizarNumeroConfig = (
    campo: CampoNumericoConfig,
    valor: string
  ) => {
    if (!configuracion) return;

    setConfiguracion({
      ...configuracion,
      [campo]: valor === "" ? "" : Number(valor),
    });
  };

  function fechaYaPaso(fecha: string | null | undefined) {
    if (!fecha) return false;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const fechaCierre = new Date(`${fecha}T00:00:00`);
    fechaCierre.setHours(0, 0, 0, 0);

    return hoy > fechaCierre;
  }

  function formatearFecha(fecha: string | null | undefined) {
    if (!fecha) return "Fecha no definida";

    const fechaObj = new Date(`${fecha}T00:00:00`);

    return fechaObj.toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function formatearFechaHora(fecha: string | null | undefined) {
    if (!fecha) return "-";

    const fechaObj = new Date(fecha);

    return fechaObj.toLocaleString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const fechaCierreVencida = configuracion
    ? fechaYaPaso(configuracion.fecha_cierre)
    : false;

  const guardarConfiguracionEvento = async () => {
    if (!configuracion) return;

    const camposNumericos: CampoNumericoConfig[] = [
      "monto_minimo",
      "monto_maximo",
      "porcentaje_casa",
      "tasa_minima",
      "tasa_base",
      "tasa_maxima",
      "limite_concentracion",
      "monto_minimo_aplicar_limite",
    ];

    const hayCampoVacio = camposNumericos.some(
      (campo) => configuracion[campo] === ""
    );

    if (hayCampoVacio) {
      setMensajeConfig("Completa todos los campos numéricos antes de guardar.");
      return;
    }

    const montoMinimo = Number(configuracion.monto_minimo);
    const montoMaximo = Number(configuracion.monto_maximo);
    const porcentajeCasa = Number(configuracion.porcentaje_casa);
    const tasaMinima = Number(configuracion.tasa_minima);
    const tasaBase = Number(configuracion.tasa_base);
    const tasaMaxima = Number(configuracion.tasa_maxima);
    const limiteConcentracion = Number(configuracion.limite_concentracion);
    const montoMinimoAplicarLimite = Number(
      configuracion.monto_minimo_aplicar_limite
    );

    if (limiteConcentracion < 50 || limiteConcentracion > 90) {
      setMensajeConfig("El límite de concentración debe estar entre 50% y 90%.");
      return;
    }

    if (montoMinimoAplicarLimite < 0) {
      setMensajeConfig(
        "El monto mínimo para aplicar el límite no puede ser negativo."
      );
      return;
    }

    if (montoMinimo <= 0) {
      setMensajeConfig("El monto mínimo debe ser mayor a 0.");
      return;
    }

    if (montoMaximo < montoMinimo) {
      setMensajeConfig("El monto máximo no puede ser menor que el monto mínimo.");
      return;
    }

    if (porcentajeCasa < 0) {
      setMensajeConfig("El porcentaje de la casa no puede ser negativo.");
      return;
    }

    if (tasaMinima < 0 || tasaBase < 0 || tasaMaxima < 0) {
      setMensajeConfig("Las tasas no pueden ser negativas.");
      return;
    }

    if (tasaMaxima < tasaMinima) {
      setMensajeConfig("La tasa máxima no puede ser menor que la tasa mínima.");
      return;
    }

    if (configuracion.estado === "cerrado" && !configuracion.ganador) {
      setMensajeConfig(
        "Para cerrar el evento debes seleccionar un ganador: Candidato A o Candidato B."
      );
      return;
    }

    if (
      configuracion.estado === "activo" &&
      fechaYaPaso(configuracion.fecha_cierre)
    ) {
      setMensajeConfig(
        "El evento está marcado como activo, pero la fecha de cierre ya venció. Coloca una fecha futura para volver a abrir participaciones."
      );
      return;
    }

    const seguro = window.confirm(
      configuracion.estado === "cerrado"
        ? `¿Guardar cambios y cerrar el evento con ganador Candidato ${configuracion.ganador}?`
        : "¿Guardar cambios en la configuración del evento?"
    );

    if (!seguro) return;

    setGuardandoConfig(true);
    setMensajeConfig("");

    const ganadorFinal =
      configuracion.estado === "activo"
        ? null
        : configuracion.ganador || null;

    const { error: errorConfig } = await supabase
      .from("configuracion_evento")
      .update({
        nombre_evento: configuracion.nombre_evento,
        frase_principal: configuracion.frase_principal,
        monto_minimo: montoMinimo,
        monto_maximo: montoMaximo,
        porcentaje_casa: porcentajeCasa,
        tasa_minima: tasaMinima,
        tasa_base: tasaBase,
        tasa_maxima: tasaMaxima,
        limite_concentracion: limiteConcentracion,
        monto_minimo_aplicar_limite: montoMinimoAplicarLimite,
        fecha_cierre: configuracion.fecha_cierre,
        estado: configuracion.estado,
        ganador: ganadorFinal,
        qr_yape_url: configuracion.qr_yape_url,
        qr_plin_url: configuracion.qr_plin_url,
      })
      .eq("id", configuracion.id);

    if (errorConfig) {
      setGuardandoConfig(false);
      console.error("Error al guardar configuración:", errorConfig);
      setMensajeConfig(`Error al guardar: ${errorConfig.message}`);
      return;
    }

    if (configuracion.estado === "cerrado" && ganadorFinal) {
      const ganador = ganadorFinal as "A" | "B";
      const perdedor = ganador === "A" ? "B" : "A";

      const { error: errorGanadores } = await supabase
        .from("tickets")
        .update({
          estado_resultado: "ganador",
          premio_estado: "pendiente_pago",
        })
        .eq("estado_comprobante", "confirmado")
        .eq("candidato", ganador);

      if (errorGanadores) {
        setGuardandoConfig(false);
        console.error("Error al marcar ganadores:", errorGanadores);
        setMensajeConfig(
          `Error al marcar ganadores: ${errorGanadores.message}`
        );
        return;
      }

      const { error: errorPerdedores } = await supabase
        .from("tickets")
        .update({
          estado_resultado: "perdedor",
          premio_estado: "no_aplica",
        })
        .eq("estado_comprobante", "confirmado")
        .eq("candidato", perdedor);

      if (errorPerdedores) {
        setGuardandoConfig(false);
        console.error("Error al marcar perdedores:", errorPerdedores);
        setMensajeConfig(
          `Error al marcar perdedores: ${errorPerdedores.message}`
        );
        return;
      }
    }

    setGuardandoConfig(false);

    setMensajeConfig(
      configuracion.estado === "cerrado"
        ? `Evento cerrado correctamente. Ganador: Candidato ${ganadorFinal}.`
        : "Configuración guardada correctamente."
    );

    cargarConfiguracionEvento(false);
    cargarTickets();
  };

  const obtenerNombreComprobante = (ticket: Ticket) => {
    return (
      ticket.nombre_comprobante || ticket.comprobante_nombre || "Sin archivo"
    );
  };

  const ticketsConfirmados = tickets.filter(
    (ticket) => ticket.estado_comprobante === "confirmado"
  );

  const ticketsPendientes = tickets.filter(
    (ticket) => ticket.estado_comprobante === "falta_comprobar"
  );

  const ticketsGanadores = tickets.filter(
    (ticket) => ticket.estado_resultado === "ganador"
  );

  const totalRecaudado = ticketsConfirmados.reduce(
    (total, ticket) => total + Number(ticket.monto || 0),
    0
  );

  const porcentajeCasa = configuracion
    ? Number(configuracion.porcentaje_casa || 20)
    : 20;

  const gananciaCasa = totalRecaudado * (porcentajeCasa / 100);

  const disponibleDespuesCasa = totalRecaudado - gananciaCasa;

  const votosA = ticketsConfirmados.filter(
    (ticket) => ticket.candidato === "A"
  ).length;

  const votosB = ticketsConfirmados.filter(
    (ticket) => ticket.candidato === "B"
  ).length;

  const totalPremiosPendientes = ticketsGanadores
    .filter((ticket) => ticket.premio_estado === "pendiente_pago")
    .reduce((total, ticket) => total + Number(ticket.total_recibir || 0), 0);

  const totalPremiosAsignados = ticketsGanadores.reduce(
    (total, ticket) => total + Number(ticket.total_recibir || 0),
    0
  );

  const premiosSiGanaA = ticketsConfirmados
    .filter((ticket) => ticket.candidato === "A")
    .reduce((total, ticket) => total + Number(ticket.total_recibir || 0), 0);

  const premiosSiGanaB = ticketsConfirmados
    .filter((ticket) => ticket.candidato === "B")
    .reduce((total, ticket) => total + Number(ticket.total_recibir || 0), 0);

  const balanceSiGanaA = disponibleDespuesCasa - premiosSiGanaA;
  const balanceSiGanaB = disponibleDespuesCasa - premiosSiGanaB;

  const eventoCerradoConGanador =
    configuracion?.estado === "cerrado" && Boolean(configuracion?.ganador);

  const balanceActual = eventoCerradoConGanador
    ? disponibleDespuesCasa - totalPremiosAsignados
    : 0;

  const mostrarBalanceActual =
    eventoCerradoConGanador && Math.abs(balanceActual) > 0.01;

  const confirmarComprobante = async (ticket: Ticket) => {
    const seguro = window.confirm(
      `¿Estás seguro de confirmar el comprobante del ticket ${ticket.codigo_ticket}?\n\nSi confirmas, el voto será registrado oficialmente.`
    );

    if (!seguro) return;

    const { error } = await supabase
      .from("tickets")
      .update({
        estado_comprobante: "confirmado",
        confirmado_at: new Date().toISOString(),
      })
      .eq("id", ticket.id);

    if (error) {
      alert(`Error al confirmar: ${error.message}`);
      return;
    }

    alert(`Ticket ${ticket.codigo_ticket} confirmado correctamente.`);
    cargarTickets();
  };

  const rechazarComprobante = async (ticket: Ticket) => {
    const seguro = window.confirm(
      `¿Estás seguro de rechazar el comprobante del ticket ${ticket.codigo_ticket}?\n\nEl ticket quedará como rechazado y no contará como voto.`
    );

    if (!seguro) return;

    const { error } = await supabase
      .from("tickets")
      .update({
        estado_comprobante: "rechazado",
        rechazado_at: new Date().toISOString(),
      })
      .eq("id", ticket.id);

    if (error) {
      alert(`Error al rechazar: ${error.message}`);
      return;
    }

    alert(`Ticket ${ticket.codigo_ticket} rechazado correctamente.`);
    cargarTickets();
  };

  const declararGanador = async (candidato: "A" | "B") => {
    if (!configuracion) {
      alert("No se cargó la configuración del evento.");
      return;
    }

    const seguro = window.confirm(
      `¿Estás seguro de declarar ganador al Candidato ${candidato}?\n\nEsta acción cerrará el evento y marcará ganadores/perdedores.`
    );

    if (!seguro) return;

    const perdedor = candidato === "A" ? "B" : "A";

    const { error: errorGanadores } = await supabase
      .from("tickets")
      .update({
        estado_resultado: "ganador",
        premio_estado: "pendiente_pago",
      })
      .eq("estado_comprobante", "confirmado")
      .eq("candidato", candidato);

    if (errorGanadores) {
      alert(`Error al marcar ganadores: ${errorGanadores.message}`);
      return;
    }

    const { error: errorPerdedores } = await supabase
      .from("tickets")
      .update({
        estado_resultado: "perdedor",
        premio_estado: "no_aplica",
      })
      .eq("estado_comprobante", "confirmado")
      .eq("candidato", perdedor);

    if (errorPerdedores) {
      alert(`Error al marcar perdedores: ${errorPerdedores.message}`);
      return;
    }

    const { error: errorConfig } = await supabase
      .from("configuracion_evento")
      .update({
        estado: "cerrado",
        ganador: candidato,
      })
      .eq("id", configuracion.id);

    if (errorConfig) {
      alert(`Error al cerrar evento: ${errorConfig.message}`);
      return;
    }

    alert(`Candidato ${candidato} declarado como ganador.`);
    cargarTickets();
    cargarConfiguracionEvento(false);
  };

  const marcarPremioPagado = async (ticket: Ticket) => {
    const seguro = window.confirm(
      `¿Confirmas que ya pagaste el premio del ticket ${
        ticket.codigo_ticket
      }?\n\nTotal a pagar: S/ ${Number(ticket.total_recibir || 0).toFixed(2)}`
    );

    if (!seguro) return;

    const { error } = await supabase
      .from("tickets")
      .update({
        premio_estado: "pagado",
        pagado_at: new Date().toISOString(),
      })
      .eq("id", ticket.id);

    if (error) {
      alert(`Error al marcar premio como pagado: ${error.message}`);
      return;
    }

    alert(`Premio del ticket ${ticket.codigo_ticket} marcado como pagado.`);
    cargarTickets();
  };

  const eliminarTicket = async (ticket: Ticket) => {
    const esConfirmado = ticket.estado_comprobante === "confirmado";
    const esGanador = ticket.estado_resultado === "ganador";

    const mensajeConfirmacion =
      esConfirmado || esGanador
        ? `ATENCIÓN: El ticket ${ticket.codigo_ticket} ya está confirmado o marcado como ganador.\n\nSi lo eliminas, se quitará del conteo, reportes y premios.\n\n¿Seguro que deseas eliminarlo?`
        : `¿Seguro que deseas eliminar el ticket ${ticket.codigo_ticket}?\n\nEsta acción no se puede deshacer.`;

    const seguro = window.confirm(mensajeConfirmacion);

    if (!seguro) return;

    if (ticket.comprobante_path) {
      const { error: errorStorage } = await supabase.storage
        .from("comprobantes")
        .remove([ticket.comprobante_path]);

      if (errorStorage) {
        console.warn(
          "No se pudo eliminar el archivo del comprobante:",
          errorStorage
        );
      }
    }

    const { error } = await supabase
      .from("tickets")
      .delete()
      .eq("id", ticket.id);

    if (error) {
      alert(`Error al eliminar ticket: ${error.message}`);
      return;
    }

    alert(`Ticket ${ticket.codigo_ticket} eliminado correctamente.`);
    cargarTickets();
  };

  const textoEstado = (estado: string) => {
    if (estado === "falta_comprobar") return "Falta comprobar";
    if (estado === "confirmado") return "Confirmado";
    if (estado === "rechazado") return "Rechazado";
    return estado;
  };

  const estiloEstado = (estado: string) => {
    if (estado === "confirmado") return "bg-green-100 text-green-700";
    if (estado === "falta_comprobar") return "bg-yellow-100 text-yellow-700";
    if (estado === "rechazado") return "bg-red-100 text-red-700";
    return "bg-gray-100 text-gray-700";
  };

  const textoResultado = (estado: string) => {
    if (estado === "pendiente") return "Pendiente";
    if (estado === "ganador") return "Ganador";
    if (estado === "perdedor") return "Perdedor";
    return estado;
  };

  const estiloResultado = (estado: string) => {
    if (estado === "ganador") return "bg-green-100 text-green-700";
    if (estado === "perdedor") return "bg-red-100 text-red-700";
    return "bg-gray-100 text-gray-700";
  };

  const textoPremio = (estado: string) => {
    if (estado === "pendiente_pago") return "Pendiente de pago";
    if (estado === "pagado") return "Pagado";
    if (estado === "observado") return "Observado";
    if (estado === "no_aplica") return "No aplica";
    return estado;
  };

  const estiloPremio = (estado: string) => {
    if (estado === "pendiente_pago") return "bg-yellow-100 text-yellow-700";
    if (estado === "pagado") return "bg-green-100 text-green-700";
    if (estado === "observado") return "bg-red-100 text-red-700";
    return "bg-gray-100 text-gray-700";
  };

  if (!adminAutorizado) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
        <div className="rounded-2xl bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold text-gray-900">
            Verificando acceso...
          </h1>
          <p className="mt-2 text-gray-500">
            Validando sesión del administrador.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <section className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              ChutoPremios
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-gray-900 md:text-4xl">
              Panel del administrador
            </h1>

            <p className="mt-3 text-gray-600">
              Desde aquí podrás revisar comprobantes, confirmar participaciones,
              configurar el evento y controlar los premios.
            </p>
          </div>

          <button
            type="button"
            onClick={cerrarSesionAdmin}
            className="rounded-xl bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-700"
          >
            Cerrar sesión admin
          </button>
        </div>

        {mensaje && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {mensaje}
          </div>
        )}

        <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-3 lg:grid-cols-7">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow">
            <p className="text-sm text-gray-500">
              Total recaudado confirmado
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              S/ {totalRecaudado.toFixed(2)}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow">
            <p className="text-sm text-gray-500">
              Ganancia casa, {porcentajeCasa}%
            </p>
            <p className="mt-2 text-2xl font-bold text-green-600">
              S/ {gananciaCasa.toFixed(2)}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Votos Candidato A</p>
            <p className="mt-2 text-2xl font-bold text-blue-600">{votosA}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Votos Candidato B</p>
            <p className="mt-2 text-2xl font-bold text-red-600">{votosB}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Pendientes</p>
            <p className="mt-2 text-2xl font-bold text-yellow-600">
              {ticketsPendientes.length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Premios pendientes</p>
            <p className="mt-2 text-2xl font-bold text-purple-600">
              S/ {totalPremiosPendientes.toFixed(2)}
            </p>
          </div>

          {mostrarBalanceActual && (
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow">
              <p className="text-sm text-gray-500">
                {balanceActual >= 0 ? "Saldo restante" : "Riesgo / pérdida"}
              </p>

              <p
                className={`mt-2 text-2xl font-bold ${
                  balanceActual >= 0 ? "text-orange-600" : "text-red-600"
                }`}
              >
                S/ {Math.abs(balanceActual).toFixed(2)}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Balance actual del evento
              </p>
            </div>
          )}
        </div>

        {configuracion && (
          <div className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                Configuración del evento
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Edita montos, tasas, límite 70/30, QR y estado general del
                evento sin entrar a Supabase.
              </p>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div
                  className={`rounded-xl border p-4 ${
                    configuracion.estado === "activo"
                      ? "border-green-200 bg-green-50 text-green-700"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  <p className="text-sm font-semibold">Estado configurado</p>
                  <p className="mt-1 text-lg font-bold">
                    {configuracion.estado === "activo" ? "Activo" : "Cerrado"}
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-4 ${
                    fechaCierreVencida
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-blue-200 bg-blue-50 text-blue-700"
                  }`}
                >
                  <p className="text-sm font-semibold">Fecha de cierre</p>
                  <p className="mt-1 text-lg font-bold">
                    {formatearFecha(configuracion.fecha_cierre)}
                  </p>

                  {fechaCierreVencida ? (
                    <p className="mt-1 text-sm font-semibold">
                      La fecha ya venció.
                    </p>
                  ) : (
                    <p className="mt-1 text-sm font-semibold">
                      La fecha sigue vigente.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 text-purple-700">
                  <p className="text-sm font-semibold">
                    Límite de concentración
                  </p>
                  <p className="mt-1 text-lg font-bold">
                    {Number(configuracion.limite_concentracion || 0).toFixed(0)}
                    % /{" "}
                    {(
                      100 - Number(configuracion.limite_concentracion || 0)
                    ).toFixed(0)}
                    %
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    Desde S/{" "}
                    {Number(
                      configuracion.monto_minimo_aplicar_limite || 0
                    ).toFixed(2)}
                  </p>
                </div>
              </div>

              {configuracion.estado === "activo" && fechaCierreVencida && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
                  <p className="font-bold">Atención</p>
                  <p className="mt-1 text-sm">
                    Aunque el estado está en activo, la fecha de cierre ya pasó.
                    Para volver a abrir el evento, cambia la fecha de cierre a
                    una fecha futura y guarda la configuración.
                  </p>
                </div>
              )}
            </div>

            {mensajeConfig && (
              <div className="mb-5 rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
                {mensajeConfig}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Nombre del evento
                </label>
                <input
                  type="text"
                  value={configuracion.nombre_evento || ""}
                  onChange={(e) =>
                    setConfiguracion({
                      ...configuracion,
                      nombre_evento: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Frase principal
                </label>
                <input
                  type="text"
                  value={configuracion.frase_principal || ""}
                  onChange={(e) =>
                    setConfiguracion({
                      ...configuracion,
                      frase_principal: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Monto mínimo
                </label>
                <input
                  type="number"
                  value={configuracion.monto_minimo}
                  onChange={(e) =>
                    actualizarNumeroConfig("monto_minimo", e.target.value)
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Monto máximo
                </label>
                <input
                  type="number"
                  value={configuracion.monto_maximo}
                  onChange={(e) =>
                    actualizarNumeroConfig("monto_maximo", e.target.value)
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Porcentaje casa
                </label>
                <input
                  type="number"
                  value={configuracion.porcentaje_casa}
                  onChange={(e) =>
                    actualizarNumeroConfig("porcentaje_casa", e.target.value)
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Tasa mínima
                </label>
                <input
                  type="number"
                  value={configuracion.tasa_minima}
                  onChange={(e) =>
                    actualizarNumeroConfig("tasa_minima", e.target.value)
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Tasa base
                </label>
                <input
                  type="number"
                  value={configuracion.tasa_base}
                  onChange={(e) =>
                    actualizarNumeroConfig("tasa_base", e.target.value)
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Tasa máxima
                </label>
                <input
                  type="number"
                  value={configuracion.tasa_maxima}
                  onChange={(e) =>
                    actualizarNumeroConfig("tasa_maxima", e.target.value)
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Límite de concentración (%)
                </label>
                <input
                  type="number"
                  value={configuracion.limite_concentracion}
                  onChange={(e) =>
                    actualizarNumeroConfig(
                      "limite_concentracion",
                      e.target.value
                    )
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Ejemplo: 70 significa que un candidato no puede superar el 70%
                  del monto acumulado.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Monto mínimo para aplicar límite
                </label>
                <input
                  type="number"
                  value={configuracion.monto_minimo_aplicar_limite}
                  onChange={(e) =>
                    actualizarNumeroConfig(
                      "monto_minimo_aplicar_limite",
                      e.target.value
                    )
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Ejemplo: si es S/ 100, el límite 70/30 recién se aplica desde
                  S/ 100 acumulados.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Fecha de cierre
                </label>
                <input
                  type="date"
                  value={configuracion.fecha_cierre || ""}
                  onChange={(e) =>
                    setConfiguracion({
                      ...configuracion,
                      fecha_cierre: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Estado del evento
                </label>
                <select
                  value={configuracion.estado}
                  onChange={(e) =>
                    setConfiguracion({
                      ...configuracion,
                      estado: e.target.value,
                      ganador:
                        e.target.value === "activo"
                          ? null
                          : configuracion.ganador,
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                >
                  <option value="activo">Activo</option>
                  <option value="cerrado">Cerrado</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Ganador
                </label>
                <select
                  value={configuracion.ganador || ""}
                  onChange={(e) =>
                    setConfiguracion({
                      ...configuracion,
                      ganador: e.target.value || null,
                    })
                  }
                  disabled={configuracion.estado === "activo"}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black disabled:bg-gray-100"
                >
                  <option value="">Sin ganador</option>
                  <option value="A">Candidato A</option>
                  <option value="B">Candidato B</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  QR Yape URL
                </label>
                <input
                  type="text"
                  value={configuracion.qr_yape_url || ""}
                  onChange={(e) =>
                    setConfiguracion({
                      ...configuracion,
                      qr_yape_url: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  QR Plin URL
                </label>
                <input
                  type="text"
                  value={configuracion.qr_plin_url || ""}
                  onChange={(e) =>
                    setConfiguracion({
                      ...configuracion,
                      qr_plin_url: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 md:flex-row">
              <button
                type="button"
                onClick={guardarConfiguracionEvento}
                disabled={guardandoConfig}
                className="rounded-xl bg-black px-5 py-3 font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {guardandoConfig ? "Guardando..." : "Guardar configuración"}
              </button>

              <button
                type="button"
                onClick={() => cargarConfiguracionEvento()}
                className="rounded-xl bg-gray-200 px-5 py-3 font-semibold text-gray-800 hover:bg-gray-300"
              >
                Recargar configuración
              </button>
            </div>
          </div>
        )}

        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-gray-900">
              Declarar ganador
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Al declarar un ganador, se cerrará el evento y se marcarán los
              tickets confirmados como ganadores o perdedores.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => declararGanador("A")}
                disabled={configuracion?.estado === "cerrado"}
                className="rounded-xl bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                Declarar ganador A
              </button>

              <button
                type="button"
                onClick={() => declararGanador("B")}
                disabled={configuracion?.estado === "cerrado"}
                className="rounded-xl bg-purple-600 px-4 py-3 font-bold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                Declarar ganador B
              </button>
            </div>

            {configuracion?.estado === "cerrado" && (
              <div className="mt-5 rounded-xl bg-green-50 p-4 text-green-700">
                <p className="font-bold">
                  Evento cerrado. Ganador: Candidato{" "}
                  {configuracion.ganador || "-"}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-gray-900">
              Resumen financiero
            </h2>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Total confirmado</span>
                <span className="font-bold">
                  S/ {totalRecaudado.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">
                  Ganancia casa ({porcentajeCasa}%)
                </span>
                <span className="font-bold text-green-600">
                  S/ {gananciaCasa.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">
                  Disponible después de casa
                </span>
                <span className="font-bold text-blue-600">
                  S/ {disponibleDespuesCasa.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Premios pendientes</span>
                <span className="font-bold text-purple-600">
                  S/ {totalPremiosPendientes.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Premios asignados</span>
                <span className="font-bold text-gray-900">
                  S/ {totalPremiosAsignados.toFixed(2)}
                </span>
              </div>

              <div className="border-t pt-3">
                {eventoCerradoConGanador ? (
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {balanceActual >= 0
                        ? "Saldo restante actual"
                        : "Riesgo / pérdida actual"}
                    </span>

                    <span
                      className={`font-bold ${
                        balanceActual >= 0 ? "text-orange-600" : "text-red-600"
                      }`}
                    >
                      S/ {Math.abs(balanceActual).toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Balance actual</span>
                    <span className="font-bold text-gray-500">
                      Sin ganador declarado
                    </span>
                  </div>
                )}
              </div>
            </div>

            <p className="mt-4 rounded-xl bg-yellow-50 p-3 text-xs text-yellow-700">
              Los escenarios se actualizan con tickets confirmados. Te muestran
              cuánto pagarías si gana cada candidato y si quedaría saldo o
              existiría pérdida.
            </p>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div
                className={`rounded-2xl border p-4 ${
                  balanceSiGanaA >= 0
                    ? "border-green-200 bg-green-50"
                    : "border-red-200 bg-red-50"
                }`}
              >
                <p className="text-sm font-semibold text-gray-600">
                  Escenario si gana A
                </p>

                <p className="mt-2 text-sm text-gray-700">
                  Premios a pagar:
                  <span className="ml-1 font-bold">
                    S/ {premiosSiGanaA.toFixed(2)}
                  </span>
                </p>

                <p
                  className={`mt-2 text-xl font-extrabold ${
                    balanceSiGanaA >= 0 ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {balanceSiGanaA >= 0 ? "Saldo: " : "Faltaría: "}
                  S/ {Math.abs(balanceSiGanaA).toFixed(2)}
                </p>
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  balanceSiGanaB >= 0
                    ? "border-green-200 bg-green-50"
                    : "border-red-200 bg-red-50"
                }`}
              >
                <p className="text-sm font-semibold text-gray-600">
                  Escenario si gana B
                </p>

                <p className="mt-2 text-sm text-gray-700">
                  Premios a pagar:
                  <span className="ml-1 font-bold">
                    S/ {premiosSiGanaB.toFixed(2)}
                  </span>
                </p>

                <p
                  className={`mt-2 text-xl font-extrabold ${
                    balanceSiGanaB >= 0 ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {balanceSiGanaB >= 0 ? "Saldo: " : "Faltaría: "}
                  S/ {Math.abs(balanceSiGanaB).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
          <div className="border-b p-6">
            <h2 className="text-xl font-bold text-gray-900">
              Comprobantes pendientes
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Revisa los pagos subidos por los usuarios antes de confirmar su
              voto.
            </p>
          </div>

          {cargando && (
            <div className="p-6 text-center text-gray-600">
              Cargando tickets...
            </div>
          )}

          {!cargando && ticketsPendientes.length === 0 && (
            <div className="p-6 text-center text-gray-600">
              No hay comprobantes pendientes.
            </div>
          )}

          {!cargando && ticketsPendientes.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-4 text-left">Ticket</th>
                    <th className="p-4 text-left">Usuario</th>
                    <th className="p-4 text-left">DNI</th>
                    <th className="p-4 text-left">Celular</th>
                    <th className="p-4 text-left">Candidato</th>
                    <th className="p-4 text-left">Monto</th>
                    <th className="p-4 text-left">Método</th>
                    <th className="p-4 text-left">Comprobante</th>
                    <th className="p-4 text-left">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {ticketsPendientes.map((ticket) => (
                    <tr key={ticket.id} className="border-t">
                      <td className="p-4 font-bold text-gray-900">
                        {ticket.codigo_ticket}
                      </td>

                      <td className="p-4">
                        <p className="font-semibold text-gray-900">
                          {ticket.usuarios?.nombre_completo || "Sin nombre"}
                        </p>
                        <p className="text-gray-500">
                          {ticket.usuarios?.correo || "Sin correo"}
                        </p>
                      </td>

                      <td className="p-4 text-gray-700">
                        {ticket.usuarios?.dni || "-"}
                      </td>

                      <td className="p-4 text-gray-700">
                        {ticket.usuarios?.celular || "-"}
                      </td>

                      <td className="p-4 font-bold">
                        Candidato {ticket.candidato}
                      </td>

                      <td className="p-4 font-bold">
                        S/ {Number(ticket.monto || 0).toFixed(2)}
                      </td>

                      <td className="p-4">{ticket.metodo_pago || "-"}</td>

                      <td className="p-4">
                        {ticket.comprobante_url ? (
                          <a
                            href={ticket.comprobante_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            Ver comprobante
                          </a>
                        ) : (
                          <span className="text-gray-500">
                            {obtenerNombreComprobante(ticket)}
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => confirmarComprobante(ticket)}
                            className="rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700"
                          >
                            Confirmar
                          </button>

                          <button
                            type="button"
                            onClick={() => rechazarComprobante(ticket)}
                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                          >
                            Rechazar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mb-8 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
          <div className="border-b p-6">
            <h2 className="text-xl font-bold text-gray-900">Ganadores</h2>

            <p className="mt-1 text-sm text-gray-500">
              Lista de tickets ganadores y estado de pago del premio.
            </p>
          </div>

          {ticketsGanadores.length === 0 ? (
            <div className="p-6 text-center text-gray-600">
              Todavía no hay tickets ganadores.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-4 text-left">Ticket</th>
                    <th className="p-4 text-left">Usuario</th>
                    <th className="p-4 text-left">Candidato</th>
                    <th className="p-4 text-left">Monto</th>
                    <th className="p-4 text-left">Tasa</th>
                    <th className="p-4 text-left">Premio</th>
                    <th className="p-4 text-left">Estado premio</th>
                    <th className="p-4 text-left">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {ticketsGanadores.map((ticket) => (
                    <tr key={ticket.id} className="border-t">
                      <td className="p-4 font-bold text-gray-900">
                        {ticket.codigo_ticket}
                      </td>

                      <td className="p-4">
                        <p className="font-semibold text-gray-900">
                          {ticket.usuarios?.nombre_completo || "Sin nombre"}
                        </p>
                        <p className="text-gray-500">
                          DNI: {ticket.usuarios?.dni || "-"} | Cel:{" "}
                          {ticket.usuarios?.celular || "-"}
                        </p>
                      </td>

                      <td className="p-4 font-bold">
                        Candidato {ticket.candidato}
                      </td>

                      <td className="p-4">
                        S/ {Number(ticket.monto || 0).toFixed(2)}
                      </td>

                      <td className="p-4">
                        {Number(ticket.tasa_ganancia || 0).toFixed(0)}%
                      </td>

                      <td className="p-4 font-bold text-green-700">
                        S/ {Number(ticket.total_recibir || 0).toFixed(2)}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${estiloPremio(
                            ticket.premio_estado
                          )}`}
                        >
                          {textoPremio(ticket.premio_estado)}
                        </span>
                      </td>

                      <td className="p-4">
                        {ticket.premio_estado !== "pagado" ? (
                          <button
                            type="button"
                            onClick={() => marcarPremioPagado(ticket)}
                            className="rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700"
                          >
                            Marcar pagado
                          </button>
                        ) : (
                          <span className="text-xs text-gray-500">
                            Pagado el {formatearFechaHora(ticket.pagado_at)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
          <div className="border-b p-6">
            <h2 className="text-xl font-bold text-gray-900">
              Todos los tickets
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Vista general de todos los tickets registrados en el sistema.
            </p>
          </div>

          {cargando ? (
            <div className="p-6 text-center text-gray-600">
              Cargando tickets...
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-6 text-center text-gray-600">
              Todavía no hay tickets registrados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-4 text-left">Ticket</th>
                    <th className="p-4 text-left">Usuario</th>
                    <th className="p-4 text-left">Candidato</th>
                    <th className="p-4 text-left">Monto</th>
                    <th className="p-4 text-left">Tasa</th>
                    <th className="p-4 text-left">Total si gana</th>
                    <th className="p-4 text-left">Comprobante</th>
                    <th className="p-4 text-left">Resultado</th>
                    <th className="p-4 text-left">Premio</th>
                    <th className="p-4 text-left">Fecha</th>
                    <th className="p-4 text-left">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {tickets.map((ticket) => (
                    <tr key={ticket.id} className="border-t align-top">
                      <td className="p-4">
                        <p className="font-bold text-gray-900">
                          {ticket.codigo_ticket}
                        </p>
                        <p className="text-xs text-gray-500">
                          {ticket.metodo_pago || "Sin método"}
                        </p>
                      </td>

                      <td className="p-4">
                        <p className="font-semibold text-gray-900">
                          {ticket.usuarios?.nombre_completo || "Sin nombre"}
                        </p>
                        <p className="text-xs text-gray-500">
                          DNI: {ticket.usuarios?.dni || "-"}
                        </p>
                        <p className="text-xs text-gray-500">
                          Cel: {ticket.usuarios?.celular || "-"}
                        </p>
                      </td>

                      <td className="p-4 font-bold">
                        Candidato {ticket.candidato}
                      </td>

                      <td className="p-4">
                        S/ {Number(ticket.monto || 0).toFixed(2)}
                      </td>

                      <td className="p-4">
                        {Number(ticket.tasa_ganancia || 0).toFixed(0)}%
                      </td>

                      <td className="p-4 font-bold text-green-700">
                        S/ {Number(ticket.total_recibir || 0).toFixed(2)}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${estiloEstado(
                            ticket.estado_comprobante
                          )}`}
                        >
                          {textoEstado(ticket.estado_comprobante)}
                        </span>

                        {ticket.comprobante_url && (
                          <a
                            href={ticket.comprobante_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 block text-xs font-semibold text-blue-600 hover:underline"
                          >
                            Ver archivo
                          </a>
                        )}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${estiloResultado(
                            ticket.estado_resultado
                          )}`}
                        >
                          {textoResultado(ticket.estado_resultado)}
                        </span>
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${estiloPremio(
                            ticket.premio_estado
                          )}`}
                        >
                          {textoPremio(ticket.premio_estado)}
                        </span>
                      </td>

                      <td className="p-4 text-xs text-gray-500">
                        {formatearFechaHora(ticket.created_at)}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-col gap-2">
                          {ticket.estado_comprobante === "falta_comprobar" && (
                            <>
                              <button
                                type="button"
                                onClick={() => confirmarComprobante(ticket)}
                                className="rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700"
                              >
                                Confirmar
                              </button>

                              <button
                                type="button"
                                onClick={() => rechazarComprobante(ticket)}
                                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
                              >
                                Rechazar
                              </button>
                            </>
                          )}

                          {ticket.estado_resultado === "ganador" &&
                            ticket.premio_estado !== "pagado" && (
                              <button
                                type="button"
                                onClick={() => marcarPremioPagado(ticket)}
                                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                              >
                                Premio pagado
                              </button>
                            )}

                          <button
                            type="button"
                            onClick={() => eliminarTicket(ticket)}
                            className="rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-800"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}