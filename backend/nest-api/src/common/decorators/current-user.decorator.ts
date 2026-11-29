// Mantido só por compatibilidade de import. Fonte única: auth/decorators.
// Débito: migrar os imports para '../../auth/decorators/current-user.decorator'
// e apagar este arquivo.
export { CurrentUser } from '../../auth/decorators/current-user.decorator';
export type {
  AuthUser,
  AuthenticatedRequest,
} from '../../auth/decorators/current-user.decorator';
