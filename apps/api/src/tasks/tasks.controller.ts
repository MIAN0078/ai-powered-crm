
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TaskStatus } from '@prisma/client';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(
    @Body() body: {
      title: string;
      description?: string;
      dueDate?: string;
      assignedToId?: string;
      leadId?: string;
      contactId?: string;
      dealId?: string;
    },
    @Req() req: Request & { user: { sub: string; role: string } },
  ) {
    return this.tasksService.create(body, req.user);
  }

  @Get()
  findAll(
    @Req() req: Request & { user: { sub: string; role: string } },
  ) {
    return this.tasksService.findAll(req.user);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: TaskStatus,
    @Req() req: Request & { user: { sub: string; role: string } },
  ) {
    return this.tasksService.updateStatus(id, status, req.user);
  }
}
