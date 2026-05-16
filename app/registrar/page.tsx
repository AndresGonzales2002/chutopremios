"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Candidato = "A" | "B";

type ConfiguracionEvento = {
  nombre_evento: string;
  fecha_cierre: string;
  estado: string;
  ganador: string | null;
};

type UsuarioExistente = {
  id: string;
  nombre_completo: string;
  dni: string;
  celular: string;
};

type UbigeoDepartamento = {
  id: string;
  name: string;
};

type UbigeoProvincia = {
  id: string;
  name: string;
  department_id: string;
};

type UbigeoDistrito = {
  id: string;
  name: string;
  province_id: string;
  department_id?: string;
};

const UBIGEO_DEPARTAMENTOS_URL =
  "https://raw.githubusercontent.com/ernestorivero/Ubigeo-Peru/master/json/ubigeo_peru_2016_departamentos.json";
const UBIGEO_PROVINCIAS_URL =
  "https://raw.githubusercontent.com/ernestorivero/Ubigeo-Peru/master/json/ubigeo_peru_2016_provincias.json";
const UBIGEO_DISTRITOS_URL =
  "https://raw.githubusercontent.com/ernestorivero/Ubigeo-Peru/master/json/ubigeo_peru_2016_distritos.json";

function limpiarUbigeoNombre(valor: string) {
  return valor.replace(/\s+/g, " ").trim();
}

function normalizarCandidato(valor: string | null): Candidato | null {
  if (!valor) return null;

  const texto = valor.trim().toUpperCase();

  if (texto === "A" || texto.includes("CANDIDATO A")) return "A";
  if (texto === "B" || texto.includes("CANDIDATO B")) return "B";

  return null;
}

function fechaYaPaso(fecha: string) {
  if (!fecha) return false;

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const fechaCierre = new Date(`${fecha}T00:00:00`);
  fechaCierre.setHours(0, 0, 0, 0);

  return hoy > fechaCierre;
}

