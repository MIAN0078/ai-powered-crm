
import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ActivitiesService } from './activities.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ActivityType } from '@prisma/client';

@Controller('activities')
@UseGuards(JwtAuthGuard)
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Post()
  create(
    @Body()
    body: {
      type: ActivityType;
      content: string;
      leadId?: string;
      dealId?: string;
      contactId?: string;
    },
    @Req() req: Request & { user: { sub: string; role: string } },
  ) {
    return this.activitiesService.create(body, req.user);
  }

  @Get()
  findAll(
    @Req() req: Request & { user: { sub: string; role: string } },
    @Query('leadId') leadId?: string,
    @Query('dealId') dealId?: string,
  ) {
    return this.activitiesService.findAll(req.user, leadId, dealId);
  }
}
