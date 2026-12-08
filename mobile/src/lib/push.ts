import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { api } from './api';

// Affiche les notifications même quand l'app est ouverte
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let cachedToken: string | null = null;

/**
 * Demande l'autorisation, récupère le jeton push du téléphone et l'envoie au
 * serveur (rattaché au compte si l'utilisateur est connecté).
 * Ne lance jamais d'erreur : sans autorisation ou sur simulateur, on ignore.
 */
export async function registerForPush(): Promise<void> {
  try {
    if (!Device.isDevice) return; // les simulateurs ne reçoivent pas de push

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Notifications',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: '#D4A537',
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return;

    if (!cachedToken) {
      const projectId =
        (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ?? Constants.easConfig?.projectId;
      if (!projectId) {
        console.warn('Push : projectId EAS manquant. Lance "eas init" dans le dossier mobile.');
        return;
      }
      cachedToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    }

    await api.post('/push-tokens', { token: cachedToken, platform: Platform.OS });
  } catch (e) {
    console.warn('Push : enregistrement impossible', (e as Error).message);
  }
}
