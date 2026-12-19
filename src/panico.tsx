import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Modal, Vibration, Linking, Alert, TouchableOpacity as T } from 'react-native';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Location from 'expo-location';
import { supabase as sb } from './supabase';

// Botón de pánico (comercio y repartidor): mantener 3 segundos. Suena sirena, abre el marcador con el 123
// listo (hay que tocar "llamar"), avisa a los administradores de Cerquita con la ubicación, y deja llamar
// al cuadrante de policía más cercano o mandar la ubicación por WhatsApp.
// El repartidor se mueve, así que su ubicación se vuelve a enviar cada 10 segundos mientras la alerta siga activa.
const ENLACE = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`;
async function direccionDe(lat: number, lng: number): Promise<{ texto: string; barrio: string }> {
  try {
    const r: any = await Promise.race([Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }), new Promise<any>((_, rej) => setTimeout(rej, 4000))]);
    const g = r && r[0];
    if (!g) return { texto: '', barrio: '' };
    const calle = [g.street, g.streetNumber].filter(Boolean).join(' ').trim();
    const barrio = (g.district || g.subregion || '').toString();
    const texto = [calle || g.name, barrio, g.city].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
    return { texto: String(texto || ''), barrio };
  } catch { return { texto: '', barrio: '' }; }
}

export function BotonPanico({ rol = 'comercio', store = null, nombre = '' }: { rol?: 'comercio' | 'repartidor'; store?: any; nombre?: string }) {
  const player = useAudioPlayer(require('../assets/sirena.wav'));
  const [prog, setProg] = useState(0);
  const [alerta, setAlerta] = useState<string | null>(null);
  const [estado, setEstado] = useState('');
  const [muda, setMuda] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [donde, setDonde] = useState('');
  const [cuad, setCuad] = useState<{ name: string; phone: string; km: number | null } | null>(null);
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

  useEffect(() => {
    if (rol !== 'repartidor' || !alerta || alerta === 'local') return;
    const t = setInterval(async () => {
      try {
        const p: any = await Promise.race([Location.getCurrentPositionAsync({}), new Promise<any>((_, r) => setTimeout(r, 6000))]);
        const lat = p.coords.latitude, lng = p.coords.longitude;
        setPos({ lat, lng });
        await sb.rpc('panic_update_location', { p_id: alerta, p_lat: lat, p_lng: lng, p_addr: null });
      } catch {}
    }, 10000);
    return () => clearInterval(t);
  }, [alerta, rol]);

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
    setMuda(false); setAlerta('local'); setEstado('Enviando aviso a Cerquita…'); setCuad(null);
    Linking.openURL('tel:123').catch(() => {});
    let lat: number | null = null, lng: number | null = null;
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const p = await Promise.race([Location.getCurrentPositionAsync({}), new Promise<any>((_, r) => setTimeout(r, 4000))]);
        lat = p.coords.latitude; lng = p.coords.longitude;
      }
    } catch {}
    const la = lat ?? store?.lat ?? null, ln = lng ?? store?.lng ?? null;
    if (la != null && ln != null) setPos({ lat: la, lng: ln });
    const g = la != null && ln != null ? await direccionDe(la, ln) : { texto: '', barrio: '' };
    // Lo que se muestra: dirección y barrio del negocio si los tiene; si no, lo que dice el mapa del teléfono
    const dir = rol === 'comercio' ? (store?.sin_direccion ? '' : (store?.address || '')) : '';
    const bar = rol === 'comercio' ? (store?.barrio || '') : '';
    const partes = [dir, bar].filter(Boolean);
    setDonde(partes.length ? partes.join(' · ') : g.texto);
    if (rol === 'comercio' && store?.police_phone) setCuad({ name: 'Mi cuadrante', phone: store.police_phone, km: null });
    else if (la != null && ln != null) {
      const { data: c } = await sb.rpc('nearest_quadrant', { p_lat: la, p_lng: ln });
      if (c && c[0]) setCuad({ name: c[0].name, phone: c[0].phone, km: Number(c[0].km) });
    }
    const { data, error } = await sb.rpc('panic_trigger', { p_lat: lat, p_lng: lng, p_addr: g.texto || null });
    if (error) { setAlerta('local'); setEstado('No se pudo avisar a Cerquita (sin internet). Llama al 123.'); return; }
    setAlerta(data as string); setEstado('Los administradores de Cerquita fueron avisados.');
  };
  const mensaje = () => {
    const quien = rol === 'repartidor' ? `Soy ${nombre || 'un repartidor'} de Cerquita` : `Soy ${store?.name || nombre || 'un comercio'} (Cerquita)`;
    const lugar = donde ? ` Estoy en: ${donde}.` : '';
    const mapa = pos ? ` Mi ubicación: ${ENLACE(pos.lat, pos.lng)} (coordenadas ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}).` : '';
    return `EMERGENCIA. ${quien}, necesito ayuda urgente.${lugar}${mapa}`;
  };
  const porWhatsapp = () => {
    const t = encodeURIComponent(mensaje());
    Linking.openURL(`whatsapp://send?text=${t}`).catch(() => Linking.openURL(`https://wa.me/?text=${t}`).catch(() => Alert.alert('WhatsApp', 'No pude abrir WhatsApp en este teléfono.')));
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
          <T onPress={() => Linking.openURL('tel:123')} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, marginTop: 24, alignItems: 'center' }}>
            <Text style={{ color: '#B71C1C', fontSize: 24, fontWeight: '900' }}>LLAMAR AL 123</Text>
          </T>
          <T onPress={() => Linking.openURL('tel:' + (cuad ? cuad.phone : '123'))} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 10, alignItems: 'center' }}>
            <Text style={{ color: '#B71C1C', fontSize: 18, fontWeight: '900' }}>{cuad ? rol === 'comercio' && cuad?.km == null ? 'LLAMAR A MI CUADRANTE' : 'LLAMAR A LA POLICÍA' : 'LLAMAR A LA POLICÍA (línea 123)'}</Text>
            {!!cuad && <Text style={{ color: '#B71C1C', fontSize: 13, marginTop: 2 }}>{cuad.name}{cuad.km != null ? ' · a ' + cuad.km.toString().replace('.', ',') + ' km' : ''} · {cuad.phone}</Text>}
          </T>
          <T onPress={porWhatsapp} style={{ borderColor: '#fff', borderWidth: 2, borderRadius: 14, padding: 14, marginTop: 10, alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>Enviar mi ubicación por WhatsApp</Text>
          </T>
          <View style={{ marginTop: 14 }}>
            {!!donde && <Text style={{ color: '#fff', textAlign: 'center', fontSize: 14, fontWeight: '700' }}>{donde}</Text>}
            <Text style={{ color: '#FFCDD2', textAlign: 'center', fontSize: 12, marginTop: 4 }}>
              {pos ? `Mis coordenadas: ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}` : 'Buscando mi ubicación…'}
            </Text>
          </View>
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
