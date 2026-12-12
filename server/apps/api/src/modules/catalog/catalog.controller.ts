import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { catalogSchema } from './dto/catalog.responses.js';
import { CatalogService } from './catalog.service.js';
import type { Catalog } from './catalog.types.js';

@Public()
@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  @ApiOperation({
    summary: 'Services, Actions, REActions and condition operators',
  })
  @ApiResponse({
    status: 200,
    description: 'The catalogue',
    standardSchema: catalogSchema,
  })
  getCatalog(): Catalog {
    return this.catalogService.getCatalog();
  }
}
