import { Module } from '@nestjs/common';
import { MyRequestsController } from './my-requests.controller.js';
import { RequestsController } from './requests.controller.js';
import { RequestsService } from './requests.service.js';

@Module({ controllers: [RequestsController, MyRequestsController], providers: [RequestsService], exports: [RequestsService] })
export class RequestsModule {}
