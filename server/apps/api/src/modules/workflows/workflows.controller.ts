import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ApiProblem } from '../../common/decorators/api-problem.decorator.js';
import {
  type CreateWorkflowInput,
  createWorkflowSchema,
} from './dto/create-workflow.dto.js';
import {
  type ReplaceWorkflowInput,
  replaceWorkflowSchema,
} from './dto/replace-workflow.dto.js';
import {
  type UpdateWorkflowInput,
  updateWorkflowSchema,
} from './dto/update-workflow.dto.js';
import {
  type ValidateWorkflowInput,
  validateWorkflowSchema,
} from './dto/validate-workflow.dto.js';
import {
  type WorkflowDetail,
  type WorkflowSummary,
  WorkflowsService,
} from './workflows.service.js';
import {
  validWorkflowSchema,
  workflowSchema,
  workflowSummariesSchema,
} from './dto/workflows.responses.js';

@ApiTags('workflows')
@ApiBearerAuth()
@ApiProblem(401, '`unauthenticated`')
@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflows: WorkflowsService) {}

  @Get()
  @ApiOperation({ summary: "The user's workflows, newest first" })
  @ApiResponse({
    status: 200,
    description: 'Workflows, without their definition',
    standardSchema: workflowSummariesSchema,
  })
  list(@CurrentUser() user: AuthenticatedUser): Promise<WorkflowSummary[]> {
    return this.workflows.list(user.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a workflow',
    description:
      'Validates the definition, then saves it. A new workflow is disabled.',
  })
  @ApiResponse({
    status: 201,
    description: 'Created; body as `GET /workflows/{id}`',
    standardSchema: workflowSchema,
    headers: {
      Location: {
        description: 'URL of the new workflow',
        schema: { type: 'string' },
      },
    },
  })
  @ApiProblem(422, '`validation_failed`, `workflow_invalid`')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createWorkflowSchema }) body: CreateWorkflowInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WorkflowDetail> {
    const created = await this.workflows.create(user.id, body);
    response.location(`${request.path.replace(/\/$/, '')}/${created.id}`);
    return created;
  }

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Check a definition without saving it' })
  @ApiResponse({
    status: 200,
    description: 'The definition is valid',
    standardSchema: validWorkflowSchema,
  })
  @ApiProblem(422, '`validation_failed`, `workflow_invalid`')
  validate(
    @Body({ schema: validateWorkflowSchema }) body: ValidateWorkflowInput,
  ): { valid: true } {
    this.workflows.validate(body.definition);
    return { valid: true };
  }

  @Get(':workflowId')
  @ApiOperation({ summary: 'One workflow with its definition' })
  @ApiResponse({
    status: 200,
    description: 'Workflow',
    standardSchema: workflowSchema,
  })
  @ApiProblem(404, '`not_found`')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workflowId') id: string,
  ): Promise<WorkflowDetail> {
    return this.workflows.get(user.id, id);
  }

  @Put(':workflowId')
  @ApiOperation({
    summary: 'Replace the name and definition',
    description:
      '`version` must be the one the client loaded. A changed trigger resets the hook cursor.',
  })
  @ApiResponse({
    status: 200,
    description: 'Saved',
    standardSchema: workflowSchema,
  })
  @ApiProblem(404, '`not_found`')
  @ApiProblem(409, '`version_conflict`, with the current `version`')
  @ApiProblem(422, '`validation_failed`, `workflow_invalid`')
  replace(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workflowId') id: string,
    @Body({ schema: replaceWorkflowSchema }) body: ReplaceWorkflowInput,
  ): Promise<WorkflowDetail> {
    return this.workflows.replace(user.id, id, body);
  }

  @Patch(':workflowId')
  @ApiOperation({ summary: 'Enable, disable or rename' })
  @ApiResponse({
    status: 200,
    description: 'Updated',
    standardSchema: workflowSchema,
  })
  @ApiProblem(404, '`not_found`')
  @ApiProblem(409, '`connection_required`, with the `services` to connect')
  @ApiProblem(422, '`validation_failed`')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workflowId') id: string,
    @Body({ schema: updateWorkflowSchema }) body: UpdateWorkflowInput,
  ): Promise<WorkflowDetail> {
    return this.workflows.update(user.id, id, body);
  }

  @Delete(':workflowId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete, with its trigger, hook state, events and runs',
  })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiProblem(404, '`not_found`')
  delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workflowId') id: string,
  ): Promise<void> {
    return this.workflows.delete(user.id, id);
  }
}
