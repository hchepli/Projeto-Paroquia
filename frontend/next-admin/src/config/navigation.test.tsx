import { describe, expect, it } from 'vitest';
import { getNavigation } from '@/config/navigation';
import type { RoleKey } from '@/config/roles';

const labels = (role: RoleKey) =>
  getNavigation(role).main.flatMap((section) => section.items.map((item) => item.label));

describe('menu Mensagens', () => {
  it.each(['ADMIN_GERAL', 'SECRETARIA'] as const)('%s vê', (role) =>
    expect(labels(role)).toContain('Mensagens'),
  );

  it('Coordenador de Pastoral não vê', () =>
    expect(labels('COORDENADOR_PASTORAL')).not.toContain('Mensagens'));
});