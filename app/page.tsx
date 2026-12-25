"use client";

import { useState, useEffect } from "react";
import { Play, Trophy, Lock, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Cantor, Configuracao, RankingCantor } from "@/lib/types";
import { getCantoresAtivos, getConfiguracoes, getRanking } from "@/lib/supabase/server";
import VideoModal from "@/components/VideoModal";
import VotarModal from "@/components/VotarModal";
import RankingChart from "@/components/RankingChart";
import Image from "next/image";

export default function Home() {
  const [cantores, setCantores] = useState<Cantor[]>([]);
  const [configuracao, setConfiguracao] = useState<Configuracao | null>(null);
  const [ranking, setRanking] = useState<RankingCantor[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [selectedCantor, setSelectedCantor] = useState<{ id: string; nome: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    return setupRealtime();
  }, []);

  const loadData = async () => {
    try {
      const [cantoresData, configData, rankingData] = await Promise.all([
        getCantoresAtivos(),
        getConfiguracoes(),
        getRanking(),
      ]);
      setCantores(cantoresData);
      setConfiguracao(configData);
      setRanking(rankingData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtime = () => {
    const supabase = createClient();
    
    // Escutar mudanças na tabela votos
    const channel = supabase
      .channel("votos_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "votos" },
        () => {
          loadData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "configuracoes" },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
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

  const totalVotos = ranking.reduce((sum, c) => sum + c.total_votos, 0);

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Cabeçalho */}
      <header className="border-b border-blue-500/20 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl md:text-4xl font-bold text-center text-blue-500">
            {configuracao?.titulo_concurso}
          </h1>
          {!configuracao?.votacao_aberta && (
            <div className="mt-4 flex items-center justify-center gap-2 text-red-400">
              <Lock className="h-5 w-5" />
              <span className="font-semibold">Votação Fechada</span>
            </div>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Ranking */}
        {configuracao?.mostrar_ranking && configuracao.votacao_aberta && (
          <section className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <Trophy className="h-6 w-6 text-blue-500" />
              <h2 className="text-2xl font-bold text-white">Ranking ao Vivo</h2>
            </div>
            <RankingChart ranking={ranking} />
          </section>
        )}

        {/* Grelha de Cantores */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-6">Candidatos</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cantores.map((cantor) => (
              <div
                key={cantor.id}
                className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden hover:border-blue-500/50 transition-all duration-300 group relative"
              >
                {/* Selo do número */}
                <div className="absolute top-3 right-3 z-10">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500 text-sm font-bold text-slate-900 shadow-lg">
                    Nº{String(cantor.numero).padStart(2, '0')}
                  </div>
                </div>

                <div className="relative aspect-square">
                  {cantor.foto_url ? (
                    <Image
                      src={cantor.foto_url}
                      alt={cantor.nome}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-slate-800">
                      <span className="text-4xl font-bold text-slate-600">
                        {cantor.nome.charAt(0)}
                      </span>
                    </div>
                  )}
                  {cantor.video_url && (
                    <button
                      onClick={() => setSelectedVideo(cantor.video_url)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-500">
                        <Play className="h-6 w-6 text-slate-900 ml-1" />
                      </div>
                    </button>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-xl font-bold text-white mb-1">{cantor.nome}</h3>
                  <p className="text-sm text-blue-500 mb-2">
                    Concorrente Nº{String(cantor.numero).padStart(2, '0')} - {cantor.igreja || "Sem igreja"}
                  </p>
                  {cantor.descricao && (
                    <p className="text-sm text-slate-400 mb-4 line-clamp-2">{cantor.descricao}</p>
                  )}
                  <button
                    onClick={() => setSelectedCantor({ id: cantor.id, nome: cantor.nome })}
                    disabled={!configuracao?.votacao_aberta}
                    className="w-full rounded-xl bg-blue-500 py-3 font-semibold text-slate-900 hover:bg-blue-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {configuracao?.votacao_aberta ? "VOTAR" : "VOTAÇÃO FECHADA"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Modals */}
      <VideoModal
        isOpen={!!selectedVideo}
        onClose={() => setSelectedVideo(null)}
        videoUrl={selectedVideo || ""}
      />

      <VotarModal
        isOpen={!!selectedCantor}
        onClose={() => setSelectedCantor(null)}
        cantorId={selectedCantor?.id || ""}
        cantorNome={selectedCantor?.nome || ""}
      />
    </div>
  );
}
