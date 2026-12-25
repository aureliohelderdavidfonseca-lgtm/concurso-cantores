"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { 
  Users, 
  Vote, 
  Lock, 
  Unlock, 
  Eye, 
  EyeOff, 
  Trophy,
  Download,
  LogOut,
  Plus,
  Trash2,
  Edit,
  Power,
  PowerOff
} from "lucide-react";
import { getAllCantores, getTotalVotos, getConfiguracoes, updateConfiguracoes, zerarVotos, deleteCantor, updateCantor, getRanking } from "@/lib/supabase/server";
import { Cantor, Configuracao, RankingCantor } from "@/lib/types";
import CantorForm from "@/components/CantorForm";
import RankingChart from "@/components/RankingChart";

export default function AdminPage() {
  const router = useRouter();
  const [cantores, setCantores] = useState<Cantor[]>([]);
  const [ranking, setRanking] = useState<RankingCantor[]>([]);
  const [configuracao, setConfiguracao] = useState<Configuracao | null>(null);
  const [totalVotos, setTotalVotos] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingCantor, setEditingCantor] = useState<Cantor | null>(null);
  const [loading, setLoading] = useState(true);
  const [showZerarConfirm, setShowZerarConfirm] = useState(false);

  useEffect(() => {
    checkAuth();
    loadData();
    return setupRealtime();
  }, []);

  const checkAuth = async () => {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push("/admin/login");
    }
  };

  const loadData = async () => {
    try {
      const [cantoresData, rankingData, configData, votosData] = await Promise.all([
        getAllCantores(),
        getRanking(false),
        getConfiguracoes(),
        getTotalVotos(),
      ]);
      setCantores(cantoresData);
      setRanking(rankingData);
      setConfiguracao(configData);
      setTotalVotos(votosData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtime = () => {
    const supabase = createClient();
    
    const channel = supabase
      .channel("admin_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cantores" },
        () => loadData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "votos" },
        () => loadData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "configuracoes" },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
 router.refresh();
  };

  const toggleVotacao = async () => {
    if (!configuracao) return;
    try {
      const result = await updateConfiguracoes({ votacao_aberta: !configuracao.votacao_aberta });
      if (!result?.success) {
        alert(result?.error || "Erro ao alterar estado da votação");
        return;
      }
      loadData();
    } catch (error) {
      console.error("Erro ao alterar estado da votação:", error);
    }
  };

  const toggleRanking = async () => {
    if (!configuracao) return;
    try {
      const result = await updateConfiguracoes({ mostrar_ranking: !configuracao.mostrar_ranking });
      if (!result?.success) {
        alert(result?.error || "Erro ao alterar visibilidade do ranking");
        return;
      }
      loadData();
    } catch (error) {
      console.error("Erro ao alterar visibilidade do ranking:", error);
    }
  };

  const handleZerarVotos = async () => {
    try {
      const result = await zerarVotos();
      if (!result?.success) {
        alert(result?.error || "Erro ao zerar votos");
        return;
      }
      setShowZerarConfirm(false);
      loadData();
    } catch (error) {
      console.error("Erro ao zerar votos:", error);
    }
  };

  const handleDeleteCantor = async (id: string) => {
    if (!confirm("Tem certeza que deseja apagar este cantor?")) return;
    try {
      const result = await deleteCantor(id);
      if (!result?.success) {
        alert(result?.error || "Erro ao apagar cantor");
        return;
      }
      loadData();
    } catch (error) {
      console.error("Erro ao apagar cantor:", error);
    }
  };

  const handleToggleAtivo = async (cantor: Cantor) => {
    try {
      const result = await updateCantor(cantor.id, { ativo: !cantor.ativo });
      if (!result?.success) {
        alert(result?.error || "Erro ao alterar estado do cantor");
        return;
      }
      loadData();
    } catch (error) {
      console.error("Erro ao alterar estado do cantor:", error);
    }
  };

  const exportarCSV = () => {
    const csvContent = [
      ["Número", "Nome", "Igreja", "Votos", "Ativo"].join(","),
      ...ranking.map(c => [c.numero, c.nome, c.igreja || "", c.total_votos, c.ativo ? "Sim" : "Não"].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "ranking_cantores.csv";
    link.click();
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

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-blue-500">Painel Admin</h1>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/20">
                <Users className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-slate-400">Total de Candidatos</p>
                <p className="text-2xl font-bold text-white">{cantores.length}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/20">
                <Vote className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-slate-400">Total de Votos</p>
                <p className="text-2xl font-bold text-white">{totalVotos}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-full ${configuracao?.votacao_aberta ? "bg-green-500/20" : "bg-red-500/20"}`}>
                {configuracao?.votacao_aberta ? (
                  <Unlock className="h-6 w-6 text-green-500" />
                ) : (
                  <Lock className="h-6 w-6 text-red-500" />
                )}
              </div>
              <div>
                <p className="text-sm text-slate-400">Estado da Votação</p>
                <p className={`text-2xl font-bold ${configuracao?.votacao_aberta ? "text-green-500" : "text-red-500"}`}>
                  {configuracao?.votacao_aberta ? "Aberta" : "Fechada"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Controlo da Votação */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Controlo da Votação</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={toggleVotacao}
              className={`flex items-center justify-center gap-2 rounded-xl py-3 font-semibold transition-colors ${
                configuracao?.votacao_aberta
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "bg-green-500 text-white hover:bg-green-600"
              }`}
            >
              {configuracao?.votacao_aberta ? (
                <>
                  <Lock className="h-5 w-5" />
                  Fechar Votação
                </>
              ) : (
                <>
                  <Unlock className="h-5 w-5" />
                  Abrir Votação
                </>
              )}
            </button>

            <button
              onClick={toggleRanking}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-3 font-semibold text-white hover:bg-slate-700 transition-colors"
            >
              {configuracao?.mostrar_ranking ? (
                <>
                  <EyeOff className="h-5 w-5" />
                  Ocultar Ranking
                </>
              ) : (
                <>
                  <Eye className="h-5 w-5" />
                  Mostrar Ranking
                </>
              )}
            </button>

            <button
              onClick={() => setShowZerarConfirm(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-red-500/50 bg-red-500/10 py-3 font-semibold text-red-400 hover:bg-red-500/20 transition-colors"
            >
              <Trash2 className="h-5 w-5" />
              Zerar Votos
            </button>

            <button
              onClick={exportarCSV}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-3 font-semibold text-white hover:bg-slate-700 transition-colors"
            >
              <Download className="h-5 w-5" />
              Exportar CSV
            </button>
          </div>
        </div>

        {/* Ranking Admin */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-6 w-6 text-blue-500" />
              <h2 className="text-xl font-bold text-white">Ranking (Admin)</h2>
            </div>
            <a
              href="/resultados"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
            >
              Ver Página de Resultados
            </a>
          </div>
          {!configuracao?.votacao_aberta && ranking.length > 0 && (
            <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
              <p className="text-blue-500 font-semibold">
                🏆 Vencedor: {ranking[0].nome} ({ranking[0].total_votos} votos)
              </p>
            </div>
          )}
          <RankingChart ranking={ranking} showPosition={true} showPhoto={true} />
        </div>

        {/* Gestão de Candidatos */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Gestão de Candidatos</h2>
            <button
              onClick={() => {
                setEditingCantor(null);
                setShowForm(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2 font-semibold text-slate-900 hover:bg-blue-400 transition-colors"
            >
              <Plus className="h-5 w-5" />
              Cadastrar Novo Candidato
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Nº</th>
                  <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Foto</th>
                  <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Nome</th>
                  <th className="py-3 px-4 text-left text-sm font-semibold text-slate-400">Igreja</th>
                  <th className="py-3 px-4 text-center text-sm font-semibold text-slate-400">Votos</th>
                  <th className="py-3 px-4 text-center text-sm font-semibold text-slate-400">Estado</th>
                  <th className="py-3 px-4 text-center text-sm font-semibold text-slate-400">Ordem</th>
                  <th className="py-3 px-4 text-right text-sm font-semibold text-slate-400">Ações</th>
                </tr>
              </thead>
              <tbody>
                {cantores.map((cantor) => (
                  <tr key={cantor.id} className="border-b border-slate-800">
                    <td className="py-3 px-4">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-sm font-bold text-slate-900">
                        {cantor.numero}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {cantor.foto_url ? (
                        <img
                          src={cantor.foto_url}
                          alt={cantor.nome}
                          className="h-12 w-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800">
                          <span className="text-lg font-bold text-slate-600">
                            {cantor.nome.charAt(0)}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-white">{cantor.nome}</td>
                    <td className="py-3 px-4 text-slate-400">{cantor.igreja || "-"}</td>
                    <td className="py-3 px-4 text-center font-bold text-blue-500">
                      {ranking.find(r => r.id === cantor.id)?.total_votos || 0}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleAtivo(cantor)}
                        className={`rounded-full p-2 ${
                          cantor.ativo ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"
                        }`}
                      >
                        {cantor.ativo ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-400">{cantor.ordem}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditingCantor(cantor);
                            setShowForm(true);
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCantor(cantor.id)}
                          className="rounded-lg p-2 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modal Form */}
      {showForm && (
        <CantorForm
          cantor={editingCantor}
          onClose={() => {
            setShowForm(false);
            setEditingCantor(null);
          }}
          onSave={() => {
            setShowForm(false);
            setEditingCantor(null);
            loadData();
          }}
        />
      )}

      {/* Modal Zerar Votos */}
      {showZerarConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-6">
            <h3 className="text-xl font-bold text-white mb-4">Confirmar Zeramento</h3>
            <p className="text-slate-400 mb-6">
              Tem certeza que deseja zerar todos os votos? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowZerarConfirm(false)}
                className="flex-1 rounded-xl border border-slate-700 py-3 font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleZerarVotos}
                className="flex-1 rounded-xl bg-red-500 py-3 font-semibold text-white hover:bg-red-600 transition-colors"
              >
                Zerar Votos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
