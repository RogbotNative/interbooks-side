import { ApiError } from '@bookz/api-client';
import { describe, expect, it } from 'vitest';
import { apiErrorMessage, apiFieldErrors, isForbidden, isNotFound } from '../apiErrors';

const fields = ['name', 'authors', 'isbn13'] as const;

describe('API errors on the inventory screens', () => {
  it('tells a 403 apart and says the role can’t do it', () => {
    const error = new ApiError(403, 'FORBIDDEN', 'Your role can’t do this.');
    expect(isForbidden(error)).toBe(true);
    expect(apiErrorMessage(error)).toBe(
      'Your role can’t do this. Ask a Super Admin if you need it.',
    );
  });

  it('treats a 404 or a malformed id as "not found", nothing else', () => {
    expect(isNotFound(new ApiError(404, 'NOT_FOUND', 'No such title.'))).toBe(true);
    expect(isNotFound(new ApiError(400, 'VALIDATION_FAILED', 'Bad id'))).toBe(true);
    expect(isNotFound(new ApiError(409, 'CONFLICT', 'Busy'))).toBe(false);
    expect(isNotFound(new Error('boom'))).toBe(false);
  });

  it('says when the server can’t be reached', () => {
    expect(apiErrorMessage(new ApiError(0, 'NETWORK', 'down'))).toMatch(
      /Couldn’t reach the server/,
    );
    expect(apiErrorMessage(new Error('boom'))).toBe('Something went wrong. Try again.');
  });

  it('explains archive refusals in plain words', () => {
    expect(apiErrorMessage(new ApiError(409, 'TITLE_HAS_COPIES_OUT', 'Copies are out.'))).toMatch(
      /still reserved, out with subscribers or being inspected/,
    );
  });

  it('passes on the server’s own message for conflicts', () => {
    expect(apiErrorMessage(new ApiError(409, 'CONFLICT', 'A tag with this name exists.'))).toBe(
      'A tag with this name exists.',
    );
  });

  it('maps the API’s validation issues to known fields only', () => {
    const error = new ApiError(400, 'VALIDATION_FAILED', 'Some fields are not valid.', {
      issues: [
        { path: 'name', message: 'Too long' },
        { path: 'authors.1', message: 'Too long' },
        { path: 'images.0.fileKey', message: 'Bad key' },
        { path: 'name', message: 'Second problem' },
        'not an issue',
      ],
    });
    expect(apiFieldErrors(error, fields)).toEqual({ name: 'Too long', authors: 'Too long' });
  });

  it('puts a duplicate ISBN on the ISBN field', () => {
    const error = new ApiError(409, 'DUPLICATE_ISBN', 'Exists');
    expect(apiFieldErrors(error, fields)).toEqual({
      isbn13: 'A title with this ISBN and edition already exists.',
    });
  });

  it('maps nothing for other errors', () => {
    expect(apiFieldErrors(new ApiError(500, 'INTERNAL', 'Oops'), fields)).toEqual({});
    expect(apiFieldErrors(new Error('boom'), fields)).toEqual({});
  });
});
