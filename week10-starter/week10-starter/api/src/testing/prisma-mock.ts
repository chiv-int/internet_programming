import { vi, type Mock } from 'vitest';





type ModelMock = Record<
  | 'findUnique'
  | 'findUniqueOrThrow'
  | 'findMany'
  | 'create'
  | 'update'
  | 'updateMany'
  | 'delete'
  | 'count',
  Mock
>;

function model(): ModelMock {
  return {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  };
}

export function createPrismaMock() {
  const prisma = {
    event: model(),
    booking: model(),
    user: model(),


    $transaction: vi.fn(async (arg: unknown) =>
      typeof arg === 'function' ? arg(prisma) : Promise.all(arg as unknown[]),
    ),
  };
  return prisma;
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
