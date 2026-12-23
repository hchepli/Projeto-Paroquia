import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parseApiError } from '@/lib/api-error';
import type {
  CoordinatorInvite,
  CreateCoordinatorInvite,
  CreatedCoordinatorInvite,
} from '@/types/coordinator-invites/coordinator-invite';

const URL = '/api/coordinator-invites';
const KEY = ['coordinator-invites'];

export function useCoordinatorInvites(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<CoordinatorInvite[]> => {
      const res = await fetch(URL);
      if (!res.ok) throw await parseApiError(res, 'Não foi possível carregar os convites.');
      return res.json();
    },
    enabled: options.enabled ?? true,
  });
}

export function useCreateCoordinatorInvite() {
  const client = useQueryClient();
  return useMutation({
    // O resultado tem o link com token: sai da memória assim que a tela fecha.
    gcTime: 0,
    mutationFn: async (input: CreateCoordinatorInvite): Promise<CreatedCoordinatorInvite> => {
      const res = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw await parseApiError(res, 'Não foi possível gerar o convite.');
      return res.json();
    },
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRevokeCoordinatorInvite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${URL}/${id}`, { method: 'DELETE' });
      if (!res.ok) throw await parseApiError(res, 'Não foi possível cancelar o convite.');
    },
    // Também no erro: o convite pode ter sido usado enquanto a tela estava aberta.
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}
