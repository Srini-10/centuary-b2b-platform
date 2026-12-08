import { Global, Module } from '@nestjs/common';
import { CompanyAccessService } from './company-access.service.js';
import { ConnectorAuthService } from './connector-auth.service.js';
import { CredentialsService } from './credentials.service.js';
import { TokensService } from './tokens.service.js';

@Global()
@Module({
  providers: [TokensService, CredentialsService, ConnectorAuthService, CompanyAccessService],
  exports: [TokensService, CredentialsService, ConnectorAuthService, CompanyAccessService],
})
export class AuthCoreModule {}
