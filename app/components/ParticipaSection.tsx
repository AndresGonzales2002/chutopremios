export default function ParticipaSection() {
  return (
    <section
      id="participa"
      className="relative isolate overflow-hidden border-t border-white/10 bg-[#0b1208] px-5 py-24 text-[#111827] sm:px-8 lg:px-10"
    >
      <style>
        {`
          @keyframes cpFloat {
            0%, 100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-18px);
            }
          }

          @keyframes cpSpinSlow {
            0% {
              transform: rotate(0deg);
            }
            100% {
              transform: rotate(360deg);
            }
          }

          @keyframes cpMarquee {
            0% {
              transform: translateX(0);
            }
            100% {
              transform: translateX(-50%);
            }
          }
        `}
      </style>

      {/* Fondo vivo naranja / verde, menos claro */}
      <div className="absolute inset-0 -z-50 bg-[linear-gradient(90deg,#c2410c_0%,#ea580c_24%,#f97316_48%,#16a34a_52%,#15803d_76%,#065f46_100%)]" />

      {/* Luces suaves según cada lado */}
      <div className="absolute inset-0 -z-40 bg-[radial-gradient(circle_at_top_left,rgba(255,214,102,0.35)_0%,transparent_32%),radial-gradient(circle_at_top_right,rgba(187,247,208,0.28)_0%,transparent_32%),radial-gradient(circle_at_center,rgba(255,255,255,0.20)_0%,transparent_24%)]" />

      {/* Textura / energía suave */}
      <div className="absolute inset-0 -z-30 opacity-20 bg-[repeating-linear-gradient(115deg,rgba(255,255,255,0.22)_0_2px,transparent_2px_30px)]" />

      {/* Capa para bajar brillo */}
      <div className="absolute inset-0 -z-20 bg-black/12" />

      {/* Franja superior con mensaje animado */}
     <div className="absolute left-0 top-0 z-20 w-full overflow-hidden border-b border-black/10 bg-white/45 backdrop-blur-md">
  <div className="w-[200%] animate-[cpMarquee_22s_linear_infinite]">
    <div className="flex w-max items-center whitespace-nowrap py-4 text-base font-black uppercase tracking-[0.18em] text-[#111827] sm:text-lg">
      <span className="mx-8 text-[#111827]">
        Participa desde solo S/ 10
      </span>
      <span className="mx-8 text-[#1f2937]">
        • Registra tu ticket y suma tu voto oficial
      </span>
      <span className="mx-8 text-[#064e3b]">
        • Vive la emoción del duelo presidencial
      </span>
      <span className="mx-8 text-[#1f2937]">
        • Más participación, más oportunidades de premio
      </span>
      <span className="mx-8 text-[#111827]">
        • Participa desde solo S/ 10
      </span>
      <span className="mx-8 text-[#1f2937]">
        • Registra tu ticket y suma tu voto oficial
      </span>
      <span className="mx-8 text-[#064e3b]">
        • Vive la emoción del duelo presidencial
      </span>
      <span className="mx-8 text-[#1f2937]">
        • Más participación, más oportunidades de premio
      </span>
    </div>
  </div>
</div>

      {/* Decoraciones flotantes */}
      <div className="pointer-events-none absolute left-[-70px] top-28 h-40 w-40 animate-[cpFloat_7s_ease-in-out_infinite] rounded-full border-[16px] border-white/20" />
      <div className="pointer-events-none absolute right-[-60px] top-44 h-36 w-36 animate-[cpFloat_8s_ease-in-out_infinite] rounded-full border-[14px] border-white/20" />
      <div className="pointer-events-none absolute bottom-24 left-16 h-28 w-28 animate-[cpSpinSlow_18s_linear_infinite] rounded-[2rem] border-[12px] border-yellow-100/25" />
      <div className="pointer-events-none absolute bottom-28 right-16 h-28 w-28 animate-[cpSpinSlow_18s_linear_infinite] rounded-[2rem] border-[12px] border-lime-100/25" />

      <div className="relative z-10 mx-auto max-w-7xl pt-8">
        {/* TÍTULO */}
        <div className="text-center">
          <p className="text-sm font-black uppercase tracking-[0.35em] text-[#111827] drop-shadow-[0_2px_3px_rgba(255,255,255,0.35)]">
            ChutoPremios
          </p>

          <h2
            className="mt-5 text-5xl font-black uppercase leading-tight text-[#111827] sm:text-6xl lg:text-7xl"
            style={{
              textShadow: "4px 4px 0 rgba(255,255,255,0.25)",
              WebkitTextStroke: "1px rgba(255,255,255,0.18)",
            }}
          >
            ¿Cómo{" "}
            <span className="text-[#111827]">
              funciona?
            </span>
          </h2>

          <div className="mx-auto mt-8 h-1.5 w-32 rounded-full bg-[#111827]/80 shadow-[0_0_18px_rgba(0,0,0,0.25)]" />

          <p className="mx-auto mt-8 max-w-3xl text-base font-black leading-8 text-[#1f2937] sm:text-lg drop-shadow-[0_2px_2px_rgba(255,255,255,0.25)]">
            Participar es rápido, simple y emocionante. Elige tu candidato,
            registra tu participación y sigue el avance del duelo presidencial
            desde la web.
          </p>
        </div>

        {/* TARJETAS */}
        <div className="mt-20 grid gap-8 lg:grid-cols-3">
          <div className="group rounded-[1.7rem] border border-white/40 bg-white/[0.34] p-10 text-center shadow-2xl backdrop-blur-md transition duration-300 hover:-translate-y-2 hover:border-white/70 hover:bg-white/[0.42]">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-orange-500/85 text-5xl shadow-lg transition group-hover:scale-110">
              🗳️
            </div>

            <h3 className="mt-8 text-3xl font-black uppercase leading-tight text-[#111827]">
              1. Elige tu candidato
            </h3>

            <p className="mx-auto mt-6 max-w-sm text-base font-black leading-7 text-[#1f2937]">
              Revisa las opciones disponibles y apoya al candidato con el que
              quieres participar en el duelo presidencial.
            </p>
          </div>

          <div className="group rounded-[1.7rem] border border-white/50 bg-white/[0.38] p-10 text-center shadow-[0_25px_60px_rgba(255,255,255,0.18)] backdrop-blur-md transition duration-300 hover:-translate-y-2 hover:border-white hover:bg-white/[0.46]">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-white/90 text-5xl shadow-lg transition group-hover:scale-110">
              ⚔️
            </div>

            <h3 className="mt-8 text-3xl font-black uppercase italic leading-tight text-[#111827]">
              2. Participa en el reto
            </h3>

            <p className="mx-auto mt-6 max-w-sm text-base font-black leading-7 text-[#1f2937]">
              Ingresa el monto con el que deseas participar, realiza tu pago y
              sube tu comprobante para que tu ticket sea validado.
            </p>
          </div>

          <div className="group rounded-[1.7rem] border border-white/40 bg-white/[0.34] p-10 text-center shadow-2xl backdrop-blur-md transition duration-300 hover:-translate-y-2 hover:border-white/70 hover:bg-white/[0.42]">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-emerald-500/85 text-5xl shadow-lg transition group-hover:scale-110">
              🏆
            </div>

            <h3 className="mt-8 text-3xl font-black uppercase leading-tight text-[#111827]">
              3. Vive el resultado
            </h3>

            <p className="mx-auto mt-6 max-w-sm text-base font-black leading-7 text-[#1f2937]">
              Sigue el avance de la votación, revisa tus tickets confirmados y
              vive la emoción hasta conocer al candidato ganador.
            </p>
          </div>
        </div>

        {/* BLOQUE EXTRA */}
        <div className="mx-auto mt-20 max-w-5xl rounded-[2rem] border border-white/50 bg-white/[0.38] p-8 text-center shadow-2xl backdrop-blur-md">
          <p className="text-sm font-black uppercase tracking-[0.3em] text-[#111827]">
            Participación digital
          </p>

          <h3 className="mt-4 text-3xl font-black uppercase leading-tight text-[#111827] sm:text-4xl">
            Tu ticket representa tu apoyo
          </h3>

          <p className="mx-auto mt-5 max-w-3xl text-base font-black leading-8 text-[#1f2937]">
            Cada participación confirmada suma emoción al duelo. Elige tu lado,
            registra tu ticket y forma parte de una experiencia digital pensada
            para vivir la competencia de manera diferente.
          </p>
        </div>
      </div>
    </section>
  );
}