
import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { DealStage, LeadStatus, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(
    user: { sub: string; role: string },
    from?: string,
    to?: string,
  ) {
    const now = new Date();

    const startDate = from ? new Date(from) : new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    );

    const endDate = to ? new Date(to) : now;

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      startDate > endDate
    ) {
      throw new BadRequestException('Invalid dashboard date range');
    }

    const isAdmin = user.role === 'ADMIN';

    const leadWhere = isAdmin ? {} : { assignedToId: user.sub };
    const dealWhere = isAdmin ? {} : { assignedToId: user.sub };
    const taskWhere = isAdmin ? {} : { assignedToId: user.sub };

    const openStages = [
      DealStage.NEW_OPPORTUNITY,
      DealStage.IN_DISCUSSION,
      DealStage.PROPOSAL,
      DealStage.NEGOTIATION,
    ];

    const [
      totalLeads,
      leadsByStatus,
      openDeals,
      wonDeals,
      pendingTasks,
      overdueTasks,
      representatives,
    ] = await Promise.all([
      this.prisma.lead.count({
        where: { ...leadWhere, archivedAt: null },
      }),

      this.prisma.lead.groupBy({
        by: ['status'],
        where: { ...leadWhere, archivedAt: null },
        _count: { _all: true },
      }),

      this.prisma.deal.findMany({
        where: {
          ...dealWhere,
          stage: { in: openStages },
        },
        select: { id: true, value: true },
      }),

      this.prisma.deal.findMany({
        where: {
          ...dealWhere,
          stage: DealStage.WON,
          updatedAt: {
            gte: startDate,
            lte: endDate,
          },
        },
        select: { id: true, value: true },
      }),

      this.prisma.task.count({
        where: {
          ...taskWhere,
          status: TaskStatus.PENDING,
        },
      }),

      this.prisma.task.count({
        where: {
          ...taskWhere,
          status: TaskStatus.PENDING,
          dueDate: { lt: now },
        },
      }),

      isAdmin
        ? this.prisma.user.findMany({
            where: {
              role: 'SALES_REP',
              isActive: true,
            },
            select: {
              id: true,
              name: true,
              _count: {
                select: {
                  assignedLeads: {
                    where: { archivedAt: null },
                  },
                  assignedDeals: true,
                  assignedTasks: {
                    where: { status: TaskStatus.PENDING },
                  },
                },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const pipelineValue = openDeals.reduce(
      (total, deal) => total + Number(deal.value),
      0,
    );

    const wonRevenue = wonDeals.reduce(
      (total, deal) => total + Number(deal.value),
      0,
    );

    const statusBreakdown = Object.values(LeadStatus).map((status) => ({
      status,
      count:
        leadsByStatus.find((item) => item.status === status)?._count._all ??
        0,
    }));

    return {
      dateRange: {
        from: startDate.toISOString(),
        to: endDate.toISOString(),
      },
      totalLeads,
      leadsByStatus: statusBreakdown,
      openDealCount: openDeals.length,
      pipelineValue,
      wonDealCount: wonDeals.length,
      wonRevenue,
      pendingTasks,
      overdueTasks,
      salesRepresentatives: representatives.map((rep) => ({
        id: rep.id,
        name: rep.name,
        totalLeads: rep._count.assignedLeads,
        totalDeals: rep._count.assignedDeals,
        pendingTasks: rep._count.assignedTasks,
      })),
    };
  }
}
