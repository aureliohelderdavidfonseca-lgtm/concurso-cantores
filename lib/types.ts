export interface Cantor {
  id: string;
  numero: number;
  nome: string;
  foto_url: string | null;
  video_url: string | null;
  descricao: string | null;
  igreja: string | null;
  ativo: boolean;
  ordem: number;
  created_at: string;
}

export interface Voto {
  id: string;
  cantor_id: string;
  nome_votante: string | null;
  telefone_votante: string;
  ip_address: string | null;
  created_at: string;
}

export interface Configuracao {
  id: number;
  titulo_concurso: string;
  votacao_aberta: boolean;
  mostrar_ranking: boolean;
}

export interface RankingCantor {
  id: string;
  numero: number;
  nome: string;
  foto_url: string | null;
  igreja: string | null;
  ordem: number;
  ativo: boolean;
  total_votos: number;
}
