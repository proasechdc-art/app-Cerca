import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Modal, Vibration, Linking, Alert, TouchableOpacity as T } from 'react-native';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Location from 'expo-location';
import { supabase as sb } from './supabase';

// Botón de pánico del comercio: mantener 3 segundos. Suena sirena, abre el marcador con el 123
// listo (hay que tocar "llamar") y avisa a los administradores de Cerquita.
export function BotonPanico() {
  const player = useAudioPlayer(require('../assets/sirena.wav'));
  const [prog, setProg] = useState(0);
  const [alerta, setAlerta] = useState<string | null>(null);
  const [estado, setEstado] = useState('');
  const [muda, setMuda] = useState(false);
  const timer = useRef<any>(null);
  const t0 = useRef(0);

  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);
  useEffect(() => {
    sb.from('panic_alerts').select('id').eq('status', 'ACTIVA').limit(1).then(({ data }) => { if (data && data[0]) { setAlerta(data[0].id); setEstado('Alerta activa. Los administradores fueron avisados.'); } });
  }, []);
  useEffect(() => {
    if (alerta && !muda) {
      try { player.loop = true; player.volume = 1; player.seekTo(0); player.play(); } catch {}
      Vibration.vibrate([0, 800, 300, 800], true);
    }
    return () => { try { player.pause(); } catch {} Vibration.cancel(); };
  }, [alerta, muda, player]);

  const soltar = () => {
    const corto = timer.current && Date.now() - t0.current < 3000;
    if (timer.current) { clearInterval(timer.current); timer.current = null; }
    setProg(0);
    if (corto) Alert.alert('Botón de pánico', 'Mantén el botón SOS apretado 3 segundos, sin soltar, para activar la alarma.');
  };
  const parar = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } setProg(0); };
  const apretar = () => {
    t0.current = Date.now();
    timer.current = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0.current) / 3000);
      setProg(p);
      if (p >= 1) { parar(); activar(); }
    }, 60);
  };
  const activar = async () => {
    setMuda(false); setAlerta('local'); setEstado('Enviando aviso a Cerquita…');
    Linking.openURL('tel:123').catch(() => {});
    let lat: number | null = null, lng: number | null = null;
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const p = await Promise.race([Location.getCurrentPositionAsync({}), new Promise<any>((_, r) => setTimeout(r, 4000))]);
        lat = p.coords.latitude; lng = p.coords.longitude;
      }
    } catch {}
    const { data, error } = await sb.rpc('panic_trigger', { p_lat: lat, p_lng: lng });
    if (error) { setAlerta('local'); setEstado('No se pudo avisar a Cerquita (sin internet). Llama al 123.'); return; }
    setAlerta(data as string); setEstado('Los administradores de Cerquita fueron avisados.');
  };
  const falsa = () => Alert.alert('¿Fue una falsa alarma?', 'Se apagará la sirena y se cancelará el aviso.', [
    { text: 'No, sigue activa', style: 'cancel' },
    { text: 'Sí, falsa alarma', style: 'destructive', onPress: async () => {
      if (alerta && alerta !== 'local') await sb.rpc('panic_cancel', { p_id: alerta });
      setAlerta(null); setEstado('');
    } },
  ]);

  return (
    <>
      <T onPressIn={apretar} onPressOut={soltar} activeOpacity={0.8}
        style={{ position: 'absolute', right: 14, bottom: 90, width: 62, height: 62, borderRadius: 31, backgroundColor: '#C62828', alignItems: 'center', justifyContent: 'center', borderWidth: prog > 0 ? 4 : 0, borderColor: '#FFCDD2', elevation: 6 }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>SOS</Text>
        {prog > 0 && <Text style={{ color: '#fff', fontSize: 10 }}>{Math.ceil((1 - prog) * 3)}</Text>}
      </T>
      {prog > 0 && (
        <View pointerEvents="none" style={{ position: 'absolute', right: 14, bottom: 164, backgroundColor: '#C62828', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', elevation: 8 }}>
          <Text style={{ color: '#fff', fontSize: 40, fontWeight: '900', lineHeight: 44 }}>{Math.ceil((1 - prog) * 3)}</Text>
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Sigue apretando…</Text>
        </View>
      )}
      <Modal visible={!!alerta} animationType="fade" onRequestClose={() => {}}>
        <View style={{ flex: 1, backgroundColor: '#B71C1C', padding: 24, justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 30, fontWeight: '900', textAlign: 'center' }}>EMERGENCIA</Text>
          <Text style={{ color: '#fff', textAlign: 'center', marginTop: 10, fontSize: 15 }}>{estado}</Text>
          <T onPress={() => Linking.openURL('tel:123')} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 22, marginTop: 28, alignItems: 'center' }}>
            <Text style={{ color: '#B71C1C', fontSize: 24, fontWeight: '900' }}>LLAMAR AL 123</Text>
          </T>
          <T onPress={() => setMuda(m => !m)} style={{ borderColor: '#fff', borderWidth: 2, borderRadius: 14, padding: 14, marginTop: 14, alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>{muda ? 'Activar sirena' : 'Silenciar sirena'}</Text>
          </T>
          <T onPress={falsa} style={{ marginTop: 22, alignItems: 'center' }}>
            <Text style={{ color: '#FFCDD2', textDecorationLine: 'underline' }}>Fue una falsa alarma</Text>
          </T>
        </View>
      </Modal>
    </>
  );
}
