import { Injectable } from '@nestjs/common';
import { hash, type Options, verify } from '@node-rs/argon2';

/**
 * argon2id with OWASP's minimum parameters: 19 MiB, 2 passes, 1 lane. argon2id is the library's
 * default algorithm (its enum is a const enum this build can't import), and a test checks every
 * hash starts with `$argon2id$`.
 */
export const ARGON2_OPTIONS = {
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const satisfies Options;

/** Hashes and checks passwords. Never logs or returns a password or a hash. */
@Injectable()
export class PasswordHasher {
  private dummyHash: Promise<string> | undefined;

  hash(password: string): Promise<string> {
    return hash(password, ARGON2_OPTIONS);
  }

  /** False for a wrong password and for a stored value that isn't a valid hash. */
  async verify(storedHash: string, password: string): Promise<boolean> {
    try {
      return await verify(storedHash, password);
    } catch {
      return false;
    }
  }

  /**
   * Does the same work as a real check, for an email with no account or no password, so the
   * answer takes as long either way and doesn't reveal which emails have accounts.
   */
  async verifyAgainstDummy(password: string): Promise<void> {
    this.dummyHash ??= this.hash('not-a-real-password-just-for-timing');
    await this.verify(await this.dummyHash, password);
  }
}
