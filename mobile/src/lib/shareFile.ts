import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

/** Crée un fichier texte (ex. CSV) et ouvre le menu de partage du téléphone. */
export async function shareTextFile(name: string, content: string, mimeType = 'text/csv') {
  try {
    const file = new File(Paths.cache, name);
    if (file.exists) file.delete();
    file.create();
    file.write(content);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name, UTI: 'public.comma-separated-values-text' });
      return;
    }
  } catch { /* repli ci-dessous */ }
  await Share.share({ message: content, title: name });
}
