import { describe, expect, it, vi } from 'vitest';

import { createQueryClient } from './query-client';

/** Runs a mutation that the network fails, and gives what the user was told. */
async function reported(meta?: { silent?: boolean }) {
  const onError = vi.fn<(message: string) => void>();
  const client = createQueryClient({ onError });
  const mutation = client.getMutationCache().build(client, {
    meta,
    mutationFn: (_input: null) =>
      Promise.reject(Object.assign(new Error('down'), { isAxiosError: true })),
  });
  await mutation.execute(null).catch(() => null);
  return onError.mock.calls;
}

describe('createQueryClient', () => {
  it('reports a failed action in words the user can read', async () => {
    expect(await reported()).toEqual([['Cannot reach the server. Check your connection.']]);
  });

  it('leaves a silent mutation to its caller', async () => {
    expect(await reported({ silent: true })).toEqual([]);
  });
});
