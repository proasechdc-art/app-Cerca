import React, { useEffect } from 'react';
import { View, Text, Modal, Vibration, TouchableOpacity as T } from 'react-native';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { G, O, money } from './ui';

// Alarma de domicilio nuevo: suena y vibra sin parar hasta que el repartidor acepta o rechaza.
// Se cierra sola si el pedido deja de estar disponible (otro repartidor lo tomó).
export function AlarmaOferta({ oferta, km, onAceptar, onRechazar }: { oferta: any | null; km?: number | null; onAceptar: () => void; onRechazar: () => void }) {
  const player = useAudioPlayer(require('../assets/alerta.wav'));
  const visible = !!oferta;
  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);
  useEffect(() => {
    if (!visible) return;
    try { player.loop = true; player.volume = 1; player.seekTo(0); player.play(); } catch {}
    Vibration.vibrate([0, 600, 300, 600], true);
    return () => { try { player.pause(); } catch {} Vibration.cancel(); };
  }, [visible, player]);
  if (!oferta) return null;
  const o = oferta;
  const comision = o.courier_commission_amount || 0;
  return (
    <Modal visible animationType="fade" onRequestClose={onRechazar}>
      <View style={{ flex: 1, backgroundColor: '#141E28', padding: 22, justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center' }}>NUEVO DOMICILIO</Text>
        <View style={{ alignSelf: 'center', width: 96, height: 96, borderRadius: 48, backgroundColor: O, alignItems: 'center', justifyContent: 'center', marginVertical: 18 }}>
          <Text style={{ color: '#fff', fontSize: 54, fontWeight: '900' }}>!</Text>
        </View>
        <View style={{ backgroundColor: '#22303E', borderRadius: 14, padding: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: '#AAB9C6' }}>Ganas</Text>
            <Text style={{ color: G, fontSize: 30, fontWeight: '900' }}>{money(o.courier_earnings || 0)}</Text>
          </View>
          {!!comision && <Text style={{ color: '#AAB9C6', fontSize: 12 }}>Domicilio {money(o.delivery_fee || 0)} − comisión Cerquita {money(comision)}</Text>}
          <Text style={{ color: '#fff', marginTop: 12, fontSize: 15 }}>Recoger: {o.stores?.name}</Text>
          <Text style={{ color: '#fff', marginTop: 4, fontSize: 15 }}>Entregar: {o.barrio || o.address}</Text>
          {km != null && <Text style={{ color: '#fff', marginTop: 4, fontSize: 15 }}>Distancia al comercio: {km.toFixed(1).replace('.', ',')} km</Text>}
          {o.payment_method === 'cash' && <Text style={{ color: O, marginTop: 8, fontWeight: '800', fontSize: 15 }}>Pago en efectivo {money(o.total)}</Text>}
        </View>
        <T onPress={onAceptar} style={{ backgroundColor: G, borderRadius: 14, padding: 18, marginTop: 22, alignItems: 'center' }}><Text style={{ color: '#fff', fontSize: 20, fontWeight: '900' }}>ACEPTAR</Text></T>
        <T onPress={onRechazar} style={{ backgroundColor: '#D24545', borderRadius: 14, padding: 14, marginTop: 12, alignItems: 'center' }}><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Rechazar</Text></T>
        <Text style={{ color: '#AAB9C6', textAlign: 'center', marginTop: 14, fontSize: 13 }}>Suena y vibra hasta que respondas. Si otro repartidor la toma, se cierra sola.</Text>
      </View>
    </Modal>
  );
}
