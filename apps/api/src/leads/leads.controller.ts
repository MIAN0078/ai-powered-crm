
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { LeadPriority, LeadSource, LeadStatus } from '@prisma/client';
import { LeadsService } from './leads.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

type AuthenticatedRequest = Request & {
  user: {
    sub: string;
    email: string;
    role: string;
  };
};

@Controller('leads')
@UseGuards(JwtAuthGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  create(
    @Body() body: {
      name: string;
      email?: string;
      phone?: string;
      companyName?: string;
      source: LeadSource;
      priority?: LeadPriority;
      notes?: string;
      assignedToId?: string;
    },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.leadsService.create(body, req.user);
  }

  @Get()
  findAll(
    @Query() query: {
      search?: string;
      status?: LeadStatus;
      source?: LeadSource;
      page?: string;
      limit?: string;
    },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.leadsService.findAll(req.user, {
      search: query.search,
      status: query.status,
      source: query.source,
      page: query.page ? Number(query.page) : undefined,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.leadsService.findOne(id, req.user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: {
      name?: string;
      email?: string;
      phone?: string;
      companyName?: string;
      source?: LeadSource;
      status?: LeadStatus;
      priority?: LeadPriority;
      notes?: string;
      assignedToId?: string;
    },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.leadsService.update(id, body, req.user);
  }

  @Patch(':id/archive')
  archive(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.leadsService.archive(id, req.user);
  }
}
