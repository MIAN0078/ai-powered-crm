
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ActivityType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: {
      type: ActivityType;
      content: string;
      leadId?: string;
      dealId?: string;
      contactId?: string;
    },
    user: { sub: string; role: string },
  ) {
    if (!data.content?.trim()) {
      throw new BadRequestException('Activity content is required');
    }

    if (!data.leadId && !data.dealId && !data.contactId) {
      throw new BadRequestException(
        'Activity must be linked to a lead, deal, or contact',
      );
    }

    if (!Object.values(ActivityType).includes(data.type)) {
      throw new BadRequestException('Invalid activity type');
    }

    if (data.leadId) {
      const lead = await this.prisma.lead.findFirst({
        where: {
          id: data.leadId,
          archivedAt: null,
          ...(user.role === 'ADMIN' ? {} : { assignedToId: user.sub }),
        },
      });

      if (!lead) throw new NotFoundException('Lead not found');
    }

    if (data.dealId) {
      const deal = await this.prisma.deal.findFirst({
        where: {
          id: data.dealId,
          ...(user.role === 'ADMIN' ? {} : { assignedToId: user.sub }),
        },
      });

      if (!deal) throw new NotFoundException('Deal not found');
    }

    if (data.contactId) {
      const contact = await this.prisma.contact.findUnique({
        where: { id: data.contactId },
      });

      if (!contact) throw new NotFoundException('Contact not found');
    }

    return this.prisma.activity.create({
      data: {
        type: data.type,
        content: data.content.trim(),
        leadId: data.leadId,
        dealId: data.dealId,
        contactId: data.contactId,
        createdById: user.sub,
      },
      include: {
        lead: true,
        deal: true,
        contact: true,
        createdBy: true,
      },
    });
  }

  async findAll(
    user: { sub: string; role: string },
    leadId?: string,
    dealId?: string,
  ) {
    return this.prisma.activity.findMany({
      where: {
        ...(leadId ? { leadId } : {}),
        ...(dealId ? { dealId } : {}),
        ...(user.role === 'ADMIN'
          ? {}
          : {
              OR: [
                { createdById: user.sub },
                { lead: { assignedToId: user.sub } },
                { deal: { assignedToId: user.sub } },
              ],
            }),
      },
      include: {
        lead: true,
        deal: true,
        contact: true,
        createdBy: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
