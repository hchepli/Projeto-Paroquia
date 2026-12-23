'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Modal from '@/components/ui/modals/Modal';
import GenericTable from '@/components/ui/tables/GenericTable';
import PaginationControls from '@/components/ui/buttons/PaginationControls';
import { useMessageAction, useMessageList } from '@/hooks/messages/useMessages';
import { useDebouncedValue } from '@/hooks/ui/useDebouncedValue';
import { usePermissions } from '@/hooks/auth/usePermissions';
import { getFriendlyErrorMessage } from '@/lib/errors';
import { ContactMessage, NewsletterSubscriber } from '@/types/messages/message';

type Tab = 'messages' | 'newsletter';
type Item = ContactMessage | NewsletterSubscriber;

const BUTTON = 'rounded-lg px-4 py-2.5 text-base font-medium disabled:opacity-50';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR');
}

export default function MensagensPage() {
  const router = useRouter();
  // Mesma regra da API: Admin Geral e Secretaria.
  const { canManageAnnouncements: allowed, isLoading: permLoading } = usePermissions();

  const [tab, setTab] = useState<Tab>('messages');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reading, setReading] = useState<ContactMessage | null>(null);
  const [toDelete, setToDelete] = useState<Item | null>(null);

  const resource = tab === 'messages' ? 'contact-messages' : 'newsletter-subscribers';
  const params = { page, search: useDebouncedValue(search, 300) };
  const { data, isLoading, error } = useMessageList<Item>(resource, params, allowed);
  const action = useMessageAction(resource);

  if (permLoading) return <p className="mt-8 text-base text-gray-600">Carregando...</p>;
  if (!allowed) {
    return (
      <p role="alert" className="mt-8 text-base text-gray-800">
        Acesso restrito. Só o Admin Geral e a Secretaria podem ver as mensagens.
      </p>
    );
  }

  function changeTab(next: Tab) {
    setTab(next);
    setPage(1);
    setSearch('');
    action.reset();
  }

  function open(message: ContactMessage) {
    setReading(message);
    if (!message.readAt) action.mutate({ id: message.id, action: 'read' });
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await action.mutateAsync({ id: toDelete.id, action: 'delete' });
      setToDelete(null);
      if (data?.data.length === 1 && page > 1) setPage(page - 1);
    } catch {
      // o erro aparece no próprio modal (action.error)
    }
  }

  const columns =
    tab === 'messages'
      ? [
          {
            key: 'name',
            label: 'Nome',
            render: (item: Item) => {
              const m = item as ContactMessage;
              return (
                <span className={m.readAt ? '' : 'font-bold'}>
                  {m.name}
                  {!m.readAt && ' (nova)'}
                </span>
              );
            },
          },
          { key: 'email', label: 'E-mail', render: (item: Item) => item.email },
          { key: 'createdAt', label: 'Recebida em', render: (item: Item) => formatDate(item.createdAt) },
        ]
      : [
          { key: 'email', label: 'E-mail', render: (item: Item) => item.email },
          { key: 'createdAt', label: 'Cadastrado em', render: (item: Item) => formatDate(item.createdAt) },
        ];

  const remove = {
    label: 'Apagar',
    variant: 'danger' as const,
    onClick: (item: Item) => {
      action.reset();
      setToDelete(item);
    },
  };
  const actions =
    tab === 'messages'
      ? [{ label: 'Ler', onClick: (item: Item) => open(item as ContactMessage) }, remove]
      : [remove];

  return (
    <>
      <Header
        title="Mensagens"
        description="O que as pessoas enviaram pelo site."
        onBack={() => router.push('/inicio')}
      />

      <div className="mt-6 flex gap-2">
        {(['messages', 'newsletter'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => changeTab(key)}
            className={`${BUTTON} ${tab === key ? 'bg-gray-900 text-white' : 'bg-gray-100'}`}
          >
            {key === 'messages' ? 'Contato' : 'Lista de e-mails'}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-base text-red-700">
          {getFriendlyErrorMessage(error, 'Não foi possível carregar. Tente de novo.')}
        </p>
      )}

      <p className="mt-4 text-base font-semibold text-gray-800">
        {isLoading ? 'Carregando...' : `Total: ${data?.total ?? 0}`}
        {tab === 'messages' && data?.unread ? ` — novas: ${data.unread}` : ''}
      </p>

      <div className="my-4">
        <GenericTable
          columns={columns}
          items={data?.data ?? []}
          rowKey={(item: Item) => item.id}
          actions={actions}
          isLoading={isLoading}
          loadingMessage="Carregando..."
          emptyMessage={search ? 'Nada encontrado.' : 'Nada por aqui ainda.'}
          search={search}
          onSearchChange={(value: string) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Buscar..."
        />
        <PaginationControls page={page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
      </div>

      {reading && (
        <Modal open onClose={() => setReading(null)} title={`Mensagem de ${reading.name}`}>
          <div className="flex flex-col gap-4 text-base text-gray-800">
            <p className="whitespace-pre-wrap break-words">{reading.message}</p>
            <p>
              Responder para:{' '}
              <a href={`mailto:${reading.email}`} className="break-all underline">
                {reading.email}
              </a>
            </p>
            <button type="button" onClick={() => setReading(null)} className={`${BUTTON} bg-gray-100`}>
              Fechar
            </button>
          </div>
        </Modal>
      )}

      {toDelete && (
        <Modal open onClose={() => setToDelete(null)} title="Apagar">
          <div className="flex flex-col gap-4 text-base text-gray-800">
            <p>
              Apagar o registro de <strong className="break-all">{toDelete.email}</strong>? Não dá
              para desfazer.
            </p>
            {action.error && (
              <p role="alert" className="text-red-700">
                {getFriendlyErrorMessage(action.error, 'Não foi possível apagar.')}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setToDelete(null)} className={`${BUTTON} bg-gray-100`}>
                Voltar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={action.isPending}
                className={`${BUTTON} bg-red-600 text-white`}
              >
                Sim, apagar
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}