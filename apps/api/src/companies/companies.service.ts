
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: { name: string; website?: string; industry?: string },
    user: { role: string },
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admin can create companies');
    }

    return this.prisma.company.create({
      data: {
        name: data.name.trim(),
        website: data.website?.trim(),
        industry: data.industry?.trim(),
      },
    });
  }

  async findAll() {
    return this.prisma.company.findMany({
      include: {
        _count: {
          select: { contacts: true, leads: true, deals: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id },
      include: {
        contacts: true,
        leads: true,
        deals: true,
      },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return company;
  }

  async update(
    id: string,
    data: { name?: string; website?: string; industry?: string },
    user: { role: string },
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admin can update companies');
    }

    await this.findOne(id);

    return this.prisma.company.update({
      where: { id },
      data: {
        name: data.name?.trim(),
        website: data.website?.trim(),
        industry: data.industry?.trim(),
      },
    });
  }
}
