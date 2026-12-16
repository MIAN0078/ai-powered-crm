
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
import { DealStage } from '@prisma/client';
import { DealsService } from './deals.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

type AuthenticatedRequest = Request & {
  user: {
    sub: string;
    email: string;
    role: string;
  };
};

@Controller('deals')
@UseGuards(JwtAuthGuard)
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Post()
  create(
    @Body() body: {
      title: string;
      value: number;
      expectedCloseDate?: string;
      stage?: DealStage;
      leadId?: string;
      companyId?: string;
      contactId?: string;
      assignedToId?: string;
    },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.dealsService.create(body, req.user);
  }

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.dealsService.findAll(req.user);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.dealsService.findOne(id, req.user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: {
      title?: string;
      value?: number;
      expectedCloseDate?: string | null;
      stage?: DealStage;
      assignedToId?: string;
    },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.dealsService.update(id, body, req.user);
  }
}
