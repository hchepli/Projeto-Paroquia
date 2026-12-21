// src/pastoral-groups/pastoral-groups.service.spec.ts
import { Test } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PastoralGroupsService } from './pastoral-groups.service';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../../generated/prisma/client';
import { ROLE_NAMES } from '../common/constrants/role-names.constants';
import type { AuthUser } from '../auth/decorators/current-user.decorator';

const makeUser = (o: Partial<AuthUser> = {}): AuthUser => ({
  userId: 'u1',
  email: 'a@x.com',
  roleId: 1,
  roleName: ROLE_NAMES.ADMIN,
  pastoralGroupId: null,
  ...o,
});
const ADMIN = makeUser();
const COORD = makeUser({
  roleName: ROLE_NAMES.COORDENADOR,
  pastoralGroupId: 2,
});
const pastoral = (o: Record<string, unknown> = {}) => ({
  id: 2,
  name: 'Liturgia',
  slug: 'liturgia',
  description: null,
  contact: null,
  defaultRole: 'leitor',
  ...o,
});
const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('x', { code, clientVersion: 't' });

describe('PastoralGroupsService', () => {
  let service: PastoralGroupsService;

  const prismaMock: any = {
    pastoralGroup: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    user: { count: jest.fn() },
    volunteer: { count: jest.fn() },
    schedule: { count: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    prismaMock.pastoralGroup.findMany.mockResolvedValue([]);
    prismaMock.pastoralGroup.create.mockImplementation(({ data }: any) => ({
      id: 1,
      ...data,
    }));
    const module = await Test.createTestingModule({
      providers: [
        PastoralGroupsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = module.get(PastoralGroupsService);
  });

  it('UC034: listagem pública expõe slug e não expõe defaultRole nem datas', async () => {
    await service.findAllPublic();
    expect(prismaMock.pastoralGroup.findMany.mock.calls[0][0].select).toEqual({
      id: true,
      name: true,
      slug: true,
      description: true,
      contact: true,
    });
  });

  describe('findBySlugPublic', () => {
    it('busca por slug com select público', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      await service.findBySlugPublic('liturgia');
      const args = prismaMock.pastoralGroup.findUnique.mock.calls[0][0];
      expect(args.where).toEqual({ slug: 'liturgia' });
      expect(args.select.defaultRole).toBeUndefined();
    });

    it('404 se não existe', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(null);
      await expect(service.findBySlugPublic('x')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create (slug)', () => {
    it('gera o slug a partir do nome (sem acento)', async () => {
      const r: any = await service.create({ name: 'Pastoral da Juventude' });
      expect(r.slug).toBe('pastoral-da-juventude');
      const r2: any = await service.create({ name: 'Ação Social' });
      expect(r2.slug).toBe('acao-social');
    });

    it('usa sufixo -2 quando o slug já existe', async () => {
      prismaMock.pastoralGroup.findMany.mockResolvedValue([
        { slug: 'liturgia' },
      ]);
      const r: any = await service.create({ name: 'Liturgia!' });
      expect(r.slug).toBe('liturgia-2');
    });

    it('nome só com símbolos usa "pastoral"', async () => {
      const r: any = await service.create({ name: '???' });
      expect(r.slug).toBe('pastoral');
    });

    it('corrida de slug (P2002) recalcula e tenta de novo', async () => {
      prismaMock.pastoralGroup.create
        .mockRejectedValueOnce(prismaError('P2002'))
        .mockImplementationOnce(({ data }: any) => ({ id: 1, ...data }));
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(null); // nome livre
      prismaMock.pastoralGroup.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ slug: 'liturgia' }]);
      const r: any = await service.create({ name: 'Liturgia' });
      expect(r.slug).toBe('liturgia-2');
      expect(prismaMock.pastoralGroup.create).toHaveBeenCalledTimes(2);
    });

    it('409 de nome quando o nome já existe', async () => {
      prismaMock.pastoralGroup.create.mockRejectedValue(prismaError('P2002'));
      prismaMock.pastoralGroup.findUnique.mockResolvedValue({ id: 9 });
      await expect(service.create({ name: 'Liturgia' })).rejects.toThrow(
        /nome/,
      );
      expect(prismaMock.pastoralGroup.create).toHaveBeenCalledTimes(1);
    });

    it('slug explícito duplicado dá 409 de slug, sem retry', async () => {
      prismaMock.pastoralGroup.create.mockRejectedValue(prismaError('P2002'));
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(null);
      await expect(
        service.create({ name: 'Nova', slug: 'liturgia' }),
      ).rejects.toThrow(/slug/);
      expect(prismaMock.pastoralGroup.findMany).not.toHaveBeenCalled();
    });
  });

  describe('update (RN006 / UC033)', () => {
    it('404 se não existe', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(null);
      await expect(
        service.update(2, { description: 'x' }, ADMIN),
      ).rejects.toThrow(NotFoundException);
    });

    it('403 se Coordenador edita outra pastoral', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(
        pastoral({ id: 3 }),
      );
      await expect(
        service.update(3, { description: 'x' }, COORD),
      ).rejects.toThrow(ForbiddenException);
      expect(prismaMock.pastoralGroup.update).not.toHaveBeenCalled();
    });

    it('403 se Coordenador tenta renomear a própria pastoral', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      await expect(
        service.update(2, { name: 'Outro nome' }, COORD),
      ).rejects.toThrow(ForbiddenException);
    });

    it('403 se Coordenador tenta mudar o slug', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      await expect(service.update(2, { slug: 'outro' }, COORD)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prismaMock.pastoralGroup.update).not.toHaveBeenCalled();
    });

    it('Coordenador edita conteúdo e pode reenviar o mesmo nome e slug', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      prismaMock.pastoralGroup.update.mockResolvedValue(pastoral());
      await service.update(
        2,
        {
          name: 'Liturgia',
          slug: 'liturgia',
          description: 'Nova',
          defaultRole: 'leitor',
        },
        COORD,
      );
      expect(prismaMock.pastoralGroup.update).toHaveBeenCalled();
    });

    it('renomear NÃO regenera o slug', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      prismaMock.pastoralGroup.update.mockResolvedValue(pastoral());
      await service.update(2, { name: 'Novo' }, ADMIN);
      expect(
        prismaMock.pastoralGroup.update.mock.calls[0][0].data.slug,
      ).toBeUndefined();
    });

    it('409 de nome quando outro registro já usa o nome', async () => {
      prismaMock.pastoralGroup.findUnique
        .mockResolvedValueOnce(pastoral())
        .mockResolvedValueOnce({ id: 5 });
      prismaMock.pastoralGroup.update.mockRejectedValue(prismaError('P2002'));
      await expect(
        service.update(2, { name: 'Catequese' }, ADMIN),
      ).rejects.toThrow(/nome/);
    });

    it('409 de slug quando o slug informado já existe', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      prismaMock.pastoralGroup.update.mockRejectedValue(prismaError('P2002'));
      await expect(
        service.update(2, { slug: 'catequese' }, ADMIN),
      ).rejects.toThrow(/slug/);
    });
  });

  describe('remove (UC033)', () => {
    it('404 se não existe', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(null);
      await expect(service.remove(2)).rejects.toThrow(NotFoundException);
    });

    it('409 com contagens se há usuários, voluntários ou escalas', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      prismaMock.user.count.mockResolvedValue(1);
      prismaMock.volunteer.count.mockResolvedValue(3);
      prismaMock.schedule.count.mockResolvedValue(0);
      const err: any = await service.remove(2).catch((e) => e);
      expect(err).toBeInstanceOf(ConflictException);
      expect(err.getResponse().blockers).toEqual({
        users: 1,
        volunteers: 3,
        schedules: 0,
      });
      expect(prismaMock.pastoralGroup.delete).not.toHaveBeenCalled();
    });

    it('remove pastoral sem vínculos', async () => {
      prismaMock.pastoralGroup.findUnique.mockResolvedValue(pastoral());
      prismaMock.user.count.mockResolvedValue(0);
      prismaMock.volunteer.count.mockResolvedValue(0);
      prismaMock.schedule.count.mockResolvedValue(0);
      prismaMock.pastoralGroup.delete.mockResolvedValue(pastoral());
      await service.remove(2);
      expect(prismaMock.pastoralGroup.delete).toHaveBeenCalledWith({
        where: { id: 2 },
      });
    });
  });
});
