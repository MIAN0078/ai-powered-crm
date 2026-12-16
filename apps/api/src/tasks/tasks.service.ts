
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TaskStatus } from '@prisma/client';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: {
      title: string;
      description?: string;
      dueDate?: string;
      assignedToId?: string;
      leadId?: string;
      contactId?: string;
      dealId?: string;
    },
    user: { sub: string; role: string },
  ) {
    if (!data.title?.trim()) {
      throw new BadRequestException('Task title is required');
    }

    if (!data.leadId && !data.contactId && !data.dealId) {
      throw new BadRequestException(
        'Task must be linked to a lead, contact, or deal',
      );
    }

    const assignedToId =
      user.role === 'ADMIN'
        ? data.assignedToId || user.sub
        : user.sub;

    if (user.role === 'ADMIN' && data.assignedToId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: assignedToId },
      });

      if (!assignee || !assignee.isActive) {
        throw new BadRequestException('Invalid task assignee');
      }
    }

    if (data.dueDate && Number.isNaN(Date.parse(data.dueDate))) {
      throw new BadRequestException('Invalid due date');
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

    if (data.contactId) {
      const contact = await this.prisma.contact.findUnique({
        where: { id: data.contactId },
      });

      if (!contact) throw new NotFoundException('Contact not found');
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

    return this.prisma.task.create({
      data: {
        title: data.title.trim(),
        description: data.description?.trim(),
        dueDate: data.dueDate ? new Date(data.dueDate) : new Date(),
        assignedToId,
        createdById: user.sub,
        leadId: data.leadId,
        contactId: data.contactId,
        dealId: data.dealId,
      },
      include: {
        assignedTo: true,
        lead: true,
        contact: true,
        deal: true,
      },
    });
  }

  async findAll(user: { sub: string; role: string }) {
    return this.prisma.task.findMany({
      where:
        user.role === 'ADMIN'
          ? {}
          : { assignedToId: user.sub },
      include: {
        assignedTo: true,
        lead: true,
        contact: true,
        deal: true,
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  async updateStatus(
    id: string,
    status: TaskStatus,
    user: { sub: string; role: string },
  ) {
    if (!Object.values(TaskStatus).includes(status)) {
      throw new BadRequestException('Invalid task status');
    }

    const task = await this.prisma.task.findFirst({
      where: {
        id,
        ...(user.role === 'ADMIN' ? {} : { assignedToId: user.sub }),
      },
    });

    if (!task) throw new NotFoundException('Task not found');

    return this.prisma.task.update({
      where: { id },
      data: { status },
    });
  }
}
