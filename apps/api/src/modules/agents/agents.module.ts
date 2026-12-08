import { Module } from '@nestjs/common';
import { FiguresModule } from '../figures/figures.module.js';
import { AgentsController } from './agents.controller.js';
import { AgentsService } from './agents.service.js';

@Module({ imports: [FiguresModule], controllers: [AgentsController], providers: [AgentsService] })
export class AgentsModule {}
