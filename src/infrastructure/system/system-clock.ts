import type { ClockPort } from '@/domain/ports/clock';

export class SystemClock implements ClockPort {
  now(): number {
    return Date.now();
  }
}
