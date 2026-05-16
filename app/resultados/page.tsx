"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function ResultadosPage() {
  const [resultados, setResultados] = useState({
    candidatoA: 0,
    candidatoB: 0,
    totalVotantes: 0,
    totalRecibido: 0,
  });

  const fetchResultados = async () => {
    const { data, error } = await supabase
      .from("usuarios")
      .select("candidato, monto");

    if (error) {
      console.error("Error al obtener resultados:", error);
      return;
    }

    let candidatoA = 0;
    let candidatoB = 0;
    let totalVotantes = 0;
    let totalRecibido = 0;

    data?.forEach((usuario) => {
      if (usuario.candidato === "A") {
        candidatoA += usuario.monto;
      } else if (usuario.candidato === "B") {
        candidatoB += usuario.monto;
      }
      totalVotantes++;
      totalRecibido += usuario.monto;
    });

    setResultados({
      candidatoA,
      candidatoB,
      totalVotantes,
      totalRecibido,
    });
  };

  useEffect(() => {
    fetchResultados();
  }, []);

  return (
    <main className="min-h-screen bg-gray-100 flex justify-center items-center px-4 py-10">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-5">
          Resultados de Votación
        </h1>

        <div className="space-y-4">
          <div className="flex justify-between">
            <span className="text-gray-600">Candidato A</span>
            <span className="font-bold text-gray-900">S/ {resultados.candidatoA}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Candidato B</span>
            <span className="font-bold text-gray-900">S/ {resultados.candidatoB}</span>
          </div>

          <div className="flex justify-between mt-4">
            <span className="text-gray-600">Total Votantes</span>
            <span className="font-bold text-gray-900">{resultados.totalVotantes}</span>
          </div>

          <div className="flex justify-between mt-4">
            <span className="text-gray-600">Total Recibido</span>
            <span className="font-bold text-gray-900">S/ {resultados.totalRecibido}</span>
          </div>
        </div>
      </div>
    </main>
  );
}