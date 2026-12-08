import { File } from 'expo-file-system';

function isDeletableLocalUri(uri: string): boolean {
  return uri.startsWith('file://');
}

export async function deleteLocalPhoto(uri: string): Promise<void> {
  if (!isDeletableLocalUri(uri)) return;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
      if (!new File(uri).exists) return;
    } catch {
      // Retry transient filesystem failures without logging sensitive paths.
    }
    await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1)));
  }
  throw new Error('Could not confirm removal of a temporary photo. Please retry.');
}

export async function deleteLocalPhotos(uris: readonly string[]): Promise<void> {
  await Promise.all(uris.map(deleteLocalPhoto));
}
