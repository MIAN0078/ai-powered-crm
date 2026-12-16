
import {
  Controller,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('leads/:id/summary')
  summarizeLead(
    @Param('id') id: string,
    @Req() req: Request & {
      user: { sub: string; role: string };
    },
  ) {
    return this.aiService.summarizeLead(id, req.user);
  }

  @Post('leads/:id/email-draft')
  draftEmail(
    @Param('id') id: string,
    @Req() req: Request & {
      user: { sub: string; role: string };
    },
  ) {
    return this.aiService.draftEmail(id, req.user);
  }
}
