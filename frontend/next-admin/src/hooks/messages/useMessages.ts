import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { throwApiError } from '@/lib/errors';
import { MessageResource, Page } from '@/types/messages/message';

export function useMessageList<T>(
  resource: MessageResource,
  params: { page: number; search: string },
  enabled: boolean,
) {
  return useQuery({
    queryKey: [resource, params],
    queryFn: async (): Promise<Page<T> & { unread?: number }> => {
      const query = new URLSearchParams({ page: String(params.page), limit: '10' });
      if (params.search) query.set('search', params.search);
      const res = await fetch(`/api/${resource}?${query}`);
      if (!res.ok) await throwApiError(res, 'Erro ao buscar a lista.');
      return res.json();
    },
    enabled,
  });
}

/** 'read' marca a mensagem como lida; 'delete' apaga de vez (LGPD). */
export function useMessageAction(resource: MessageResource) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'read' | 'delete' }) => {
      const res = await fetch(
        action === 'read' ? `/api/${resource}/${id}/read` : `/api/${resource}/${id}`,
        { method: action === 'read' ? 'PATCH' : 'DELETE' },
      );
      if (!res.ok) await throwApiError(res, 'Não foi possível concluir.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [resource] }),
  });
}