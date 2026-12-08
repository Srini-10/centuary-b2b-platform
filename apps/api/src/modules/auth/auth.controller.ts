import { appLoginSchema, appRefreshSchema, appSessionSchema, changePasswordSchema, sessionSchema, webLoginSchema } from '@cz/contracts';
import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { RouteConfig } from '@nestjs/platform-fastify';
import { ApiTags } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, AllowPasswordChange, CurrentUser, Public } from '../../common/auth/decorators.js';
import { ACCESS_TTL_SECONDS, type AuthUser, REFRESH_TTL_SECONDS, TokensService } from '../../common/auth/tokens.service.js';
import { AppError } from '../../common/errors/app-error.js';
import { AuthService, type ClientMeta } from './auth.service.js';

class WebLoginDto extends createZodDto(webLoginSchema) {}
class AppLoginDto extends createZodDto(appLoginSchema) {}
class AppRefreshDto extends createZodDto(appRefreshSchema) {}
class ChangePasswordDto extends createZodDto(changePasswordSchema) {}
class SessionDto extends createZodDto(sessionSchema) {}
class AppSessionDto extends createZodDto(appSessionSchema) {}

const LOGIN_RATE_LIMIT = { rateLimit: { max: 20, timeWindow: '1 minute' } };

// Header values must be ASCII, so apps percent-encode labels such as "Android · Centuary 1.0.0".
function decodeDevice(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseBrowserName(agent: string): string {
  if (/Edg\//.test(agent)) return 'Edge';
  if (/Chrome\//.test(agent)) return 'Chrome';
  if (/Firefox\//.test(agent)) return 'Firefox';
  if (/Safari\//.test(agent)) return 'Safari';
  return 'Browser';
}

function clientMeta(request: FastifyRequest): ClientMeta {
  const device = request.headers['x-cz-device'];
  if (typeof device === 'string' && device) return { ip: request.ip, device: decodeDevice(device).slice(0, 80) };
  const agent = request.headers['user-agent'] ?? '';
  const browser = parseBrowserName(agent);
  return { ip: request.ip, device: `Web · ${browser}` };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokensService,
  ) {}

  @Public()
  @Post('web/login')
  @RouteConfig(LOGIN_RATE_LIMIT)
  @ZodResponse({ status: 200, type: SessionDto })
  async webLogin(@Body() body: WebLoginDto, @Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const session = await this.auth.login('staff', body.email, body.password, clientMeta(request));
    this.setCookies(reply, session.accessToken, session.refreshToken);
    return { user: session.user };
  }

  @Public()
  @Post('web/refresh')
  @ZodResponse({ status: 200, type: SessionDto })
  async webRefresh(@Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const token = request.cookies[this.tokens.cookies.refresh];
    if (!token) throw new AppError('unauthorized', 401, 'Sign in to continue.');
    const session = await this.auth.refresh(token, clientMeta(request).device);
    this.setCookies(reply, session.accessToken, session.refreshToken);
    return { user: session.user };
  }

  @Public()
  @Post('web/logout')
  @HttpCode(204)
  async webLogout(@Req() request: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const token = request.cookies[this.tokens.cookies.refresh];
    if (token) await this.auth.logout(token);
    reply.clearCookie(this.tokens.cookies.access, { path: '/' });
    reply.clearCookie(this.tokens.cookies.refresh, { path: '/' });
  }

  @Public()
  @Post('app/login')
  @RouteConfig(LOGIN_RATE_LIMIT)
  @ZodResponse({ status: 200, type: AppSessionDto })
  appLogin(@Body() body: AppLoginDto, @Req() request: FastifyRequest) {
    return this.auth.login(body.role, body.loginId, body.password, clientMeta(request));
  }

  @Public()
  @Post('app/refresh')
  @ZodResponse({ status: 200, type: AppSessionDto })
  appRefresh(@Body() body: AppRefreshDto, @Req() request: FastifyRequest) {
    return this.auth.refresh(body.refreshToken, clientMeta(request).device);
  }

  @Public()
  @Post('app/logout')
  @HttpCode(204)
  async appLogout(@Body() body: AppRefreshDto) {
    await this.auth.logout(body.refreshToken);
  }

  @AllowPasswordChange()
  @Access({ any: true })
  @Get('me')
  @ZodResponse({ status: 200, type: SessionDto })
  async me(@CurrentUser() user: AuthUser) {
    return { user: await this.auth.sessionUser(user.id) };
  }

  @AllowPasswordChange()
  @Access({ any: true })
  @Post('password')
  @HttpCode(204)
  async changePassword(@CurrentUser() user: AuthUser, @Body() body: ChangePasswordDto) {
    await this.auth.changePassword(user, body.currentPassword, body.newPassword);
  }

  private setCookies(reply: FastifyReply, accessToken: string, refreshToken: string) {
    const options = { httpOnly: true, secure: this.tokens.secureCookies, sameSite: 'lax' as const, path: '/' };
    reply.setCookie(this.tokens.cookies.access, accessToken, { ...options, maxAge: ACCESS_TTL_SECONDS });
    reply.setCookie(this.tokens.cookies.refresh, refreshToken, { ...options, maxAge: REFRESH_TTL_SECONDS });
  }
}
