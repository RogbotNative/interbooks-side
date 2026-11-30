import {
  type AddedCopies,
  AddedCopiesSchema,
  AddCopiesSchema,
  type CatalogueImport,
  CatalogueImportCreateSchema,
  type CatalogueImportPage,
  CatalogueImportPageSchema,
  CatalogueImportSchema,
  type Category,
  CategoryInputSchema,
  type CategoryList,
  CategoryListSchema,
  CategorySchema,
  type Copy,
  type CopyDetail,
  CopyDetailSchema,
  type CopyPage,
  CopyPageSchema,
  CopySchema,
  CopyStatusChangeSchema,
  CopyUpdateSchema,
  ListCopiesQuerySchema,
  ListImportsQuerySchema,
  ListTitlesQuerySchema,
  type Tag,
  TagInputSchema,
  type TagList,
  TagListSchema,
  TagSchema,
  type Title,
  TitleCreateSchema,
  type TitlePage,
  TitlePageSchema,
  TitleSchema,
  TitleUpdateSchema,
  type UploadTicket,
  UploadRequestSchema,
  UploadTicketSchema,
} from '@bookz/schemas';
import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  ADMIN_STAFF,
  ApiCsvResponse,
  ApiErrors,
  ApiRoles,
  IdParam,
  notImplemented,
} from '../../common/route.contract';

class ListTitlesQueryDto extends createZodDto(ListTitlesQuerySchema) {}
class TitleCreateDto extends createZodDto(TitleCreateSchema) {}
class TitleUpdateDto extends createZodDto(TitleUpdateSchema) {}
class TitleDto extends createZodDto(TitleSchema, { codec: true }) {}
class TitlePageDto extends createZodDto(TitlePageSchema, { codec: true }) {}
class ListCopiesQueryDto extends createZodDto(ListCopiesQuerySchema) {}
class AddCopiesDto extends createZodDto(AddCopiesSchema) {}
class AddedCopiesDto extends createZodDto(AddedCopiesSchema, { codec: true }) {}
class CopyUpdateDto extends createZodDto(CopyUpdateSchema) {}
class CopyStatusChangeDto extends createZodDto(CopyStatusChangeSchema) {}
class CopyDto extends createZodDto(CopySchema, { codec: true }) {}
class CopyDetailDto extends createZodDto(CopyDetailSchema, { codec: true }) {}
class CopyPageDto extends createZodDto(CopyPageSchema, { codec: true }) {}
class CategoryInputDto extends createZodDto(CategoryInputSchema) {}
class CategoryDto extends createZodDto(CategorySchema, { codec: true }) {}
class CategoryListDto extends createZodDto(CategoryListSchema, { codec: true }) {}
class TagInputDto extends createZodDto(TagInputSchema) {}
class TagDto extends createZodDto(TagSchema, { codec: true }) {}
class TagListDto extends createZodDto(TagListSchema, { codec: true }) {}
class ListImportsQueryDto extends createZodDto(ListImportsQuerySchema) {}
class CatalogueImportCreateDto extends createZodDto(CatalogueImportCreateSchema) {}
class CatalogueImportDto extends createZodDto(CatalogueImportSchema, { codec: true }) {}
class CatalogueImportPageDto extends createZodDto(CatalogueImportPageSchema, { codec: true }) {}
class UploadRequestDto extends createZodDto(UploadRequestSchema) {}
class UploadTicketDto extends createZodDto(UploadTicketSchema, { codec: true }) {}

/** Titles, copies, categories and tags (BKZ-12). Super Admin and Staff. */
@ApiTags('catalogue')
@Controller('admin')
export class CatalogueContract {
  @Get('titles')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Search and filter titles, with copy counts per status' })
  @ZodResponse({ status: 200, description: 'One page of titles', type: TitlePageDto })
  @ApiErrors(400)
  listTitles(@Query() _query: ListTitlesQueryDto): TitlePage {
    return notImplemented('BKZ-12');
  }

  @Post('titles')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Add a title (copies are added separately)' })
  @ZodResponse({ status: 201, description: 'The new title', type: TitleDto })
  @ApiErrors(400, 409)
  createTitle(@Body() _body: TitleCreateDto): Title {
    return notImplemented('BKZ-12');
  }

