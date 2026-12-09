import { Module } from '@nestjs/common';
import { ApiController } from './api.controller.js';
import { ApiService } from './api.service.js';
import { CatalogModule } from './catalog/catalog.module.js';

@Module({
  imports: [CatalogModule],
  controllers: [ApiController],
  providers: [ApiService],
})
export class ApiModule {}
