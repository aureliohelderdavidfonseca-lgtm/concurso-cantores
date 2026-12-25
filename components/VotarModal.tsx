"use client";

import { useState } from "react";
import { X, Phone, User } from "lucide-react";
import { registrarVoto } from "@/lib/supabase/server";
import { validarTelefoneAngola } from "@/lib/utils";
import confetti from "canvas-confetti";

interface VotarModalProps {
  isOpen: boolean;
  onClose: () => void;
  cantorId: string;
  cantorNome: string;
}

export default function VotarModal({ isOpen, onClose, cantorId, cantorNome }: VotarModalProps) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!nome.trim()) {
      setError("Por favor, introduza o seu nome");
      return;
    }

    if (!validarTelefoneAngola(telefone)) {
      setError("Telefone inválido. Deve ter 9 dígitos e começar com 9");
      return;
    }

    setLoading(true);
    try {
      const ipAddress = await fetch("https://api.ipify.org?format=json")
        .then(res => res.json())
        .then(data => data.ip)
        .catch(() => "unknown");

      const result = await registrarVoto({
        cantor_id: cantorId,
        nome_votante: nome.trim(),
        telefone_votante: telefone,
        ip_address: ipAddress,
      });

      if (!result?.success) {
        throw new Error(result?.error || "Erro ao registrar voto");
      }

      setSuccess(true);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#fbbf24", "#f59e0b", "#d97706", "#b45309"],
      });

      setTimeout(() => {
        onClose();
        setSuccess(false);
        setNome("");
        setTelefone("");
      }, 3000);
    } catch (err: any) {
      setError(err.message || "Erro ao registrar voto");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-blue-500/30 p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Votar em {cantorNome}</h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {success ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/20">
              <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-white">Voto registrado!</h3>
            <p className="mt-2 text-slate-400">Obrigado por participar</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Nome
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-10 pr-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Seu nome completo"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Telefone
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  maxLength={9}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-10 pr-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="9XXXXXXXX"
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Telefone de Angola (9 dígitos, começar com 9)
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-500 py-3 font-semibold text-slate-900 hover:bg-blue-400 disabled:opacity-60 transition-colors"
            >
              {loading ? "A registrar..." : "Confirmar Voto"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