  @Get('titles/:titleId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One title with images, tags and copy counts' })
  @ZodResponse({ status: 200, description: 'The title', type: TitleDto })
  @ApiErrors(400, 404)
  getTitle(@IdParam('titleId') _titleId: string): Title {
    return notImplemented('BKZ-12');
  }

  @Patch('titles/:titleId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Change a title; fields left out stay as they are' })
  @ZodResponse({ status: 200, description: 'The updated title', type: TitleDto })
  @ApiErrors(400, 404, 409)
  updateTitle(@IdParam('titleId') _titleId: string, @Body() _body: TitleUpdateDto): Title {
    return notImplemented('BKZ-12');
  }

  @Post('titles/:titleId/archive')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Hide a title from subscribers (refused while copies are out)' })
  @ZodResponse({ status: 200, description: 'The archived title', type: TitleDto })
  @ApiErrors(404, 409)
  archiveTitle(@IdParam('titleId') _titleId: string): Title {
    return notImplemented('BKZ-12');
  }

  @Post('titles/:titleId/restore')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Show an archived title to subscribers again' })
  @ZodResponse({ status: 200, description: 'The restored title', type: TitleDto })
  @ApiErrors(404, 409)
  restoreTitle(@IdParam('titleId') _titleId: string): Title {
    return notImplemented('BKZ-12');
  }

  @Post('titles/:titleId/copies')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Add copies of a title; each gets the next BKZ code' })
  @ZodResponse({ status: 201, description: 'The new copies', type: AddedCopiesDto })
  @ApiErrors(400, 404, 409)
  addCopies(@IdParam('titleId') _titleId: string, @Body() _body: AddCopiesDto): AddedCopies {
    return notImplemented('BKZ-12');
  }

  @Get('copies')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Search and filter copies by code, title, status or condition' })
  @ZodResponse({ status: 200, description: 'One page of copies', type: CopyPageDto })
  @ApiErrors(400)
  listCopies(@Query() _query: ListCopiesQueryDto): CopyPage {
    return notImplemented('BKZ-12');
  }

  @Get('copies/:copyId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One copy with its status history' })
  @ZodResponse({ status: 200, description: 'The copy', type: CopyDetailDto })
  @ApiErrors(400, 404)
  getCopy(@IdParam('copyId') _copyId: string): CopyDetail {
    return notImplemented('BKZ-12');
  }

  @Patch('copies/:copyId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Change a copy’s condition or notes (never its status)' })
  @ZodResponse({ status: 200, description: 'The updated copy', type: CopyDto })
  @ApiErrors(400, 404)
  updateCopy(@IdParam('copyId') _copyId: string, @Body() _body: CopyUpdateDto): Copy {
    return notImplemented('BKZ-12');
  }

  @Post('copies/:copyId/status')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({
    summary: 'Repair, retire or write off a copy, with a note (ILLEGAL_TRANSITION otherwise)',
  })
  @ZodResponse({ status: 200, description: 'The copy in its new status', type: CopyDto })
  @ApiErrors(400, 404, 409)
  changeCopyStatus(
    @IdParam('copyId') _copyId: string,
    @Body() _body: CopyStatusChangeDto,
  ): Copy {
    return notImplemented('BKZ-12');
  }

  @Get('categories')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Every category, with how many titles use it' })
  @ZodResponse({ status: 200, description: 'All categories', type: CategoryListDto })
  listCategories(): CategoryList {
    return notImplemented('BKZ-12');
  }

  @Post('categories')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Add a category' })
  @ZodResponse({ status: 201, description: 'The new category', type: CategoryDto })
  @ApiErrors(400, 409)
  createCategory(@Body() _body: CategoryInputDto): Category {
    return notImplemented('BKZ-12');
  }

  @Patch('categories/:categoryId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Rename a category' })
  @ZodResponse({ status: 200, description: 'The renamed category', type: CategoryDto })
  @ApiErrors(400, 404, 409)
  updateCategory(
    @IdParam('categoryId') _categoryId: string,
    @Body() _body: CategoryInputDto,
  ): Category {
    return notImplemented('BKZ-12');
  }

  @Delete('categories/:categoryId')
  @HttpCode(204)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Delete a category no title uses (CONFLICT otherwise)' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiErrors(404, 409)
  deleteCategory(@IdParam('categoryId') _categoryId: string): void {
    return notImplemented('BKZ-12');
  }

  @Get('tags')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Every tag, with how many titles use it' })
  @ZodResponse({ status: 200, description: 'All tags', type: TagListDto })
  listTags(): TagList {
    return notImplemented('BKZ-12');
  }

  @Post('tags')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Add a tag' })
  @ZodResponse({ status: 201, description: 'The new tag', type: TagDto })
  @ApiErrors(400, 409)
  createTag(@Body() _body: TagInputDto): Tag {
    return notImplemented('BKZ-12');
  }

  @Delete('tags/:tagId')
  @HttpCode(204)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Delete a tag (it is removed from every title)' })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiErrors(404)
  deleteTag(@IdParam('tagId') _tagId: string): void {
    return notImplemented('BKZ-12');
  }
}

/** CSV catalogue import (BKZ-13). Super Admin and Staff. */
@ApiTags('catalogue-imports')
@Controller('admin/catalogue-imports')
export class CatalogueImportsContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Recent imports, newest first' })
  @ZodResponse({ status: 200, description: 'One page of imports', type: CatalogueImportPageDto })
  @ApiErrors(400)
  listCatalogueImports(@Query() _query: ListImportsQueryDto): CatalogueImportPage {
    return notImplemented('BKZ-13');
  }

  @Get('template')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'The CSV template with its header row' })
  @ApiCsvResponse('The template')
  downloadImportTemplate(): string {
    return notImplemented('BKZ-13');
  }

  @Post()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Start a dry run of an uploaded CSV (nothing is saved yet)' })
  @ZodResponse({ status: 201, description: 'The import, validating', type: CatalogueImportDto })
  @ApiErrors(400)
  createCatalogueImport(@Body() _body: CatalogueImportCreateDto): CatalogueImport {
    return notImplemented('BKZ-13');
  }

  @Get(':importId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'The dry-run result, with every row error' })
  @ZodResponse({ status: 200, description: 'The import', type: CatalogueImportDto })
  @ApiErrors(400, 404)
  getCatalogueImport(@IdParam('importId') _importId: string): CatalogueImport {
    return notImplemented('BKZ-13');
  }

  @Post(':importId/commit')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Save the valid rows (idempotent: a second commit changes nothing)' })
  @ZodResponse({ status: 200, description: 'The import, committing', type: CatalogueImportDto })
  @ApiErrors(404, 409)
  commitCatalogueImport(@IdParam('importId') _importId: string): CatalogueImport {
    return notImplemented('BKZ-13');
  }
}

/** Signed upload URLs (BKZ-12, DECISION-14). Super Admin and Staff. */
@ApiTags('uploads')
@Controller('admin/uploads')
export class UploadsContract {
  @Post()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Get a signed URL to PUT one file to (valid 10 minutes)' })
  @ZodResponse({ status: 201, description: 'Where to upload', type: UploadTicketDto })
  @ApiErrors(400)
  createUpload(@Body() _body: UploadRequestDto): UploadTicket {
    return notImplemented('BKZ-12');
  }
}
