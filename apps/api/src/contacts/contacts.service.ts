
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: {
      name: string;
      email?: string;
      phone?: string;
      companyId?: string;
    },
    user: { role: string },
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admin can create contacts');
    }

    if (data.companyId) {
      const company = await this.prisma.company.findUnique({
        where: { id: data.companyId },
      });

      if (!company) {
        throw new NotFoundException('Company not found');
      }
    }

    return this.prisma.contact.create({
      data: {
        name: data.name.trim(),
        email: data.email?.trim().toLowerCase(),
        phone: data.phone?.trim(),
        companyId: data.companyId,
      },
      include: { company: true },
    });
  }

  async findAll() {
    return this.prisma.contact.findMany({
      include: {
        company: true,
        _count: {
          select: { leads: true, deals: true, tasks: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id },
      include: {
        company: true,
        leads: true,
        deals: true,
        tasks: true,
        activities: true,
      },
    });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  async update(
    id: string,
    data: {
      name?: string;
      email?: string;
      phone?: string;
      companyId?: string | null;
    },
    user: { role: string },
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admin can update contacts');
    }

    await this.findOne(id);

    if (data.companyId) {
      const company = await this.prisma.company.findUnique({
        where: { id: data.companyId },
      });

      if (!company) {
        throw new NotFoundException('Company not found');
      }
    }

    return this.prisma.contact.update({
      where: { id },
      data: {
        name: data.name?.trim(),
        email: data.email?.trim().toLowerCase(),
        phone: data.phone?.trim(),
        companyId: data.companyId,
      },
      include: { company: true },
    });
  }
}
