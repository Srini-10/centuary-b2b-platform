import { STATUS_CODES } from 'node:http';
import type { ErrorCode, Problem } from '@cz/contracts';
import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodSerializationException, ZodValidationException } from 'nestjs-zod';
import { AppError } from './app-error.js';

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: 'validation_failed',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  429: 'rate_limited',
};

@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    const problem = { ...this.toProblem(exception), instance: request.url, requestId: String(request.id) };
    if (problem.status >= 500 && exception instanceof HttpException) this.logServerError(exception, request);
    void http.getResponse<FastifyReply>().status(problem.status).header('content-type', 'application/problem+json').send(problem);
  }

  // A 5xx raised as an HttpException (in practice a response that broke its schema) is logged with where it failed;
  // only the issue paths and codes, never the values, since responses carry customer data.
  private logServerError(exception: HttpException, request: FastifyRequest) {
    const route = `${request.method} ${request.routeOptions?.url ?? request.url}`;
    if (exception instanceof ZodSerializationException) {
      const { issues } = exception.getZodError() as { issues: { path: PropertyKey[]; code: string; message: string }[] };
      const summary = issues.map((i) => `${i.path.map(String).join('.') || '(root)'} [${i.code}] ${i.message}`).join('; ');
      this.logger.error(`Response failed its schema on ${route} (request ${String(request.id)}): ${summary}`);
      return;
    }
    const msg = `${exception.getStatus()} on ${route} (request ${String(request.id)}): ${exception.message}`;
    if (process.env.NODE_ENV !== 'test') console.error(msg, exception.stack);
    this.logger.error(msg, exception.stack);
  }

  private toProblem(exception: unknown): Problem {
    if (exception instanceof ZodValidationException) {
      const { issues } = exception.getZodError() as { issues: { path: PropertyKey[]; message: string }[] };
      return {
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        code: 'validation_failed',
        detail: 'Some fields need attention.',
        errors: issues.map((i) => ({ path: i.path.map(String).join('.'), message: i.message })),
      };
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code = exception instanceof AppError ? exception.code : (CODE_BY_STATUS[status] ?? 'internal_error');
      const errors = exception instanceof AppError ? exception.errors : undefined;
      return { type: 'about:blank', title: STATUS_CODES[status] ?? 'Error', status, code, detail: exception.message, errors };
    }
    // Fastify's own refusals (the login rate limit, malformed JSON) carry their 4xx status; keep it rather than report a 500.
    const status = (exception as { statusCode?: unknown } | null)?.statusCode;
    if (typeof status === 'number' && status >= 400 && status < 500)
      return { type: 'about:blank', title: STATUS_CODES[status] ?? 'Error', status, code: CODE_BY_STATUS[status] ?? 'validation_failed', detail: (exception as Error).message };
    if (process.env.NODE_ENV !== 'test') {
      console.error('[ProblemFilter 500]', exception instanceof Error ? `${exception.message}\n${exception.stack ?? ''}` : exception);
    }
    this.logger.error(exception);
    return { type: 'about:blank', title: 'Internal Server Error', status: 500, code: 'internal_error', detail: 'Something went wrong.' };
  }
}
