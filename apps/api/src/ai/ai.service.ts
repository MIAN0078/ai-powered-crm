
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService) {}

  private async generate(prompt: string, jsonMode = false): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'AI service is not configured. Add OPENAI_API_KEY to the backend environment.',
      );
    }

    try {
      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content:
                  'You are a careful CRM sales assistant. Use only the supplied CRM facts. Never invent customer details, commitments, or events.',
              },
              { role: 'user', content: prompt },
            ],
            temperature: 0.4,
            ...(jsonMode
              ? { response_format: { type: 'json_object' } }
              : {}),
          }),
          signal: AbortSignal.timeout(30000),
        },
      );

      if (!response.ok) {
        throw new Error(`AI provider returned status ${response.status}`);
      }

      const result = await response.json();
      const content = result.choices?.[0]?.message?.content;

      if (typeof content !== 'string' || !content.trim()) {
        throw new Error('AI provider returned an empty response');
      }

      return content.trim();
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new ServiceUnavailableException('AI request timed out. Please try again.');
      }

      if (
        error instanceof ServiceUnavailableException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new ServiceUnavailableException(
        'AI service is temporarily unavailable. Please try again.',
      );
    }
  }

  private async getLead(leadId: string, user: { sub: string; role: string }) {
    const lead = await this.prisma.lead.findFirst({
      where: {
        id: leadId,
        archivedAt: null,
        ...(user.role === 'ADMIN' ? {} : { assignedToId: user.sub }),
      },
      include: {
        company: true,
        contact: true,
        assignedTo: true,
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        deals: true,
      },
    });

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    return lead;
  }

  async summarizeLead(
    leadId: string,
    user: { sub: string; role: string },
  ) {
    const lead = await this.getLead(leadId, user);

    const prompt = `
Create a concise sales lead summary using only these CRM details.

Lead name: ${lead.name}
Email: ${lead.email || 'Not provided'}
Phone: ${lead.phone || 'Not provided'}
Company: ${lead.companyName || lead.company?.name || 'Not provided'}
Source: ${lead.source}
Status: ${lead.status}
Priority: ${lead.priority}
Notes: ${lead.notes || 'No notes provided'}
Recent activities: ${JSON.stringify(
      lead.activities.map((activity) => ({
        type: activity.type,
        content: activity.content,
      })),
    )}
Deals: ${JSON.stringify(
      lead.deals.map((deal) => ({
        title: deal.title,
        stage: deal.stage,
        value: deal.value.toString(),
      })),
    )}

Return:
1. A short factual summary.
2. Follow-up considerations based only on available facts.
3. Any important missing information.

Do not invent facts or present assumptions as facts.
`;

    const summary = await this.generate(prompt);

    return { leadId, summary };
  }

  async draftEmail(
    leadId: string,
    user: { sub: string; role: string },
  ) {
    const lead = await this.getLead(leadId, user);

    if (!lead.email) {
      throw new BadRequestException(
        'Lead email address is required to prepare a personalized draft.',
      );
    }

    const prompt = `
Prepare a professional, friendly sales follow-up email draft using only these CRM facts.

Lead name: ${lead.name}
Company: ${lead.companyName || lead.company?.name || 'Not provided'}
Status: ${lead.status}
Source: ${lead.source}
Notes: ${lead.notes || 'No notes provided'}
Recent activities: ${JSON.stringify(
      lead.activities.map((activity) => activity.content),
    )}

Return valid JSON with exactly these fields:
{
  "subject": "Email subject",
  "body": "Email body"
}

Do not invent previous conversations, promises, discounts, or product details.
Do not send the email. This is only an editable draft.
`;

    const result = await this.generate(prompt, true);

    try {
      const draft = JSON.parse(result);

      if (
        typeof draft.subject !== 'string' ||
        typeof draft.body !== 'string' ||
        !draft.subject.trim() ||
        !draft.body.trim()
      ) {
        throw new Error('Invalid email draft');
      }

      return {
        leadId,
        recipient: lead.email,
        subject: draft.subject,
        body: draft.body,
      };
    } catch {
      throw new InternalServerErrorException(
        'AI returned an invalid email draft. Please try again.',
      );
    }
  }
}
