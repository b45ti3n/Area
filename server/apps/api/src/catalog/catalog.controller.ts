import { Controller, Get } from '@nestjs/common';
import { CatalogService } from './catalog.service.js';
import type { Catalog } from './catalog.types.js';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  getCatalog(): Catalog {
    return this.catalogService.getCatalog();
  }
}
