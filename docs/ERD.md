# AI-Powered CRM Database ERD

## Database Overview

Database: PostgreSQL
ORM: Prisma

The database contains eight main entities.

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Lead : creates
    User o|--o{ Lead : assigned_to
    User ||--o{ Deal : creates
    User o|--o{ Deal : assigned_to
    User ||--o{ Task : creates
    User ||--o{ Task : assigned_to
    User ||--o{ Activity : creates
    User ||--o{ DealStageHistory : changes

    Company o|--o{ Contact : has
    Company o|--o{ Lead : associated_with
    Company o|--o{ Deal : associated_with

    Contact o|--o{ Lead : associated_with
    Contact o|--o{ Deal : associated_with
    Contact o|--o{ Task : related_to
    Contact o|--o{ Activity : related_to

    Lead o|--o{ Deal : generates
    Lead o|--o{ Task : has
    Lead o|--o{ Activity : has

    Deal ||--o{ DealStageHistory : tracks
    Deal o|--o{ Task : has
    Deal o|--o{ Activity : has

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        UserRole role
        boolean isActive
    }

    Company {
        string id PK
        string name
        string website
        string industry
    }

    Contact {
        string id PK
        string companyId FK
        string name
        string email
        string phone
    }

    Lead {
        string id PK
        string name
        string email
        string companyId FK
        string contactId FK
        string assignedToId FK
        string createdById FK
        LeadStatus status
        LeadPriority priority
        LeadSource source
    }

    Deal {
        string id PK
        string title
        decimal value
        DealStage stage
        string leadId FK
        string companyId FK
        string contactId FK
        string assignedToId FK
        string createdById FK
    }

    DealStageHistory {
        string id PK
        string dealId FK
        DealStage fromStage
        DealStage toStage
        string changedById FK
        datetime changedAt
    }

    Task {
        string id PK
        string title
        datetime dueDate
        TaskStatus status
        string assignedToId FK
        string createdById FK
        string leadId FK
        string contactId FK
        string dealId FK
        string automationKey UK
    }

    Activity {
        string id PK
        ActivityType type
        string content
        string leadId FK
        string dealId FK
        string contactId FK
        string createdById FK
    }

## Entity Descriptions

- User: Admin and Sales Representative accounts.
- Company: Organizations associated with CRM records.
- Contact: People associated with companies.
- Lead: Potential customers and their sales information.
- Deal: Sales opportunities and pipeline values.
- DealStageHistory: Records deal stage changes.
- Task: Follow-up tasks assigned to users.
- Activity: Notes, calls, emails, and meetings.

## Database Constraints

- User email is unique.
- Task automationKey is unique when provided.
- Foreign keys maintain relationships between records.
- Deal value uses Decimal(12,2).
- Indexes support filtering and relationship lookups.

## Automation

When a lead becomes QUALIFIED, the system creates a follow-up task. A unique automationKey prevents duplicate automated tasks.
