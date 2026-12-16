
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { LeadPriority, LeadSource, LeadStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    name: string;
    email?: string;
    phone?: string;
    companyName?: string;
    source: LeadSource;
    priority?: LeadPriority;
    notes?: string;
    assignedToId?: string;
  }, user: { sub: string; role: string }) {
    const assignedToId =
      user.role === 'ADMIN' ? data.assignedToId : user.sub;

    if (assignedToId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: assignedToId },
      });

      if (!assignee || !assignee.isActive || assignee.role !== 'SALES_REP') {
        throw new ForbiddenException('Invalid sales representative');
      }
    }

    return this.prisma.lead.create({
      data: {
        name: data.name.trim(),
        email: data.email?.trim().toLowerCase(),
        phone: data.phone?.trim(),
        companyName: data.companyName?.trim(),
        source: data.source,
        priority: data.priority ?? LeadPriority.MEDIUM,
        notes: data.notes?.trim(),
        assignedToId,
        createdById: user.sub,
      },
    });
  }

  async findAll(
    user: { sub: string; role: string },
    filters: {
      search?: string;
      status?: LeadStatus;
      source?: LeadSource;
      page?: number;
      limit?: number;
    },
  ) {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 10));

    const where: Prisma.LeadWhereInput = {
      archivedAt: null,
      ...(user.role === 'ADMIN' ? {} : { assignedToId: user.sub }),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.source ? { source: filters.source } : {}),
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: 'insensitive' } },
              { email: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        include: { company: true, assignedTo: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: string, user: { sub: string; role: string }) {
    const lead = await this.prisma.lead.findFirst({
      where: {
        id,
        archivedAt: null,
        ...(user.role === 'ADMIN' ? {} : { assignedToId: user.sub }),
      },
      include: {
        company: true,
        contact: true,
        assignedTo: true,
        deals: true,
        activities: true,
      },
    });

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    return lead;
  }

  async update(
    id: string,
    data: {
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
    user: { sub: string; role: string },
  ) {
    const existing = await this.findOne(id, user);

    if (user.role !== 'ADMIN' && data.assignedToId !== undefined) {
      throw new ForbiddenException('Only admin can reassign leads');
    }

    if (user.role === 'ADMIN' && data.assignedToId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: data.assignedToId },
      });

      if (!assignee || !assignee.isActive || assignee.role !== 'SALES_REP') {
        throw new ForbiddenException('Invalid sales representative');
      }
    }

    return this.prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...data,
        name: data.name?.trim(),
        email: data.email?.trim().toLowerCase(),
        phone: data.phone?.trim(),
        companyName: data.companyName?.trim(),
        notes: data.notes?.trim(),
      },
    });
  }

  async archive(id: string, user: { sub: string; role: string }) {
    const existing = await this.findOne(id, user);

    return this.prisma.lead.update({
      where: { id: existing.id },
      data: { archivedAt: new Date() },
    });
  }
}
