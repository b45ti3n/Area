import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { WorkflowsController } from './workflows.controller.js';
import { WorkflowsRepository } from './workflows.repository.js';
import { WorkflowsService } from './workflows.service.js';

@Module({
  imports: [CatalogModule],
  controllers: [WorkflowsController],
  providers: [WorkflowsService, WorkflowsRepository],
})
export class WorkflowsModule {}