function formatearFecha(fecha: string) {
  if (!fecha) return "Fecha no definida";

  const fechaObj = new Date(`${fecha}T00:00:00`);

  return fechaObj.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function RegistrarPage() {
  const router = useRouter();

  const [candidato, setCandidato] = useState<Candidato | null>(null);
  const [configuracion, setConfiguracion] =
    useState<ConfiguracionEvento | null>(null);

  const [nombreCompleto, setNombreCompleto] = useState("");
  const [dni, setDni] = useState("");
  const [celular, setCelular] = useState("");
  const [correo, setCorreo] = useState("");
  const [departamento, setDepartamento] = useState("");
  const [departamentoId, setDepartamentoId] = useState("");
  const [provincia, setProvincia] = useState("");
  const [provinciaId, setProvinciaId] = useState("");
  const [distrito, setDistrito] = useState("");

  const [departamentos, setDepartamentos] = useState<UbigeoDepartamento[]>([]);
  const [provincias, setProvincias] = useState<UbigeoProvincia[]>([]);
  const [distritos, setDistritos] = useState<UbigeoDistrito[]>([]);
  const [cargandoUbigeo, setCargandoUbigeo] = useState(false);

  const [cargando, setCargando] = useState(true);
  const [registrando, setRegistrando] = useState(false);
  const [error, setError] = useState("");

  const provinciasDisponibles = departamentoId
    ? provincias.filter(
        (provinciaItem) => provinciaItem.department_id === departamentoId
      )
    : [];

  const distritosDisponibles = provinciaId
    ? distritos.filter((distritoItem) => distritoItem.province_id === provinciaId)
    : [];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const candidatoParam = params.get("candidato");
    const candidatoNormalizado = normalizarCandidato(candidatoParam);

    if (!candidatoNormalizado) {
      setError("No se encontró el candidato seleccionado.");
      setCargando(false);
      return;
    }

    setCandidato(candidatoNormalizado);
    cargarConfiguracionEvento();
    cargarUbigeo();
  }, []);

  async function cargarConfiguracionEvento() {
    try {
      setCargando(true);
      setError("");

      const { data, error } = await supabase
        .from("configuracion_evento")
        .select("nombre_evento, fecha_cierre, estado, ganador")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (error) {
        throw error;
      }

      setConfiguracion(data as ConfiguracionEvento);
    } catch (err) {
      console.error("Error al cargar configuración:", err);
      setError("No se pudo cargar la configuración del evento.");
    } finally {
      setCargando(false);
    }
  }

  async function cargarUbigeo() {
    try {
      setCargandoUbigeo(true);

      const [departamentosResponse, provinciasResponse, distritosResponse] =
        await Promise.all([
          fetch(UBIGEO_DEPARTAMENTOS_URL),
          fetch(UBIGEO_PROVINCIAS_URL),
          fetch(UBIGEO_DISTRITOS_URL),
        ]);

      if (
        !departamentosResponse.ok ||
        !provinciasResponse.ok ||
        !distritosResponse.ok
      ) {
        throw new Error("No se pudo cargar el ubigeo del Perú.");
      }

      const departamentosData =
        (await departamentosResponse.json()) as UbigeoDepartamento[];
      const provinciasData =
        (await provinciasResponse.json()) as UbigeoProvincia[];
      const distritosData =
        (await distritosResponse.json()) as UbigeoDistrito[];

      setDepartamentos(
        departamentosData.map((item) => ({
          ...item,
          name: limpiarUbigeoNombre(item.name),
        }))
      );

      setProvincias(
        provinciasData.map((item) => ({
          ...item,
          name: limpiarUbigeoNombre(item.name),
        }))
      );

      setDistritos(
        distritosData.map((item) => ({
          ...item,
          name: limpiarUbigeoNombre(item.name),
        }))
      );
    } catch (err) {
      console.error("Error al cargar ubigeo:", err);
      setError(
        "No se pudieron cargar los departamentos, provincias y distritos del Perú."
      );
    } finally {
      setCargandoUbigeo(false);
    }
  }

  function eventoEstaCerrado() {
    if (!configuracion) return true;

    return (
      configuracion.estado !== "activo" ||
      fechaYaPaso(configuracion.fecha_cierre)
    );
  }

  function validarFormulario() {
    if (!candidato) {
      return "No se encontró el candidato seleccionado.";
    }

    if (!configuracion || eventoEstaCerrado()) {
      return "El evento ya está cerrado. No se pueden registrar nuevas participaciones.";
    }

    if (!nombreCompleto.trim()) {
      return "Ingresa tu nombre completo.";
    }

    if (nombreCompleto.trim().length < 5) {
      return "Ingresa tu nombre completo correctamente.";
    }

    if (!dni.trim()) {
      return "Ingresa tu DNI.";
    }

    if (dni.trim().length !== 8) {
      return "El DNI debe tener 8 dígitos.";
    }

    if (!celular.trim()) {
      return "Ingresa tu número de celular.";
    }

    if (celular.trim().length !== 9) {
      return "El celular debe tener 9 dígitos.";
    }

    if (!correo.trim()) {
      return "Ingresa tu correo.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      return "Ingresa un correo válido.";
    }

    if (!departamento.trim()) {
      return "Selecciona tu departamento.";
    }

    if (!provincia.trim()) {
      return "Selecciona tu provincia.";
    }

    if (!distrito.trim()) {
      return "Selecciona tu distrito.";
    }

    return "";
  }

  async function registrarUsuario() {
    try {
      setError("");

      const validacion = validarFormulario();

      if (validacion) {
        setError(validacion);
        return;
      }

      setRegistrando(true);

      const dniLimpio = dni.trim();
      const celularLimpio = celular.trim();
      const correoLimpio = correo.trim().toLowerCase();
      const nombreLimpio = nombreCompleto.trim();

      const { data: usuarioExistente, error: errorBusqueda } = await supabase
        .from("usuarios")
        .select("id, nombre_completo, dni, celular")
        .or(`dni.eq.${dniLimpio},celular.eq.${celularLimpio}`)
        .limit(1)
        .maybeSingle();

      if (errorBusqueda) {
        throw errorBusqueda;
      }

      let usuarioId = "";

      if (usuarioExistente) {
        const usuario = usuarioExistente as UsuarioExistente;

        if (usuario.dni !== dniLimpio || usuario.celular !== celularLimpio) {
          setError(
            "El DNI o celular ya está registrado con otro usuario. Revisa tus datos o inicia sesión."
          );
          return;
        }

        const { error: errorUpdate } = await supabase
          .from("usuarios")
          .update({
            nombre_completo: nombreLimpio,
            correo: correoLimpio,
            departamento: departamento.trim(),
            provincia: provincia.trim(),
            distrito: distrito.trim(),
            celular_verificado: true,
          })
          .eq("id", usuario.id);

        if (errorUpdate) {
          throw errorUpdate;
        }

        usuarioId = usuario.id;
      } else {
        const { data: nuevoUsuario, error: errorInsert } = await supabase
          .from("usuarios")
          .insert({
            nombre_completo: nombreLimpio,
            dni: dniLimpio,
            celular: celularLimpio,
            correo: correoLimpio,
            departamento: departamento.trim(),
            provincia: provincia.trim(),
            distrito: distrito.trim(),
            celular_verificado: true,
          })
          .select("id")
          .single();

        if (errorInsert) {
          throw errorInsert;
        }

        usuarioId = nuevoUsuario.id;
      }

      localStorage.setItem("chutopremios_usuario_id", usuarioId);
      localStorage.setItem("chutopremios_nombre", nombreLimpio);

      router.push(`/pago?candidato=${candidato}&usuario=${usuarioId}`);
    } catch (err: any) {
      console.error("Error al registrar usuario:", err);

      setError(
        err?.message
          ? `No se pudo registrar el usuario: ${err.message}`
          : "No se pudo registrar el usuario."
      );
    } finally {
      setRegistrando(false);
    }
  }

  if (cargando) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white">
        <div className="absolute inset-0 z-0 bg-black/30" />

        <section className="relative z-10 mx-auto max-w-xl rounded-[2rem] border border-orange-300/50 bg-gradient-to-br from-orange-400/22 via-[#102018]/88 to-green-400/20 p-8 text-center shadow-[0_25px_70px_rgba(0,0,0,0.52),0_0_32px_rgba(249,115,22,0.22),0_0_32px_rgba(34,197,94,0.18)] backdrop-blur-2xl ring-1 ring-white/25">
          <p className="text-white/80">Cargando registro...</p>
        </section>
      </main>
    );
  }

  if (error && !candidato) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white">
        <div className="absolute inset-0 z-0 bg-black/30" />

        <section className="relative z-10 mx-auto max-w-xl rounded-[2rem] border border-red-300/40 bg-gradient-to-br from-red-400/18 via-[#180b0b]/88 to-orange-400/16 p-8 shadow-[0_25px_70px_rgba(0,0,0,0.52),0_0_32px_rgba(248,113,113,0.22)] backdrop-blur-2xl ring-1 ring-white/25">
          <h1 className="mb-3 text-2xl font-black text-red-200">
            No se pudo continuar
          </h1>

          <p className="mb-6 text-white/75">{error}</p>

          <button
            type="button"
            onClick={() => router.push("/#participa")}
            className="w-full rounded-2xl bg-gradient-to-r from-orange-300 via-yellow-300 to-green-400 px-5 py-4 font-black text-[#07110b] shadow-[0_17px_38px_rgba(251,146,60,0.38),0_0_22px_rgba(34,197,94,0.20)] transition hover:scale-[1.02]"
          >
            Volver a participar
          </button>
        </section>
      </main>
    );
  }

  const eventoCerrado = eventoEstaCerrado();
  const fechaVencida = configuracion
    ? fechaYaPaso(configuracion.fecha_cierre)
    : false;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white sm:px-8 lg:px-10">
      <div className="absolute inset-0 z-0 bg-black/30" />
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.02),rgba(7,17,11,0.50)_92%)]" />

      <section className="relative z-10 mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-3 rounded-full border border-orange-300/45 bg-gradient-to-r from-orange-400/25 via-[#102018]/85 to-green-400/20 px-5 py-2 text-sm font-black text-orange-100 shadow-[0_14px_34px_rgba(0,0,0,0.32),0_0_18px_rgba(249,115,22,0.18)] backdrop-blur-xl ring-1 ring-white/20">
            <span className="text-xl">🧾</span>
            Registro de participante
          </div>

          <h1 className="mt-5 text-4xl font-black leading-tight drop-shadow-[0_5px_20px_rgba(0,0,0,0.65)] sm:text-5xl">
            Completa tus datos para
            <span className="block bg-gradient-to-r from-orange-300 via-yellow-200 to-green-300 bg-clip-text text-transparent">
              continuar al pago
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-white/85 drop-shadow-[0_3px_12px_rgba(0,0,0,0.65)]">
            Estás participando por el{" "}
            <span className="font-black text-orange-300">
              Candidato {candidato}
            </span>
            .
          </p>

          {configuracion?.fecha_cierre && (
            <p className="mt-3 text-sm font-semibold text-white/70 drop-shadow-[0_3px_12px_rgba(0,0,0,0.65)]">
              Fecha de cierre: {formatearFecha(configuracion.fecha_cierre)}
            </p>
          )}
        </div>

        <div className="relative overflow-hidden rounded-[2.5rem] border border-orange-300/50 bg-gradient-to-br from-orange-400/20 via-[#102018]/88 to-green-400/20 p-5 shadow-[0_28px_75px_rgba(0,0,0,0.58),0_0_36px_rgba(249,115,22,0.24),0_0_36px_rgba(34,197,94,0.20)] backdrop-blur-2xl ring-1 ring-white/25 sm:p-7">
          <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-orange-300/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-green-300/70 to-transparent" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-44 w-44 rounded-full bg-orange-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-44 w-44 rounded-full bg-green-400/15 blur-3xl" />

          <div className="relative z-10">
            {eventoCerrado && (
              <div className="mb-6 rounded-[1.5rem] border border-red-300/35 bg-red-300/15 p-5 text-red-100 shadow-[0_14px_34px_rgba(0,0,0,0.28),0_0_18px_rgba(248,113,113,0.16)]">
                <p className="font-black">Evento cerrado</p>

                <p className="mt-1 text-sm text-white/75">
                  Ya no se pueden registrar nuevas participaciones.
                </p>

                {fechaVencida && (
                  <p className="mt-1 text-sm font-semibold text-red-200">
                    La fecha de cierre ya venció.
                  </p>
                )}

                {configuracion?.ganador && (
                  <p className="mt-1 text-sm font-black text-red-200">
                    Ganador: Candidato {configuracion.ganador}
                  </p>
                )}
              </div>
            )}

            {!eventoCerrado && (
              <>
                <div className="mb-6 rounded-[1.7rem] border border-orange-300/45 bg-gradient-to-br from-orange-300/18 via-white/[0.09] to-green-300/12 p-5 shadow-[0_14px_34px_rgba(0,0,0,0.26),0_0_20px_rgba(249,115,22,0.14)] backdrop-blur">
                  <p className="text-sm font-black uppercase tracking-[0.25em] text-orange-300">
                    Importante
                  </p>

                  <h2 className="mt-3 text-xl font-black text-white">
                    Revisa bien tus datos antes de continuar
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-white/75">
                    Ingresa tu nombre completo, DNI, número de celular, correo,
                    departamento, provincia y distrito de forma correcta. Estos datos serán
                    usados para identificar tu participación, validar tus tickets
                    y contactarte en caso corresponda. Si colocas información
                    incorrecta, podrías tener problemas para verificar tu
                    participación o reclamar un premio.
                  </p>
                </div>

                <div className="grid gap-5">
                  <div>
                    <label className="mb-2 block text-sm font-black text-white/90">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      value={nombreCompleto}
                      onChange={(e) => setNombreCompleto(e.target.value)}
                      className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 text-[#17091f] shadow-[0_8px_25px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25"
                      placeholder="Ejemplo: Juan Pérez Quispe"
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-black text-white/90">
                        DNI
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        value={dni}
                        onChange={(e) => {
                          const valor = e.target.value;
                          if (/^\d*$/.test(valor)) setDni(valor);
                        }}
                        className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 text-[#17091f] shadow-[0_8px_25px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25"
                        placeholder="8 dígitos"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-black text-white/90">
                        Celular
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={9}
                        value={celular}
                        onChange={(e) => {
                          const valor = e.target.value;
                          if (/^\d*$/.test(valor)) setCelular(valor);
                        }}
                        className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 text-[#17091f] shadow-[0_8px_25px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25"
                        placeholder="9 dígitos"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-black text-white/90">
                      Correo
                    </label>
                    <input
                      type="email"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 text-[#17091f] shadow-[0_8px_25px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25"
                      placeholder="correo@ejemplo.com"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-black text-white/90">
                      Departamento
                    </label>
                    <select
                      value={departamentoId}
                      onChange={(e) => {
                        const id = e.target.value;
                        const departamentoSeleccionado = departamentos.find(
                          (item) => item.id === id
                        );

                        setDepartamentoId(id);
                        setDepartamento(departamentoSeleccionado?.name || "");
                        setProvinciaId("");
                        setProvincia("");
                        setDistrito("");
                      }}
                      disabled={cargandoUbigeo}
                      className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 text-[#17091f] shadow-[0_8px_25px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25 disabled:bg-white/60 disabled:text-[#17091f]/45"
                    >
                      <option value="">
                        {cargandoUbigeo
                          ? "Cargando departamentos..."
                          : "Selecciona tu departamento"}
                      </option>

                      {departamentos.map((departamentoItem) => (
                        <option key={departamentoItem.id} value={departamentoItem.id}>
                          {departamentoItem.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-black text-white/90">
                        Provincia
                      </label>
                      <select
                        value={provinciaId}
                        onChange={(e) => {
                          const id = e.target.value;
                          const provinciaSeleccionada = provincias.find(
                            (item) => item.id === id
                          );

                          setProvinciaId(id);
                          setProvincia(provinciaSeleccionada?.name || "");
                          setDistrito("");
                        }}
                        disabled={!departamentoId || cargandoUbigeo}
                        className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 text-[#17091f] shadow-[0_8px_25px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25 disabled:bg-white/60 disabled:text-[#17091f]/45"
                      >
                        <option value="">
                          {!departamentoId
                            ? "Primero selecciona un departamento"
                            : "Selecciona tu provincia"}
                        </option>

                        {provinciasDisponibles.map((provinciaItem) => (
                          <option key={provinciaItem.id} value={provinciaItem.id}>
                            {provinciaItem.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-black text-white/90">
                        Distrito
                      </label>
                      <select
                        value={distrito}
                        onChange={(e) => setDistrito(e.target.value)}
                        disabled={!provinciaId || cargandoUbigeo}
                        className="w-full rounded-2xl border border-white/10 bg-white px-4 py-4 text-[#17091f] shadow-[0_8px_25px_rgba(0,0,0,0.18)] outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-300/25 disabled:bg-white/60 disabled:text-[#17091f]/45"
                      >
                        <option value="">
                          {provinciaId
                            ? "Selecciona tu distrito"
                            : "Primero selecciona una provincia"}
                        </option>

                        {distritosDisponibles.map((distritoItem) => (
                          <option key={distritoItem.id} value={distritoItem.name}>
                            {distritoItem.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="mt-6 rounded-2xl border border-red-300/35 bg-red-300/15 p-4 text-sm font-semibold text-red-100 shadow-[0_12px_28px_rgba(0,0,0,0.24),0_0_18px_rgba(248,113,113,0.14)]">
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  onClick={registrarUsuario}
                  disabled={registrando}
                  className="cp-btn-pulse mt-7 w-full rounded-2xl bg-gradient-to-r from-orange-300 via-yellow-300 to-green-400 px-6 py-4 text-center font-black text-[#07110b] shadow-[0_20px_48px_rgba(249,115,22,0.40),0_0_30px_rgba(34,197,94,0.28)] transition hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="relative z-10">
                    {registrando ? "Registrando..." : "Continuar al pago"}
                  </span>
                </button>
              </>
            )}

            {eventoCerrado && (
              <button
                type="button"
                onClick={() => router.push("/")}
                className="w-full rounded-2xl bg-gradient-to-r from-orange-300 via-yellow-300 to-green-400 px-5 py-4 font-black text-[#07110b] shadow-[0_17px_38px_rgba(251,146,60,0.38),0_0_22px_rgba(34,197,94,0.20)] transition hover:scale-[1.02]"
              >
                Volver al inicio
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}