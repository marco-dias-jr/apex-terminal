export enum ApiErrorCode {
  // Autenticação e autorização
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  UNAUTHORIZED = 'UNAUTHORIZED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  INSUFFICIENT_PERMISSION = 'INSUFFICIENT_PERMISSION',
  SESSION_EXPIRED = 'SESSION_EXPIRED',

  // Validação
  VALIDATION_ERROR = 'VALIDATION_ERROR',

  // Domínio de reservas
  CANCELLATION_WINDOW_EXPIRED = 'CANCELLATION_WINDOW_EXPIRED',
  IMMUTABLE_RESERVATION = 'IMMUTABLE_RESERVATION',
  INVALID_RESERVATION_TRANSITION = 'INVALID_RESERVATION_TRANSITION',
  INVALID_SLOT_SCHEDULE = 'INVALID_SLOT_SCHEDULE',
  RESERVATION_NOT_FOUND = 'RESERVATION_NOT_FOUND',
  SLOT_NOT_AVAILABLE = 'SLOT_NOT_AVAILABLE',
  SLOT_NOT_FOUND = 'SLOT_NOT_FOUND',

  // Infraestrutura / rede
  NETWORK_ERROR = 'NETWORK_ERROR',
  AUTH_NETWORK_ERROR = 'AUTH_NETWORK_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  [ApiErrorCode.INVALID_CREDENTIALS]:
    'E-mail ou senha inválidos. Verifique suas credenciais e tente novamente.',
  [ApiErrorCode.UNAUTHORIZED]:
    'Você precisa estar autenticado para realizar esta ação.',
  [ApiErrorCode.INVALID_TOKEN]:
    'Sua sessão é inválida ou expirou. Faça login novamente.',
  [ApiErrorCode.INSUFFICIENT_PERMISSION]:
    'Você não tem permissão para realizar esta ação.',
  [ApiErrorCode.SESSION_EXPIRED]:
    'Sessão expirada. Faça login novamente para continuar.',

  [ApiErrorCode.VALIDATION_ERROR]:
    'Alguns campos estão inválidos. Revise os dados e tente novamente.',

  [ApiErrorCode.CANCELLATION_WINDOW_EXPIRED]:
    'O prazo para cancelamento expirou. Cancelamentos só são permitidos com até 4 horas de antecedência.',
  [ApiErrorCode.IMMUTABLE_RESERVATION]:
    'Esta reserva não permite novas alterações pois já foi concluída ou cancelada.',
  [ApiErrorCode.INVALID_RESERVATION_TRANSITION]:
    'Esta transição de status não é permitida para a reserva atual.',
  [ApiErrorCode.INVALID_SLOT_SCHEDULE]:
    'O horário selecionado é inválido. Escolha um bloco de horário válido no futuro (UTC).',
  [ApiErrorCode.RESERVATION_NOT_FOUND]:
    'Reserva não encontrada. Ela pode ter sido removida ou o endereço está incorreto.',
  [ApiErrorCode.SLOT_NOT_AVAILABLE]:
    'Este slot já está reservado para o horário selecionado. Escolha outro horário ou recurso.',
  [ApiErrorCode.SLOT_NOT_FOUND]:
    'O recurso ou slot selecionado não foi encontrado.',

  [ApiErrorCode.NETWORK_ERROR]:
    'Não foi possível conectar ao servidor da API. Verifique se o backend está em execução.',
  [ApiErrorCode.AUTH_NETWORK_ERROR]:
    'Não foi possível conectar à API de autenticação. Verifique se o backend está online.',
  [ApiErrorCode.UNKNOWN_ERROR]:
    'Ocorreu um erro inesperado. Tente novamente em instantes.',
};

const HTTP_STATUS_FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Requisição inválida. Revise os dados informados.',
  401: ERROR_MESSAGES[ApiErrorCode.UNAUTHORIZED],
  403: ERROR_MESSAGES[ApiErrorCode.INSUFFICIENT_PERMISSION],
  404: 'O recurso solicitado não foi encontrado.',
  409: 'Conflito ao processar a solicitação. Os dados podem já existir.',
  422: 'Não foi possível processar a solicitação devido a uma regra de negócio.',
  500: 'Erro interno no servidor. Tente novamente em instantes.',
  503: ERROR_MESSAGES[ApiErrorCode.NETWORK_ERROR],
};

export function getErrorMessage(code?: string, statusCode?: number): string {
  if (code && code in ERROR_MESSAGES) {
    return ERROR_MESSAGES[code as ApiErrorCode];
  }

  if (statusCode && statusCode in HTTP_STATUS_FALLBACK_MESSAGES) {
    return HTTP_STATUS_FALLBACK_MESSAGES[statusCode];
  }

  return ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR];
}
