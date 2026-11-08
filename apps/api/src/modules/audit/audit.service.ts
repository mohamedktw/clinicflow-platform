import type { Prisma } from '@prisma/client';

export interface AuditInput {
  actorId?: string;
  entityType: string;
  entityId: string;
  action: string;
  metadata: Prisma.InputJsonValue;
  requestId?: string;
}

export async function writeAudit(tx: Prisma.TransactionClient, input: AuditInput): Promise<void> {
  await tx.auditEvent.create({ data: {
    actorId: input.actorId,
    entityType: input.entityType,
    entityId: input.entityId,
    action: input.action,
    metadata: input.metadata,
    requestId: input.requestId,
  } });
}
