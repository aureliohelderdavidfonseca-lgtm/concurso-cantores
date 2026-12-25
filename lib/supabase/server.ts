'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

function getSupabase() {
  const cookieStore = cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Chamado a partir de Server Component: ignorar
          }
        },
      },
    }
  )
}

async function getUser() {
  const supabase = getSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function getRanking(apenasAtivos: boolean = true) {
  const supabase = getSupabase()

  let query = supabase.from('cantores').select('*').order('ordem', { ascending: true })
  if (apenasAtivos) query = query.eq('ativo', true)

  const { data: cantores, error } = await query
  if (error) throw new Error(error.message)

  const { data: votos, error: votosError } = await supabase
    .from('votos')
    .select('cantor_id')

  if (votosError) throw new Error(votosError.message)

  const contagem: Record<string, number> = {}
  for (const voto of votos || []) {
    contagem[voto.cantor_id] = (contagem[voto.cantor_id] || 0) + 1
  }

  return (cantores || [])
    .map((cantor: any) => ({
      ...cantor,
      total_votos: contagem[cantor.id] || 0,
    }))
    .sort((a: any, b: any) => b.total_votos - a.total_votos)
}

export async function getConfiguracoes() {
  const supabase = getSupabase()

  const { data, error } = await supabase
    .from('configuracoes')
    .select('*')
    .limit(1)
    .maybeSingle()

  if (error) throw new Error(error.message)

  return (
    data || {
      titulo_concurso: 'Concurso',
      votacao_aberta: true,
      mostrar_ranking: true,
    }
  )
}

export async function registrarVoto(dados: {
  cantor_id?: string
  cantorId?: string
  id?: string
  nome_votante?: string | null
  nomeVotante?: string | null
  nome?: string | null
  telefone_votante?: string | null
  telefoneVotante?: string | null
  telefone?: string | null
  ip_address?: string | null
  ip?: string | null
}) {
  const supabase = getSupabase()

  const cantorId = dados.cantor_id || dados.cantorId || dados.id
  const nomeVotante = dados.nome_votante || dados.nomeVotante || dados.nome || null
  const telefoneVotante = (
    dados.telefone_votante || dados.telefoneVotante || dados.telefone || ''
  ).toString().replace(/\D/g, '')
  const ipAddress = dados.ip_address || dados.ip || null

  if (!cantorId || !telefoneVotante) {
    return { success: false, error: 'Dados do voto incompletos.' }
  }

  const config = await getConfiguracoes()
  if (!config.votacao_aberta) {
    return { success: false, error: 'A votação está fechada.' }
  }

  const { error } = await supabase.from('votos').insert({
    cantor_id: cantorId,
    nome_votante: nomeVotante,
    telefone_votante: telefoneVotante,
    ip_address: ipAddress,
  })

  if (error) {
    if (error.code === '23505') {
      return { success: false, error: 'Já votaste neste cantor com este número.' }
    }
    return { success: false, error: error.message }
  }

  revalidatePath('/')
  return { success: true }
}

function limparCantor(dados: any) {
  return {
    numero: dados.numero ? Number(dados.numero) : null,
    nome: dados.nome,
    foto_url: dados.foto_url || dados.fotoUrl || null,
    video_url: dados.video_url || dados.videoUrl || null,
    descricao: dados.descricao || null,
    igreja: dados.igreja || null,
    ativo: dados.ativo ?? true,
    ordem: dados.ordem ? Number(dados.ordem) : 0,
  }
}

export async function createCantor(dados: any) {
  if (!(await getUser())) {
    return { success: false, error: 'Não autorizado. Faça login como admin.' }
  }

  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('cantores')
    .insert(limparCantor(dados))
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      return { success: false, error: 'Já existe um candidato com este número.' }
    }
    return { success: false, error: error.message }
  }

  revalidatePath('/')
  revalidatePath('/admin')
  return { success: true, data }
}

export async function getAllCantores() {
  const supabase = getSupabase()
  const { data, error } = await supabase.from('cantores').select('*').order('ordem')
  if (error) { console.error(error); return [] }
  return data ?? []
}

export async function getCantoresAtivos() {
  const supabase = getSupabase()
  const { data, error } = await supabase.from('cantores').select('*').eq('ativo', true).order('ordem')
  if (error) { console.error(error); return [] }
  return data ?? []
}

export async function getTotalVotos() {
  const supabase = getSupabase()
  const { count, error } = await supabase.from('votos').select('*', { count: 'exact', head: true })
  if (error) { console.error(error); return 0 }
  return count ?? 0
}

export async function updateConfiguracoes(dados: any) {
  if (!(await getUser())) {
    return { success: false, error: 'Não autorizado. Faça login como admin.' }
  }

  const supabase = getSupabase()
  const { data, error } = await supabase.from('configuracoes').update(dados).eq('id', 1).select().single()
  if (error) return { success: false, error: error.message }

  revalidatePath('/')
  revalidatePath('/admin')
  return { success: true, data }
}

export async function updateCantor(idOuDados: any, dados?: any) {
  if (!(await getUser())) {
    return { success: false, error: 'Não autorizado. Faça login como admin.' }
  }

  const supabase = getSupabase()
  const id = dados ? idOuDados : idOuDados.id
  const valores = dados || idOuDados

  const { data: atual, error: fetchError } = await supabase
    .from('cantores')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !atual) {
    return { success: false, error: 'Candidato não encontrado.' }
  }

  const { data, error } = await supabase
    .from('cantores')
    .update(limparCantor({ ...atual, ...valores }))
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      return { success: false, error: 'Já existe um candidato com este número.' }
    }
    return { success: false, error: error.message }
  }

  revalidatePath('/')
  revalidatePath('/admin')
  return { success: true, data }
}

export async function deleteCantor(id: any) {
  if (!(await getUser())) {
    return { success: false, error: 'Não autorizado. Faça login como admin.' }
  }

  const supabase = getSupabase()
  const cantorId = typeof id === 'object' ? id.id : id

  await supabase.from('votos').delete().eq('cantor_id', cantorId)

  const { error } = await supabase
    .from('cantores')
    .delete()
    .eq('id', cantorId)

  if (error) return { success: false, error: error.message }

  revalidatePath('/')
  revalidatePath('/admin')
  return { success: true }
}

export async function zerarVotos() {
  if (!(await getUser())) {
    return { success: false, error: 'Não autorizado. Faça login como admin.' }
  }

  const supabase = getSupabase()

  const { error } = await supabase
    .from('votos')
    .delete()
    .not('id', 'is', null)

  if (error) return { success: false, error: error.message }

  revalidatePath('/')
  revalidatePath('/admin')
  return { success: true }
}
