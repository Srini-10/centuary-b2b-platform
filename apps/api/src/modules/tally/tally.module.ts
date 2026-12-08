import { Module } from '@nestjs/common';
import { ConnectorController } from './connector.controller.js';
import { TallyController } from './tally.controller.js';
import { TallyIngestService } from './tally-ingest.service.js';
import { TallyMastersService } from './tally-masters.service.js';
import { TallyPushService } from './tally-push.service.js';
import { TallyService } from './tally.service.js';

@Module({
  controllers: [TallyController, ConnectorController],
  providers: [TallyService, TallyIngestService, TallyMastersService, TallyPushService],
})
export class TallyModule {}
