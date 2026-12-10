import { Injectable } from '@nestjs/common';
import { CATALOG } from './catalog.data.js';
import type { Catalog } from './catalog.types.js';

@Injectable()
export class CatalogService {
  getCatalog(): Catalog {
    return CATALOG;
  }
}
