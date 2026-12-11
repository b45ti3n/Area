import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ApiProblem } from '../../common/decorators/api-problem.decorator.js';
import { runDetailSchema, runsPageSchema } from './dto/runs.responses.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface.js';
import { type ListRunsQuery, listRunsSchema } from './dto/list-runs.dto.js';
import { type RunDetail, type RunsPage, RunsService } from './runs.service.js';

@ApiTags('runs')
@ApiBearerAuth()
@ApiProblem(401, '`unauthenticated`')
@Controller('runs')
export class RunsController {
  constructor(private readonly runs: RunsService) {}

  @Get()
  @ApiOperation({
    summary: "The user's runs, newest first, one page at a time",
  })
  @ApiResponse({
    status: 200,
    description: 'A page of runs',
    standardSchema: runsPageSchema,
  })
  @ApiProblem(422, '`validation_failed`, an unknown `cursor` included')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listRunsSchema }) query: ListRunsQuery,
  ): Promise<RunsPage> {
    return this.runs.list(user.id, query);
  }

  @Get(':runId')
  @ApiOperation({ summary: 'One run, with the result of each node' })
  @ApiResponse({
    status: 200,
    description: 'The run and its nodes',
    standardSchema: runDetailSchema,
  })
  @ApiProblem(404, '`not_found`')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('runId') runId: string,
  ): Promise<RunDetail> {
    return this.runs.get(user.id, runId);
  }
}
