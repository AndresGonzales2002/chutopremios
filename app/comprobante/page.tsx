import { Suspense } from "react";
import ComprobanteClient from "./ComprobanteClient";

export default function ComprobantePage() {
  return (
    <Suspense
      fallback={
        <main className="relative min-h-screen overflow-hidden bg-[url('/candidatos/fondo-registrar3.png')] bg-cover bg-center bg-no-repeat px-5 py-16 text-white">
          <div className="absolute inset-0 z-0 bg-black/20" />
          <section className="relative z-10 mx-auto max-w-xl rounded-[2rem] border border-orange-300/45 bg-gradient-to-br from-orange-300/20 via-[#102016]/82 to-green-300/16 p-8 text-center shadow-[0_24px_65px_rgba(0,0,0,0.40),0_0_32px_rgba(249,115,22,0.20),0_0_28px_rgba(34,197,94,0.16)] backdrop-blur-xl ring-1 ring-white/20">
            <p className="text-lg font-black text-white">
              Cargando comprobante...
            </p>
          </section>
        </main>
      }
    >
      <ComprobanteClient />
    </Suspense>
  );
}