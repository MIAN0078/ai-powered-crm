
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { DealStage, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DealsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: {
      title: string;
      value: number;
      expectedCloseDate?: string;
      stage?: DealStage;
      leadId?: string;
      companyId?: string;
      contactId?: string;
      assignedToId?: string;
    },
    user: { sub: string; role: string },
  ) {
    if (!data.title?.trim() || !Number.isFinite(data.value) || data.value < 0) {
      throw new BadRequestException('Valid title and deal value are required');
    }

    if (!data.leadId && !data.companyId && !data.contactId) {
      throw new BadRequestException(
        'A deal must be linked to a lead, company, or contact',
      );
    }

    const assignedToId =
      user.role === 'ADMIN' ? data.assignedToId || user.sub : user.sub;

    if (user.role === 'ADMIN' && assignedToId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: assignedToId },
      });

      if (!assignee || !assignee.isActive ||
          !['ADMIN', 'SALES_REP'].includes(assignee.role)) {
        throw new BadRequestException('Invalid assignee');
      }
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

    if (data.companyId) {
      const company = await this.prisma.company.findUnique({
        where: { id: data.companyId },
      });
      if (!company) throw new NotFoundException('Company not found');
    }

    if (data.contactId) {
      const contact = await this.prisma.contact.findUnique({
        where: { id: data.contactId },
      });
      if (!contact) throw new NotFoundException('Contact not found');
    }

    const stage = data.stage ?? DealStage.NEW_OPPORTUNITY;

    return this.prisma.$transaction(async (tx) => {
      const deal = await tx.deal.create({
        data: {
          title: data.title.trim(),
          value: new Prisma.Decimal(data.value),
          expectedCloseDate: data.expectedCloseDate
            ? new Date(data.expectedCloseDate)
            : undefined,
          stage,
          leadId: data.leadId,
          companyId: data.companyId,
          contactId: data.contactId,
          assignedToId,
          createdById: user.sub,
        },
      });

      await tx.dealStageHistory.create({
        data: {
          dealId: deal.id,
          toStage: stage,
          changedById: user.sub,
        },
      });

      return deal;
    });
  }

  async findAll(user: { sub: string; role: string }) {
    return this.prisma.deal.findMany({
      where: user.role === 'ADMIN' ? {} : { assignedToId: user.sub },
      include: {
        lead: true,
        company: true,
        contact: true,
        assignedTo: true,
        stageHistory: { orderBy: { changedAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: { sub: string; role: string }) {
    const deal = await this.prisma.deal.findFirst({
      where: {
        id,
        ...(user.role === 'ADMIN' ? {} : { assignedToId: user.sub }),
      },
      include: {
        lead: true,
        company: true,
        contact: true,
        assignedTo: true,
        stageHistory: { orderBy: { changedAt: 'asc' } },
        tasks: true,
        activities: true,
      },
    });

    if (!deal) throw new NotFoundException('Deal not found');
    return deal;
  }

  async update(
    id: string,
    data: {
      title?: string;
      value?: number;
      expectedCloseDate?: string | null;
      stage?: DealStage;
      assignedToId?: string;
    },
    user: { sub: string; role: string },
  ) {
    const existing = await this.findOne(id, user);

    if (user.role !== 'ADMIN' && data.assignedToId !== undefined) {
      throw new ForbiddenException('Only admin can reassign deals');
    }

    if (data.assignedToId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: data.assignedToId },
      });

      if (!assignee || !assignee.isActive ||
          !['ADMIN', 'SALES_REP'].includes(assignee.role)) {
        throw new BadRequestException('Invalid assignee');
      }
    }

    if (data.value !== undefined &&
        (!Number.isFinite(data.value) || data.value < 0)) {
      throw new BadRequestException('Deal value must be zero or greater');
    }

    if (data.title !== undefined && !data.title.trim()) {
      throw new BadRequestException('Deal title cannot be empty');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.deal.update({
        where: { id: existing.id },
        data: {
          title: data.title?.trim(),
          value: data.value !== undefined
            ? new Prisma.Decimal(data.value)
            : undefined,
          expectedCloseDate: data.expectedCloseDate === null
            ? null
            : data.expectedCloseDate
              ? new Date(data.expectedCloseDate)
              : undefined,
          stage: data.stage,
          assignedToId: data.assignedToId,
        },
      });

      if (data.stage && data.stage !== existing.stage) {
        await tx.dealStageHistory.create({
          data: {
            dealId: existing.id,
            fromStage: existing.stage,
            toStage: data.stage,
            changedById: user.sub,
          },
        });
      }

      return updated;
    });
  }
}
