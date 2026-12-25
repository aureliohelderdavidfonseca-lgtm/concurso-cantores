"use client";

import { RankingCantor } from "@/lib/types";
import Image from "next/image";

interface RankingChartProps {
  ranking: RankingCantor[];
  showPosition?: boolean;
  showPhoto?: boolean;
}

export default function RankingChart({ ranking, showPosition = true, showPhoto = true }: RankingChartProps) {
  const totalVotos = ranking.reduce((sum, c) => sum + c.total_votos, 0);

  return (
    <div className="space-y-3">
      {ranking.map((cantor, index) => {
        const percentagem = totalVotos > 0 ? (cantor.total_votos / totalVotos) * 100 : 0;
        const isFirst = index === 0;
        
        return (
          <div
            key={cantor.id}
            className={`relative rounded-xl p-4 transition-all ${
              isFirst ? "bg-gradient-to-r from-blue-600/20 to-blue-400/10 border-2 border-blue-500" : "bg-slate-900/50 border border-slate-800"
            }`}
          >
            <div className="flex items-center gap-4">
              {showPosition && (
                <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full font-bold text-sm ${
                  isFirst ? "bg-blue-500 text-slate-900" :
                  index === 1 ? "bg-slate-300 text-slate-900" :
                  index === 2 ? "bg-amber-700 text-white" :
                  "bg-slate-700 text-white"
                }`}>
                  {index + 1}º
                </div>
              )}

              {/* Número do concorrente */}
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-blue-500 border border-blue-500/30">
                Nº{String(cantor.numero).padStart(2, '0')}
              </div>
              
              {showPhoto && (
                <div className="flex h-14 w-14 flex-shrink-0 overflow-hidden rounded-full border-2 border-slate-700">
                  {cantor.foto_url ? (
                    <Image
                      src={cantor.foto_url}
                      alt={cantor.nome}
                      width={56}
                      height={56}
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-800">
                      <span className="text-lg font-bold text-slate-600">
                        {cantor.nome.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-white truncate">Nº{String(cantor.numero).padStart(2, '0')} - {cantor.nome}</h3>
                    {cantor.igreja && (
                      <p className="text-xs text-slate-400 truncate">{cantor.igreja}</p>
                    )}
                  </div>
                  <div className="flex-shrink-0 ml-4 text-right">
                    <p className={`font-bold ${isFirst ? "text-blue-500" : "text-white"}`}>
                      {cantor.total_votos} votos
                    </p>
                    <p className="text-xs text-slate-400">{percentagem.toFixed(1)}%</p>
                  </div>
                </div>
                
                <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isFirst ? "bg-gradient-to-r from-blue-600 to-blue-400" : "bg-gradient-to-r from-slate-600 to-slate-500"
                    }`}
                    style={{ width: `${percentagem}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
