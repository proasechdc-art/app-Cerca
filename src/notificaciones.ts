import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase as sb } from './supabase';

// Con la app abierta también se muestra el aviso y SUENA (antes quedaba en silencio si la app estaba abierta).
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

// Pide permiso de notificaciones y guarda el "token" de este teléfono en Supabase para poder avisarle.
export async function registrarPush() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('pedidos', {
        name: 'Pedidos',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 300, 150, 300],
        sound: 'default',
      });
      // Canal para avisos que no se deben perder: pedido nuevo del comercio y domicilio listo para el repartidor.
      await Notifications.setNotificationChannelAsync('ofertas', {
        name: 'Pedidos nuevos y domicilios por aceptar',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 500, 250, 500, 250, 500],
        sound: 'alerta.wav',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = (Constants as any)?.expoConfig?.extra?.eas?.projectId ?? (Constants as any)?.easConfig?.projectId;
    if (!projectId) return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await sb.rpc('register_push_token', { p_token: token });
  } catch {}
}
