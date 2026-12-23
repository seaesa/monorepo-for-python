import { useMutation } from '@tanstack/react-query';

import { confirmFile, createFile, type FileCreate, type FileRead } from '@repo/api-client';

import { UPLOAD_TIMEOUT_MS } from '#/config';

export interface FileToUpload extends Omit<FileCreate, 'size'> {
  /** The bytes, or a local file uri (React Native camera, picker) that is read first. */
  source: Blob | string;
}

/** Ask for a link, PUT the bytes straight to storage, confirm. Keep the `id` of the result. */
export async function uploadFile({ source, ...target }: FileToUpload): Promise<FileRead> {
  // oxlint-disable-next-line no-restricted-globals -- reads a file on the device, not our API
  const body = typeof source === 'string' ? await (await fetch(source)).blob() : source;
  const { data: upload } = await createFile({
    body: { ...target, size: body.size },
    throwOnError: true,
  });
  // The link is not our API: a plain fetch with exactly the signed headers and no token.
  // oxlint-disable-next-line no-restricted-globals -- see above: the store, not our API
  const put = await fetch(upload.uploadUrl, {
    method: 'PUT',
    headers: upload.headers,
    body,
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
  });
  if (!put.ok) throw new Error(`upload failed: ${put.status}`);
  const { data } = await confirmFile({ path: { fileId: upload.id }, throwOnError: true });
  return data;
}

export function useUploadFile() {
  return useMutation({ mutationFn: uploadFile });
}
