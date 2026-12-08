import { describe, expect, it } from 'vitest';
import { ApiError, searchParams } from '../src/lib/api-client';

describe('Admin API Client & Query Serialization', () => {
  it('serializes query parameters excluding empty, null and undefined values', () => {
    const filters = {
      q: 'cotton',
      status: 'Approved',
      empty: '',
      nullVal: null,
      undefVal: undefined,
      limit: 50,
      tags: ['urgent', 'festive'],
    };

    const query = searchParams(filters);
    expect(query).toBe('?q=cotton&status=Approved&limit=50&tags=urgent%2Cfestive');
  });

  it('returns empty string when no valid parameters exist', () => {
    expect(searchParams({})).toBe('');
    expect(searchParams({ a: '', b: null, c: undefined })).toBe('');
  });

  it('correctly maps RFC 7807 problem details to field errors', () => {
    const problem = {
      type: 'validation_error',
      title: 'Validation Error',
      status: 400,
      detail: 'Invalid input fields',
      errors: [
        { path: 'collectorNo', message: 'Collector number is required' },
        { path: 'qualities.0.pieces', message: 'Pieces cannot be empty' },
      ],
    };

    const error = new ApiError(400, problem);
    expect(error.status).toBe(400);
    expect(error.message).toBe('Invalid input fields');
    expect(error.unanswered).toBe(false);
    expect(error.fieldErrors).toEqual({
      collectorNo: 'Collector number is required',
      'qualities.0.pieces': 'Pieces cannot be empty',
    });
  });

  it('identifies network failures / timeouts as unanswered errors', () => {
    const error = new ApiError(0, null, 'No answer from server');
    expect(error.status).toBe(0);
    expect(error.unanswered).toBe(true);
  });
});

