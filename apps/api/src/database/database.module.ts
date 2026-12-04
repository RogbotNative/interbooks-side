import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** Makes PrismaService available to every module's repositories. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
