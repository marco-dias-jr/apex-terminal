import { render, screen } from '@testing-library/react';
import { StatusBadge } from '@/components/status-badge';
import { parseApiError } from './api';
import { ApiErrorCode, ERROR_MESSAGES } from './error-messages';
import { formatUtcDateTime } from './formatters';

describe('API error parser, UTC formatter & StatusBadge', () => {
  it('should parse structured backend Zod 4 validation and domain error payloads', async () => {
    const mockRes = new Response(
      JSON.stringify({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: [{ field: 'scheduledAt', message: 'Must align to :00 or :30' }],
      }),
      { status: 400 },
    );

    const parsed = await parseApiError(mockRes);
    expect(parsed.statusCode).toBe(400);
    expect(parsed.code).toBe('VALIDATION_ERROR');
    expect(parsed.message).toBe(ERROR_MESSAGES[ApiErrorCode.VALIDATION_ERROR]);
    expect(parsed.fieldErrors).toEqual([
      { field: 'scheduledAt', message: 'Must align to :00 or :30' },
    ]);
  });

  it('should map INVALID_CREDENTIALS and unknown error codes to Portuguese messages', async () => {
    const authRes = new Response(
      JSON.stringify({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      }),
      { status: 401 },
    );
    const authError = await parseApiError(authRes);
    expect(authError.message).toBe(
      ERROR_MESSAGES[ApiErrorCode.INVALID_CREDENTIALS],
    );

    const unknownRes = new Response(
      JSON.stringify({
        statusCode: 418,
        code: 'SOME_UNKNOWN_CODE',
        message: 'Raw English error',
      }),
      { status: 418 },
    );
    const unknownError = await parseApiError(unknownRes);
    expect(unknownError.message).toBe(
      ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR],
    );
  });

  it('should format ISO timestamps deterministically in UTC and render distinct StatusBadges', () => {
    expect(formatUtcDateTime('2026-12-25T14:30:00.000Z')).toContain('14:30 UTC');

    render(<StatusBadge status="CONFIRMED" />);
    expect(screen.getByText('CONFIRMADA')).toBeInTheDocument();
  });
});
