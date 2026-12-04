import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

// Carrega atléticas e reuniões do Supabase e recarrega quando algo muda.
export function useDados() {
  const [atleticas, setAtleticas] = useState([])
  const [reunioes, setReunioes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  const recarregar = useCallback(async () => {
    const [a, r] = await Promise.all([
      supabase.from('atleticas').select('*').order('numero'),
      supabase.from('reunioes').select('*').order('data', { nullsFirst: false }),
    ])
    setErro(a.error?.message || r.error?.message || null)
    setAtleticas(a.data ?? [])
    setReunioes(r.data ?? [])
    setCarregando(false)
  }, [])

  useEffect(() => { recarregar() }, [recarregar])

  return { atleticas, reunioes, carregando, erro, recarregar }
}
