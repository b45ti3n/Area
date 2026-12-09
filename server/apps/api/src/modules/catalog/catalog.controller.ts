import { Controller, Get } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator.js';
import { CatalogService } from './catalog.service.js';
import type { Catalog } from './catalog.types.js';

@Public()
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  getCatalog(): Catalog {
    return this.catalogService.getCatalog();
  }
}
