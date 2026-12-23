import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmFile, createFile } from '@repo/api-client';

import { uploadFile } from './hooks';

vi.mock('@repo/api-client', () => ({ confirmFile: vi.fn(), createFile: vi.fn() }));

const file = { name: 'a.txt', contentType: 'text/plain' } as const;
const headers = { 'Content-Type': 'text/plain', 'If-None-Match': '*' };
const fetchMock = vi.fn<() => Promise<Response>>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.mocked(createFile).mockResolvedValue({
    data: { id: 'f1', uploadUrl: 'https://store/f1', headers },
  } as never);
  vi.mocked(confirmFile).mockResolvedValue({ data: { id: 'f1' } } as never);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('uploadFile', () => {
  it('sends the bytes with exactly the signed headers, then confirms', async () => {
    fetchMock.mockResolvedValue(new Response());

    const record = await uploadFile({ ...file, source: new Blob(['hello']) });

    expect(createFile).toHaveBeenCalledWith({ body: { ...file, size: 5 }, throwOnError: true });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://store/f1',
      expect.objectContaining({ method: 'PUT', headers }),
    );
    expect(record.id).toBe('f1');
  });

  it('reads a local file uri before asking for the link', async () => {
    fetchMock.mockResolvedValueOnce(new Response('hello!')).mockResolvedValue(new Response());

    await uploadFile({ ...file, source: 'file:///a.txt' });

    expect(createFile).toHaveBeenCalledWith({ body: { ...file, size: 6 }, throwOnError: true });
  });

  it('does not confirm an upload the store refused', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));

    await expect(uploadFile({ ...file, source: new Blob(['hello']) })).rejects.toThrow('403');
    expect(confirmFile).not.toHaveBeenCalled();
  });
});
