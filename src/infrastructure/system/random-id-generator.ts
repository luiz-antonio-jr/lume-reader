import type { IdGeneratorPort } from '@/domain/ports/id-generator';

export class RandomIdGenerator implements IdGeneratorPort {
  nextId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).slice(2, 10);
    return `${timestamp}-${random}`;
  }
}
