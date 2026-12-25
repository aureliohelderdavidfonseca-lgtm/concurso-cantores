"use client";

import { useState, useEffect } from "react";
import { Trophy, Crown, Lock, Download, Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getConfiguracoes, getRanking } from "@/lib/supabase/server";
import { Configuracao, RankingCantor } from "@/lib/types";
import RankingChart from "@/components/RankingChart";
import Image from "next/image";
import confetti from "canvas-confetti";

export default function ResultadosPage() {
  const [configuracao, setConfiguracao] = useState<Configuracao | null>(null);
  const [ranking, setRanking] = useState<RankingCantor[]>([]);
  const [loading, setLoading] = useState(true);
  const [confettiLaunched, setConfettiLaunched] = useState(false);

  useEffect(() => {
    loadData();
    return setupRealtime();
  }, []);

  const loadData = async () => {
    try {
      const [configData, rankingData] = await Promise.all([
        getConfiguracoes(),
        getRanking(),
      ]);
      setConfiguracao(configData);
      setRanking(rankingData);

      // Lançar confetti se a votação estiver fechada e ainda não foi lançado
      if (!configData.votacao_aberta && !confettiLaunched && rankingData.length > 0) {
        launchConfetti();
        setConfettiLaunched(true);
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtime = () => {
    const supabase = createClient();
    
    const channel = supabase
      .channel("resultados_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "configuracoes" },
        () => loadData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "votos" },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const launchConfetti = () => {
    const duration = 5000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#fbbf24", "#f59e0b", "#d97706", "#b45309"],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#fbbf24", "#f59e0b", "#d97706", "#b45309"],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();
  };

  const exportarCSV = () => {
    const totalVotos = ranking.reduce((sum, c) => sum + c.total_votos, 0);
    const csvContent = [
      ["Número", "Posição", "Nome", "Igreja", "Votos", "Percentagem"].join(","),
      ...ranking.map((c, index) => [
        c.numero,
        `${index + 1}º`,
        c.nome,
        c.igreja || "",
        c.total_votos,
        totalVotos > 0 ? ((c.total_votos / totalVotos) * 100).toFixed(1) + "%" : "0%"
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "resultados_finais.csv";
    link.click();
  };

  const imprimir = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto" />
          <p className="mt-4 text-slate-400">A carregar...</p>
        </div>
      </div>
    );
  }

  // Se a votação ainda estiver aberta
  if (configuracao?.votacao_aberta) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <Lock className="h-16 w-16 text-slate-600 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-white mb-2">Votação em Curso</h1>
          <p className="text-slate-400 mb-6">
            A votação ainda está a decorrer. Os resultados finais serão publicados assim que a votação for encerrada.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-6 py-3 font-semibold text-slate-900 hover:bg-blue-400 transition-colors"
          >
            Voltar à Página Principal
          </a>
        </div>
      </div>
    );
  }

  const totalVotos = ranking.reduce((sum, c) => sum + c.total_votos, 0);
  const vencedor = ranking[0];
  const segundo = ranking[1];
  const terceiro = ranking[2];

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50">
        <div className="container mx-auto px-4 py-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-blue-500">Resultados Finais</h1>
          <div className="flex gap-3 no-print">
            <button
              onClick={exportarCSV}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700 transition-colors"
            >
              <Download className="h-4 w-4" />
              CSV
            </button>
            <button
              onClick={imprimir}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700 transition-colors"
            >
              <Printer className="h-4 w-4" />
              Imprimir
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Vencedor */}
        {vencedor && (
          <section className="mb-12">
            <div className="rounded-3xl border-2 border-blue-500 bg-gradient-to-b from-blue-500/10 to-transparent p-8 text-center">
              <div className="mb-6">
                <Crown className="h-16 w-16 text-blue-500 mx-auto mb-4" />
                <h2 className="text-4xl font-bold text-white mb-2">🏆 VENCEDOR 🏆</h2>
              </div>
              
              <div className="flex flex-col md:flex-row items-center justify-center gap-8 mb-6">
                {vencedor.foto_url && (
                  <div className="relative h-48 w-48 md:h-64 md:w-64 overflow-hidden rounded-full border-4 border-blue-500 shadow-2xl">
                    <Image
                      src={vencedor.foto_url}
                      alt={vencedor.nome}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="text-left">
                  <h3 className="text-3xl md:text-4xl font-bold text-white mb-2">{vencedor.nome}</h3>
                  {vencedor.igreja && (
                    <p className="text-xl text-blue-500 mb-4">{vencedor.igreja}</p>
                  )}
                  <div className="flex items-baseline gap-4">
                    <p className="text-5xl font-bold text-blue-500">{vencedor.total_votos}</p>
                    <p className="text-xl text-slate-400">votos</p>
                  </div>
                  <p className="text-2xl text-blue-400 mt-2">
                    ({totalVotos > 0 ? ((vencedor.total_votos / totalVotos) * 100).toFixed(1) : 0}%)
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Pódio */}
        {(segundo || terceiro) && (
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Pódio</h2>
            <div className="flex flex-col md:flex-row items-end justify-center gap-4 md:gap-8">
              {/* 2º Lugar */}
              {segundo && (
                <div className="flex-1 max-w-xs">
                  <div className="rounded-2xl border border-slate-600 bg-slate-800 p-6 text-center">
                    <div className="relative h-32 w-32 mx-auto mb-4 overflow-hidden rounded-full border-4 border-slate-400">
                      {segundo.foto_url ? (
                        <Image
                          src={segundo.foto_url}
                          alt={segundo.nome}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-slate-700">
                          <span className="text-3xl font-bold text-slate-500">
                            {segundo.nome.charAt(0)}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="bg-slate-300 text-slate-900 font-bold text-xl py-2 rounded-t-lg mb-4">
                      2º Lugar
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1">{segundo.nome}</h3>
                    {segundo.igreja && (
                      <p className="text-sm text-slate-400 mb-2">{segundo.igreja}</p>
                    )}
                    <p className="text-2xl font-bold text-slate-300">{segundo.total_votos} votos</p>
                  </div>
                </div>
              )}

              {/* 1º Lugar - Central */}
              {vencedor && (
                <div className="flex-1 max-w-xs md:max-w-sm">
                  <div className="rounded-2xl border-2 border-blue-500 bg-gradient-to-b from-blue-500/20 to-transparent p-6 text-center">
                    <div className="relative h-40 w-40 mx-auto mb-4 overflow-hidden rounded-full border-4 border-blue-500">
                      {vencedor.foto_url ? (
                        <Image
                          src={vencedor.foto_url}
                          alt={vencedor.nome}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-slate-700">
                          <span className="text-4xl font-bold text-slate-500">
                            {vencedor.nome.charAt(0)}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="bg-blue-500 text-slate-900 font-bold text-2xl py-2 rounded-t-lg mb-4">
                      🏆 1º Lugar
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{vencedor.nome}</h3>
                    {vencedor.igreja && (
                      <p className="text-sm text-blue-400 mb-2">{vencedor.igreja}</p>
                    )}
                    <p className="text-3xl font-bold text-blue-500">{vencedor.total_votos} votos</p>
                  </div>
                </div>
              )}

              {/* 3º Lugar */}
              {terceiro && (
                <div className="flex-1 max-w-xs">
                  <div className="rounded-2xl border border-amber-700 bg-slate-800 p-6 text-center">
                    <div className="relative h-32 w-32 mx-auto mb-4 overflow-hidden rounded-full border-4 border-amber-700">
                      {terceiro.foto_url ? (
                        <Image
                          src={terceiro.foto_url}
                          alt={terceiro.nome}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-slate-700">
                          <span className="text-3xl font-bold text-slate-500">
                            {terceiro.nome.charAt(0)}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="bg-amber-700 text-white font-bold text-xl py-2 rounded-t-lg mb-4">
                      3º Lugar
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1">{terceiro.nome}</h3>
                    {terceiro.igreja && (
                      <p className="text-sm text-slate-400 mb-2">{terceiro.igreja}</p>
                    )}
                    <p className="text-2xl font-bold text-amber-500">{terceiro.total_votos} votos</p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Gráfico Completo */}
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-6">
            <Trophy className="h-6 w-6 text-blue-500" />
            <h2 className="text-2xl font-bold text-white">Ranking Completo</h2>
          </div>
          <RankingChart ranking={ranking} showPosition={true} showPhoto={true} />
        </section>

        {/* Tabela Final */}
        <section className="print-only">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="text-xl font-bold text-white mb-4">Tabela Oficial de Resultados</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Número</th>
                    <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Posição</th>
                    <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Nome</th>
                    <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Igreja</th>
                    <th className="py-3 px-4 text-right text-sm font-semibold text-slate-400">Votos</th>
                    <th className="py-3 px-4 text-right text-sm font-semibold text-slate-400">Percentagem</th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((cantor, index) => {
                    const percentagem = totalVotos > 0 ? (cantor.total_votos / totalVotos) * 100 : 0;
                    return (
                      <tr key={cantor.id} className="border-b border-slate-800">
                        <td className="py-3 px-4">
                          <span className="font-bold text-blue-500">Nº{String(cantor.numero).padStart(2, '0')}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`font-bold ${
                            index === 0 ? "text-blue-500" :
                            index === 1 ? "text-slate-300" :
                            index === 2 ? "text-amber-500" :
                            "text-white"
                          }`}>
                            {index + 1}º
                          </span>
                        </td>
                        <td className="py-3 px-4 text-white">{cantor.nome}</td>
                        <td className="py-3 px-4 text-slate-400">{cantor.igreja || "-"}</td>
                        <td className="py-3 px-4 text-right font-bold text-blue-500">{cantor.total_votos}</td>
                        <td className="py-3 px-4 text-right text-slate-400">{percentagem.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-700">
                    <td colSpan={4} className="py-3 px-4 font-bold text-white">Total</td>
                    <td className="py-3 px-4 text-right font-bold text-blue-500">{totalVotos}</td>
                    <td className="py-3 px-4 text-right text-slate-400">100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
