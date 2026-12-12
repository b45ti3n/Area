import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { healthSchema } from './dto/health.responses.js';

/** Paths in full: health checks are outside `/api/v1` (see `configureApp`). */
export const HEALTH_PATHS = { live: 'api/health/live' } as const;

@Public()
@ApiTags('health')
@Controller()
export class HealthController {
  @Get(HEALTH_PATHS.live)
  @ApiOperation({
    summary: 'The process answers',
    description:
      'For the Docker health check. Checks nothing else: no database, no worker.',
  })
  @ApiResponse({
    status: 200,
    description: 'Up',
    standardSchema: healthSchema,
  })
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
