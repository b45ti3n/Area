import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';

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
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
