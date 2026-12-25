"use client";

import { useState, useEffect } from "react";
import { X, Upload, Link as LinkIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createCantor, updateCantor } from "@/lib/supabase/server";
import { Cantor } from "@/lib/types";

interface CantorFormProps {
  cantor: Cantor | null;
  onClose: () => void;
  onSave: () => void;
}

export default function CantorForm({ cantor, onClose, onSave }: CantorFormProps) {
  const [numero, setNumero] = useState(cantor?.numero || 0);
  const [nome, setNome] = useState(cantor?.nome || "");
  const [fotoUrl, setFotoUrl] = useState(cantor?.foto_url || "");
  const [videoUrl, setVideoUrl] = useState(cantor?.video_url || "");
  const [descricao, setDescricao] = useState(cantor?.descricao || "");
  const [igreja, setIgreja] = useState(cantor?.igreja || "");
  const [ordem, setOrdem] = useState(cantor?.ordem || 0);
  const [ativo, setAtivo] = useState(cantor?.ativo ?? true);
  const [uploadMode, setUploadMode] = useState<"upload" | "url">("url");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const supabase = createClient();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("fotos-cantores")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("fotos-cantores")
        .getPublicUrl(filePath);

      setFotoUrl(data.publicUrl);
      setFile(null);
    } catch (err: any) {
      setError(err.message || "Erro ao fazer upload");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (numero <= 0) {
      setError("O número do concorrente é obrigatório e deve ser maior que 0");
      return;
    }

    if (!nome.trim()) {
      setError("O nome é obrigatório");
      return;
    }

    if (!fotoUrl.trim()) {
      setError("A foto é obrigatória");
      return;
    }

    setLoading(true);

    try {
      const cantorData = {
        numero,
        nome: nome.trim(),
        foto_url: fotoUrl.trim(),
        video_url: videoUrl.trim() || null,
        descricao: descricao.trim() || null,
        igreja: igreja.trim() || null,
        ordem,
        ativo,
      };

      const result = cantor
        ? await updateCantor(cantor.id, cantorData)
        : await createCantor(cantorData);

      if (!result?.success) {
        setError(result?.error || "Erro ao salvar cantor");
        return;
      }

      onSave();
    } catch (err: any) {
      if (err.message && err.message.includes("duplicate key")) {
        setError("Este número já está cadastrado");
      } else {
        setError(err.message || "Erro ao salvar cantor");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {cantor ? "Editar Candidato" : "Cadastrar Novo Candidato"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Número do Concorrente *
            </label>
            <input
              type="number"
              value={numero}
              onChange={(e) => setNumero(parseInt(e.target.value) || 0)}
              min="1"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Ex: 1, 2, 3..."
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Nome Completo *
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Nome do cantor"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Foto *
            </label>
            <div className="mb-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setUploadMode("url")}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                    uploadMode === "url"
                      ? "bg-blue-500 text-slate-900"
                      : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                  }`}
                >
                  <LinkIcon className="inline h-4 w-4 mr-1" />
                  URL
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode("upload")}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                    uploadMode === "upload"
                      ? "bg-blue-500 text-slate-900"
                      : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                  }`}
                >
                  <Upload className="inline h-4 w-4 mr-1" />
                  Upload
                </button>
              </div>
            </div>

            {uploadMode === "url" ? (
              <input
                type="url"
                value={fotoUrl}
                onChange={(e) => setFotoUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://exemplo.com/foto.jpg"
                required
              />
            ) : (
              <div className="space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white file:mr-4 file:rounded-lg file:border-0 file:bg-blue-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-900 hover:file:bg-blue-400"
                />
                {file && (
                  <button
                    type="button"
                    onClick={handleUpload}
                    disabled={uploading}
                    className="w-full rounded-xl bg-blue-500 py-2 font-semibold text-slate-900 hover:bg-blue-400 disabled:opacity-60 transition-colors"
                  >
                    {uploading ? "A fazer upload..." : "Fazer Upload"}
                  </button>
                )}
              </div>
            )}

            {fotoUrl && (
              <div className="mt-3">
                <img
                  src={fotoUrl}
                  alt="Preview"
                  className="h-32 w-32 rounded-lg object-cover"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Link do Vídeo YouTube
            </label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://youtube.com/watch?v=..."
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Descrição / Biografia
            </label>
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Breve descrição do cantor..."
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Igreja
            </label>
            <input
              type="text"
              value={igreja}
              onChange={(e) => setIgreja(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Ex: Igreja Bethel, Igreja Pentecostal..."
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Ordem de Exibição
            </label>
            <input
              type="number"
              value={ordem}
              onChange={(e) => setOrdem(parseInt(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 px-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="0"
            />
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="ativo"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="h-5 w-5 rounded border-slate-700 bg-slate-800 text-blue-500 focus:ring-blue-500"
            />
            <label htmlFor="ativo" className="text-sm text-slate-300">
              Ativo (visível na página pública)
            </label>
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-700 py-3 font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-blue-500 py-3 font-semibold text-slate-900 hover:bg-blue-400 disabled:opacity-60 transition-colors"
            >
              {loading ? "A salvar..." : cantor ? "Atualizar" : "Cadastrar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
