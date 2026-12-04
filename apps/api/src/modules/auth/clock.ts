import { Injectable } from '@nestjs/common';

/**
 * The time auth decisions use. Every expiry is compared with this clock in application code and
 * passed into queries, never with the database's now(), so tests can move time with fake timers.
 */
export abstract class Clock {
  abstract now(): Date;
}

@Injectable()
export class SystemClock extends Clock {
  now(): Date {
    return new Date(Date.now());
  }
}

export const addSeconds = (date: Date, seconds: number): Date =>
  new Date(date.getTime() + seconds * 1000);

/** Whole seconds from `now` until `later`, never below 1 (for Retry-After). */
export const secondsUntil = (later: Date, now: Date): number =>
  Math.max(1, Math.ceil((later.getTime() - now.getTime()) / 1000));
