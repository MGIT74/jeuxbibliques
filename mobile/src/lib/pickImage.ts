import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

/**
 * Choisit une photo, la redimensionne et la compresse avant envoi
 * (une photo de 5 Mo devient ~150-300 Ko), puis renvoie une data URI base64.
 * Renvoie null si l'utilisateur annule. Lance une erreur si l'accès est refusé.
 */
export async function pickImage({ maxWidth = 1600, quality = 0.8 }: { maxWidth?: number; quality?: number } = {}): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error("Autorise l'accès à tes photos dans les réglages du téléphone.");
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  const actions = asset.width > maxWidth ? [{ resize: { width: maxWidth } }] : [];
  const out = await manipulateAsync(asset.uri, actions, { compress: quality, format: SaveFormat.JPEG, base64: true });
  return `data:image/jpeg;base64,${out.base64}`;
}
