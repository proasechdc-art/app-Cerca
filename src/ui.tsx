import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity as T, ScrollView, StyleSheet, Alert, Modal, Platform, Image, Linking, KeyboardAvoidingView, StatusBar as RNStatusBar } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons as MCI } from '@expo/vector-icons';
import { supabase as sb } from './supabase';

export const G = '#1DB954', N = '#0B2A3D', O = '#F26B21', B = '#1E6BFF', TEAL = '#0B3D3A';
export const TOP = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 28) : 0;
export const DEF = { latitude: 6.3373, longitude: -75.5579, latitudeDelta: 0.08, longitudeDelta: 0.08 };
export const LBL: any = { awaiting_payment: 'Esperando pago', cancelled: 'Cancelado', pending: 'Pendiente', preparing: 'En preparación', ready: 'Listo para recoger', on_way: 'En camino', delivered: 'Entregado' };
export const CHIP: any = { awaiting_payment: ['#FFF3E0', '#E65100'], cancelled: ['#FDE2E2', '#D32F2F'], pending: ['#FFF3E0', '#E65100'], preparing: ['#FFF3E0', '#E65100'], ready: ['#E3F6EA', '#1B8A47'], on_way: ['#E3EEFF', '#1E6BFF'], delivered: ['#EDEDED', '#555555'] };
export const CATS: any[] = [
  { k: 'restaurantes', t: 'Restaurantes', i: 'silverware-fork-knife', c: '#F26B21' },
  { k: 'supermercados', t: 'Supermercados', i: 'cart', c: '#1DB954' },
  { k: 'farmacias', t: 'Farmacias', i: 'medical-bag', c: '#1E6BFF' },
  { k: 'envios', t: 'Envíos', i: 'package-variant-closed', c: '#F28C28', soon: true },
  { k: 'tiendas', t: 'Tiendas', i: 'storefront-outline', c: '#2D7FF9' },
  { k: 'transporte', t: 'Transporte', i: 'car', c: '#1DB954', soon: true },
  { k: 'mascotas', t: 'Mascotas', i: 'paw', c: '#E8467C' },
  { k: 'mas', t: 'Más', i: 'view-grid', c: '#6C4BD6', soon: true },
];
export const MAS: any[] = [
  { k: 'ropa', t: 'Ropa y moda', i: 'tshirt-crew', c: '#8E44AD' },
  { k: 'calzado', t: 'Calzado', i: 'shoe-sneaker', c: '#2D7FF9' },
  { k: 'belleza', t: 'Belleza y cosméticos', i: 'lipstick', c: '#E8467C' },
  { k: 'peluquerias', t: 'Peluquerías y barberías', i: 'content-cut', c: '#6C4BD6', soon: true },
  { k: 'florerias', t: 'Florerías', i: 'flower', c: '#E8467C' },
  { k: 'regalos', t: 'Regalos y detalles', i: 'gift', c: '#F26B21' },
  { k: 'tecnologia', t: 'Tecnología y celulares', i: 'cellphone', c: '#1E6BFF' },
  { k: 'ferreterias', t: 'Ferreterías', i: 'hammer-wrench', c: '#7A8A94' },
  { k: 'hogar', t: 'Hogar y decoración', i: 'sofa', c: '#B07D3A' },
  { k: 'jugueterias', t: 'Jugueterías', i: 'teddy-bear', c: '#F28C28' },
  { k: 'papelerias', t: 'Papelerías y librerías', i: 'book-open-variant', c: '#2D7FF9' },
  { k: 'panaderias', t: 'Panaderías y reposterías', i: 'bread-slice', c: '#C98A3B' },
  { k: 'heladerias', t: 'Heladerías', i: 'ice-cream', c: '#E8467C' },
  { k: 'cafeterias', t: 'Cafeterías', i: 'coffee', c: '#6D4C41' },
  { k: 'carnicerias', t: 'Carnicerías', i: 'food-steak', c: '#D32F2F' },
  { k: 'pescaderias', t: 'Pescaderías', i: 'fish', c: '#1E88E5' },
  { k: 'viveros', t: 'Viveros y plantas', i: 'sprout', c: '#1DB954' },
  { k: 'limpieza', t: 'Productos de limpieza', i: 'spray-bottle', c: '#26A69A' },
  { k: 'bebes', t: 'Productos para bebés', i: 'baby-bottle-outline', c: '#F48FB1' },
  { k: 'vehiculos', t: 'Accesorios para vehículos', i: 'car-wrench', c: '#455A64' },
  { k: 'deportes', t: 'Deportes y ejercicio', i: 'dumbbell', c: '#E53935' },
  { k: 'videojuegos', t: 'Videojuegos', i: 'controller-classic', c: '#6C4BD6' },
  { k: 'servicios_hogar', t: 'Servicios para el hogar', i: 'tools', c: '#7A8A94', soon: true },
];
export const CT = [{ k: 'inicio', t: 'Inicio', i: 'home' }, { k: 'pedidos', t: 'Pedidos', i: 'shopping-outline' }, { k: 'favoritos', t: 'Favoritos', i: 'heart-outline' }, { k: 'perfil', t: 'Perfil', i: 'account-outline' }];
export const MT = [{ k: 'inicio', t: 'Inicio', i: 'home' }, { k: 'pedidos', t: 'Pedidos', i: 'shopping-outline' }, { k: 'productos', t: 'Productos', i: 'storefront-outline' }, { k: 'stats', t: 'Estadísticas', i: 'chart-bar' }, { k: 'perfil', t: 'Perfil', i: 'account-outline' }];
export const RT = [{ k: 'pedidos', t: 'Pedidos', i: 'shopping-outline' }, { k: 'mapa', t: 'Mapa', i: 'map-outline' }, { k: 'ganancias', t: 'Ganancias', i: 'cash' }, { k: 'perfil', t: 'Perfil', i: 'account-outline' }];

export const AT = [{ k: 'resumen', t: 'Resumen', i: 'view-dashboard-outline' }, { k: 'liquidar', t: 'Liquidar', i: 'cash-multiple' }, { k: 'liquidaciones', t: 'Historial', i: 'file-document-outline' }, { k: 'auditoria', t: 'Auditoría', i: 'shield-check-outline' }, { k: 'reclamos', t: 'Reclamos', i: 'alert-circle-outline' }, { k: 'ajustes', t: 'Ajustes', i: 'cog-outline' }];
export const URL_WEB = 'https://proasechdc-art.github.io/cerquita-web/';
export const TERMS_VERSION = '2026-10';
export const abrirWeb = (p: string) => Linking.openURL(URL_WEB + p);
export const money = (n: number) => '$' + Number(n).toLocaleString('es-CO');
export const say = (e: any) => Alert.alert('Ups', String(e?.message || e));
export const shortId = (id: string) => '#' + id.slice(0, 4).toUpperCase();
export const isToday = (d: string) => new Date(d).toDateString() === new Date().toDateString();
export const ago = (d: string) => { const m = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000)); return m < 60 ? `Hace ${m} min` : m < 1440 ? `Hace ${Math.round(m / 60)} h` : `Hace ${Math.round(m / 1440)} d`; };
export const catOf = (st: any) => [...CATS, ...MAS].find((c) => c.k === (st?.category || 'restaurantes')) || CATS[0];
export const itemsTxt = (items: any[]) => { const m: any = {}; (items || []).forEach((i: any) => { m[i.name] = (m[i.name] || 0) + (i.qty || 1); }); return Object.entries(m).map(([k, v]) => `${v}x ${k}`).join(', '); };
export const nivel = (r: number) => (r >= 4.5 ? 'Excelente' : r >= 4 ? 'Muy bueno' : r >= 3.5 ? 'Bueno' : r >= 3 ? 'Regular' : 'Por mejorar');
export const info = (x: any) => { const p: string[] = []; if (x?.rating) p.push(`★ ${String(x.rating).replace('.', ',')} ${nivel(Number(x.rating))}${x.rating_count ? ` (${x.rating_count})` : ''}`); if (x?.avg_minutes) p.push(`~${x.avg_minutes} min`); return p.length ? p.join(' · ') : 'Nuevo'; };
export const km = (a: any, b: any) => {
  const r = (x: number) => (x * Math.PI) / 180, dLa = r(b.latitude - a.latitude), dLo = r(b.longitude - a.longitude);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

export async function getPos() {
  const p = await Location.requestForegroundPermissionsAsync();
  if (p.status !== 'granted') return null;
  try {
    const l: any = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000)),
    ]);
    return { latitude: l.coords.latitude, longitude: l.coords.longitude };
  } catch {
    try {
      const last = await Location.getLastKnownPositionAsync();
      return last ? { latitude: last.coords.latitude, longitude: last.coords.longitude } : null;
    } catch { return null; }
  }
}

export function useOrders(): [any[], () => Promise<void>] {
  const [rows, set] = useState<any[]>([]);
  const load = useCallback(async () => {
    const { data } = await sb.from('orders').select('*, stores(name,address,lat,lng,zone_id,barrio,sin_direccion)').order('created_at', { ascending: false });
    set(data || []);
  }, []);
  useEffect(() => {
    load();
    const ch = sb.channel('o' + Math.random()).on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (p: any) => {
      if (p.new?.status && p.new.status !== p.old?.status) Alert.alert('Cerquita', `Pedido ${LBL[p.new.status]}`);
      load();
    }).subscribe();
    return () => { sb.removeChannel(ch); };
  }, []);
  return [rows, load];
}

// Elige una foto de la galería, la sube a Supabase (carpeta propia) y devuelve su dirección pública
export async function subirFoto(uid: string, aspect: [number, number] = [1, 1]): Promise<string | null> {
  try {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.5, base64: true });
    if (r.canceled || !r.assets?.[0]?.base64) return null;
    const bytes = Uint8Array.from(atob(r.assets[0].base64), (c) => c.charCodeAt(0));
    const path = `${uid}/${Date.now()}.jpg`;
    const { error } = await sb.storage.from('fotos').upload(path, bytes, { contentType: 'image/jpeg' });
    if (error) { say(error); return null; }
    return sb.storage.from('fotos').getPublicUrl(path).data.publicUrl;
  } catch (e) { say(e); return null; }
}
// Abre la cámara, sube la foto del lugar a un almacenamiento privado y devuelve su ruta
export async function tomarFotoLugar(uid: string): Promise<{ path: string; uri: string } | null> {
  try {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permiso necesario', 'Permite el uso de la cámara para tomar la foto del lugar.'); return null; }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.4, base64: true });
    if (r.canceled || !r.assets?.[0]?.base64) return null;
    const a = r.assets[0];
    const bytes = Uint8Array.from(atob(a.base64 as string), (c) => c.charCodeAt(0));
    const path = `${uid}/${Date.now()}.jpg`;
    const { error } = await sb.storage.from('entregas').upload(path, bytes, { contentType: 'image/jpeg' });
    if (error) { say(error); return null; }
    return { path, uri: a.uri };
  } catch (e) { say(e); return null; }
}
export const Foto = ({ uri, w = 44, h, r = 12, bg = '#E5E9EC', icon = 'storefront-outline', ic = '#fff' }: any) => (
  uri
    ? <Image source={{ uri }} style={{ width: w, height: h || w, borderRadius: r, backgroundColor: '#EEE' }} />
    : <View style={{ width: w, height: h || w, borderRadius: r, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Ico n={icon} c={ic} z={Math.round(w * 0.5)} /></View>
);
export const Ico = ({ n, c = N, z = 24 }: any) => <MCI name={n} size={z} color={c} />;
export const Chip = ({ st }: any) => <View style={{ backgroundColor: CHIP[st][0], paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start' }}><Text style={{ color: CHIP[st][1], fontWeight: '800', fontSize: 12 }}>{LBL[st]}</Text></View>;
export const Btn = ({ t, on, c = G }: any) => <T style={[s.btn, { backgroundColor: c }]} onPress={on}><Text style={s.btnT}>{t}</Text></T>;
export const Btn2 = ({ t, on, c = G, tc = '#fff' }: any) => <T style={{ flex: 1, backgroundColor: c, borderRadius: 12, padding: 14, alignItems: 'center', marginHorizontal: 4 }} onPress={on}><Text style={{ color: tc, fontWeight: '800', fontSize: 16 }}>{t}</Text></T>;
export const Inp = (p: any) => <TextInput placeholderTextColor="#999" autoCapitalize="none" {...p} style={s.input} />;
export const PassInp = (p: any) => {
  const [ver, setVer] = React.useState(false);
  return (
    <View style={{ position: 'relative', width: '100%' }}>
      <TextInput placeholderTextColor="#999" autoCapitalize="none" autoCorrect={false} {...p} secureTextEntry={!ver} style={[s.input, { paddingRight: 48 }]} />
      <T onPress={() => setVer(!ver)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} style={{ position: 'absolute', right: 14, top: 0, bottom: 10, justifyContent: 'center' }}>
        <Ico n={ver ? 'eye-off-outline' : 'eye-outline'} c="#667" z={22} />
      </T>
    </View>
  );
};
export const Vacio = ({ i, t, d }: any) => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}><Ico n={i} c="#B8C4CB" z={56} /><Text style={[s.h, { marginTop: 12, marginBottom: 4 }]}>{t}</Text><Text style={{ color: '#666', textAlign: 'center' }}>{d}</Text></View>;
export const Stat = ({ i, c, v, l }: any) => <View style={s.stat}><Ico n={i} c={c} z={26} /><View style={{ marginLeft: 10 }}><Text style={{ fontSize: 20, fontWeight: '900', color: N }}>{v}</Text><Text style={{ color: '#666', fontSize: 12 }}>{l}</Text></View></View>;

export function Logo({ light = false, k = 1 }: any) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 46 * k, height: 46 * k, borderRadius: 23 * k, backgroundColor: G, alignItems: 'center', justifyContent: 'center', marginTop: 8 * k }}>
        <Ico n="moped" c="#fff" z={28 * k} />
        <View style={{ position: 'absolute', top: -14 * k, left: 10 * k }}><Ico n="map-marker" c={O} z={22 * k} /></View>
      </View>
      <View style={{ marginLeft: 6 * k }}>
        <Text style={{ fontSize: 26 * k, fontWeight: '900', fontStyle: 'italic', color: light ? '#fff' : N }}>Cer<Text style={{ color: G }}>quita</Text></Text>
        <Text style={{ fontSize: 9.5 * k, fontStyle: 'italic', color: light ? '#BFE9CF' : '#4B6575', marginTop: -3 }}>Tu antojo, en camino</Text>
      </View>
    </View>
  );
}

export const Bell = ({ n, on, dark }: any) => (
  <T onPress={on} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: dark ? 'rgba(255,255,255,0.14)' : '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: dark ? 0 : 1, borderColor: '#E5E9EC' }}>
    <Ico n="bell-outline" c={dark ? '#fff' : N} z={22} />
    {n > 0 && <View style={s.badge}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{n}</Text></View>}
  </T>
);

export function TabBar({ tabs, tab, go }: any) {
  return (
    <View style={s.tabbar}>
      {tabs.map((t: any) => (
        <T key={t.k} style={s.tabi} onPress={() => go(t.k)}>
          <Ico n={t.i} c={tab === t.k ? G : '#7A8A94'} z={24} />
          <Text style={{ fontSize: 11, marginTop: 2, fontWeight: tab === t.k ? '800' : '500', color: tab === t.k ? G : '#7A8A94' }}>{t.t}</Text>
        </T>))}
    </View>
  );
}

async function borrarArchivos(uid: string) {
  for (const b of ['fotos', 'entregas', 'documentos']) {
    try {
      const { data } = await sb.storage.from(b).list(uid, { limit: 1000 });
      if (data?.length) await sb.storage.from(b).remove(data.map((f: any) => `${uid}/${f.name}`));
    } catch {}
  }
}
function AvatarPerfil({ me }: any) {
  const [url, setUrl] = useState<string | null>(me.avatar_url || null);
  const [bz, setBz] = useState(false);
  const editable = me.role === 'repartidor';
  async function cambiar(fuente: 'camara' | 'galeria') {
    try {
      const opts: any = { mediaTypes: ['images'], quality: 0.5, base64: true, allowsEditing: true, aspect: [1, 1] };
      let r: any;
      if (fuente === 'camara') {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) return Alert.alert('Permiso necesario', 'Permite el uso de la cámara para tomar la foto.');
        r = await ImagePicker.launchCameraAsync({ ...opts, cameraType: ImagePicker.CameraType.front });
      } else r = await ImagePicker.launchImageLibraryAsync(opts);
      if (r.canceled || !r.assets?.[0]?.base64) return;
      setBz(true);
      const bytes = Uint8Array.from(atob(r.assets[0].base64), (c) => c.charCodeAt(0));
      const path = `${me.id}/avatar-${Date.now()}.jpg`;
      const up = await sb.storage.from('fotos').upload(path, bytes, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      const nueva = sb.storage.from('fotos').getPublicUrl(path).data.publicUrl;
      const { error } = await sb.rpc('set_my_avatar', { p_url: nueva });
      if (error) { await sb.storage.from('fotos').remove([path]); throw error; }
      const vieja = url?.split('/fotos/')[1];
      if (vieja && vieja.startsWith(`${me.id}/avatar-`)) await sb.storage.from('fotos').remove([vieja]);
      setUrl(nueva);
    } catch (e) { say(e); } finally { setBz(false); }
  }
  return (
    <T disabled={!editable || bz} activeOpacity={0.8} style={{ alignItems: 'center' }}
      onPress={() => Alert.alert('Foto de perfil', 'Elige cómo quieres subirla', [
        { text: 'Tomar selfie', onPress: () => cambiar('camara') },
        { text: 'Elegir de la galería', onPress: () => cambiar('galeria') },
        { text: 'Cancelar', style: 'cancel' }])}>
      {url ? <Image source={{ uri: url }} style={s.avatar} /> : <View style={s.avatar}><Ico n="account" c="#fff" z={40} /></View>}
      {editable && <Text style={{ color: B, fontWeight: '700', marginTop: 6 }}>{bz ? 'Subiendo…' : url ? 'Cambiar foto' : 'Subir foto'}</Text>}
    </T>
  );
}
// Bloque "Celular": solo aparece si la base ya tiene la columna phone (así la app no cambia hasta que se aplique el SQL)
function CelularPerfil({ me }: any) {
  const [tel, setTel] = useState<string>(me.phone || '');
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState('');
  const [bz, setBz] = useState(false);
  const fmt = (v: string) => (v.length === 10 ? `${v.slice(0, 3)} ${v.slice(3, 6)} ${v.slice(6)}` : v);
  async function guardar() {
    const n = val.replace(/\D/g, '');
    if (!/^3\d{9}$/.test(n)) return Alert.alert('Celular', 'Escribe un celular de 10 números que empiece por 3 (ej: 3001234567).');
    try {
      setBz(true);
      const { error } = await sb.rpc('set_my_phone', { p_phone: n });
      if (error) throw error;
      setTel(n); setEdit(false);
      Alert.alert('Listo', 'Tu celular quedó guardado.');
    } catch (e) { say(e); } finally { setBz(false); }
  }
  return (
    <View style={[s.card, { marginBottom: 14 }]}>
      <Text style={{ color: '#6B7A85', fontWeight: '700', marginBottom: 6 }}>Celular</Text>
      {!edit ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: N }}>{tel ? fmt(tel) : 'Sin registrar'}</Text>
          <T onPress={() => { setVal(tel); setEdit(true); }}><Text style={{ color: B, fontWeight: '700' }}>{tel ? 'Cambiar' : 'Agregar'}</Text></T>
        </View>
      ) : (
        <View>
          <Inp placeholder="3001234567" keyboardType="number-pad" maxLength={10} value={val} onChangeText={(v: string) => setVal(v.replace(/\D/g, ''))} />
          <Btn t={bz ? 'Guardando…' : 'Guardar'} on={bz ? () => {} : guardar} />
          <T onPress={() => setEdit(false)} style={{ alignItems: 'center', paddingVertical: 8 }}><Text style={{ color: '#555', fontWeight: '700' }}>Cancelar</Text></T>
        </View>
      )}
    </View>
  );
}

export function Perfil({ me, email }: any) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={[s.card, { alignItems: 'center', paddingVertical: 24 }]}>
        <AvatarPerfil me={me} />
        <Text style={[s.h, { marginTop: 10, marginBottom: 2 }]}>{me.name || 'Mi cuenta'}</Text>
        <Text style={{ color: '#555' }}>{email}</Text>
        <Text style={{ color: O, fontWeight: '800', marginTop: 4, textTransform: 'capitalize' }}>{me.role}</Text>
      </View>
      {'phone' in me && <CelularPerfil me={me} />}
      <View style={{ marginBottom: 14 }}>
        <T onPress={() => abrirWeb('privacidad.html')} style={{ paddingVertical: 8 }}><Text style={{ color: '#1E6BFF', fontWeight: '700' }}>Política de privacidad</Text></T>
        <T onPress={() => abrirWeb('terminos.html')} style={{ paddingVertical: 8 }}><Text style={{ color: '#1E6BFF', fontWeight: '700' }}>Términos y condiciones</Text></T>
        <T onPress={() => abrirWeb('eliminar-cuenta.html')} style={{ paddingVertical: 8 }}><Text style={{ color: '#1E6BFF', fontWeight: '700' }}>Cómo eliminar mi cuenta</Text></T>
      </View>
      <Btn t="Cerrar sesión" on={() => sb.auth.signOut()} c={O} />
      <T style={{ marginTop: 18, alignItems: 'center' }} onPress={() => Alert.alert('Eliminar mi cuenta', 'Se borrarán tus datos personales y no podrás volver a entrar con esta cuenta. Los registros de pedidos y pagos se conservan sin tu nombre. ¿Quieres continuar?', [
        { text: 'No' },
        { text: 'Sí, eliminar', style: 'destructive', onPress: async () => {
          const { error } = await sb.rpc('delete_my_account');
          if (error) say(error); else { await borrarArchivos(me.id); Alert.alert('Cuenta eliminada', 'Tu cuenta fue eliminada.'); sb.auth.signOut(); }
        } }])}>
        <Text style={{ color: '#D32F2F', fontWeight: '700' }}>Eliminar mi cuenta</Text>
      </T>
    </ScrollView>
  );
}

export const Stars = ({ v, set }: any) => (
  <View style={{ flexDirection: 'row' }}>
    {[1, 2, 3, 4, 5].map((i) => <T key={i} onPress={() => set(i)}><Ico n={i <= v ? 'star' : 'star-outline'} c={O} z={36} /></T>)}
  </View>
);

// Estrellas fijas (solo se ven, no se tocan): 1 a 5, con media estrella
export const EstrellasFijas = ({ v, z = 18 }: any) => (
  <View style={{ flexDirection: 'row' }}>
    {[1, 2, 3, 4, 5].map((i) => <Ico key={i} n={v >= i - 0.25 ? 'star' : v >= i - 0.75 ? 'star-half-full' : 'star-outline'} c={O} z={z} />)}
  </View>
);
export const Sello = ({ txt = 'Calidad Cerquita' }: any) => (
  <View style={{ backgroundColor: '#F5A623', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' }}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 11 }}>🏆 {txt}</Text></View>
);
export const ETIQ_CLI = ['Llegó rápido', 'Muy amable', 'Pedido completo', 'Se demoró', 'Faltó algo'];

// Nota de comercio o repartidor: promedio, puntos y últimos comentarios (usa my_rating)
export function MiNota() {
  const [d, setD] = React.useState<any>(null);
  const [sl, setSl] = React.useState<any>(null);
  React.useEffect(() => { sb.rpc('my_rating').then(({ data }: any) => setD(data)); sb.rpc('my_seal').then(({ data }: any) => setSl(data)); }, []);
  if (!d) return null;
  const st = d.stars;
  return (
    <View style={[s.card, { backgroundColor: sl?.has ? '#FFFBEF' : '#fff', borderWidth: sl?.has ? 2 : 1, borderColor: sl?.has ? '#F5A623' : '#E5E9EC' }]}>
      <Text style={s.b}>Mi calificación</Text>
      {sl?.has && <Sello />}
      {st ? (<>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><EstrellasFijas v={st} z={26} /><Text style={{ fontSize: 22, fontWeight: '900', color: N, marginLeft: 8 }}>{String(st).replace('.', ',')}</Text></View>
        <Text style={{ color: G, fontWeight: '800' }}>{nivel(Number(st))}</Text>
      </>) : <Text style={{ fontSize: 18, fontWeight: '900', color: O }}>Nuevo</Text>}
      <Text style={{ color: '#667', fontSize: 12, marginTop: 2 }}>{d.count} calificaciones · {d.points} puntos acumulados{!st ? ' · con 5 calificaciones se muestra tu nota' : ''}</Text>
      {(d.comments || []).length > 0 && <Text style={[s.b, { marginTop: 10 }]}>Últimos comentarios</Text>}
      {(d.comments || []).map((c: any, i: number) => (
        <Text key={i} style={{ marginTop: 4 }}>{'★'.repeat(c.rating || 0)} {(c.tags || []).join(' · ')}{c.comment ? ` "${c.comment}"` : ''}</Text>))}
      <Text style={{ color: '#888', fontSize: 11, marginTop: 6 }}>No ves quién escribió cada comentario.</Text>
      {!!sl && sl.has && sl.enabled && sl.pts > 0 && (
        <View style={{ backgroundColor: '#E8F7EE', borderRadius: 12, padding: 10, marginTop: 8 }}>
          <Text style={{ fontWeight: '800', color: N }}>¡Premio activo!</Text>
          <Text style={{ color: N, fontSize: 12 }}>Por tu sello pagas {Math.max(0, sl.base_pct - sl.pts)}% de comisión en vez de {sl.base_pct}%.{sl.saved_month > 0 ? ` Este mes ahorraste ${money(sl.saved_month)}.` : ''}</Text>
          <Text style={{ color: '#667', fontSize: 11, marginTop: 2 }}>Si tu nota baja de {String(sl.min_rating).replace('.', ',')} vuelves a la comisión normal.</Text>
        </View>)}
      {!!sl && !sl.has && (
        <View style={{ backgroundColor: '#FFF1E0', borderRadius: 12, padding: 10, marginTop: 8 }}>
          <Text style={{ fontWeight: '800', color: N }}>Cómo conseguir el sello 🏆</Text>
          <Text style={{ color: N, fontSize: 12 }}>Nota de {String(sl.min_rating).replace('.', ',')} o más con mínimo {sl.min_count} calificaciones{sl.enabled && sl.pts > 0 ? ` y pagas ${sl.pts} puntos menos de comisión` : ''}.</Text>
          <Text style={{ color: '#667', fontSize: 11, marginTop: 2 }}>Llevas {sl.count} calificaciones{sl.stars ? ` y nota ${String(sl.stars).replace('.', ',')}` : ''}.</Text>
        </View>)}
    </View>
  );
}

// Nota pública del repartidor para el cliente
export function NotaRepartidor({ id }: any) {
  const [d, setD] = React.useState<any>(null);
  React.useEffect(() => { if (id) sb.rpc('courier_public_rating', { p_courier: id }).then(({ data }: any) => setD(data)); }, [id]);
  if (!d) return null;
  if (d.seal) return (
    <View style={{ borderWidth: 2, borderColor: '#F5A623', backgroundColor: '#FFFBEF', borderRadius: 12, padding: 10, marginTop: 6 }}>
      <Sello txt="Repartidor Calidad" />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}><EstrellasFijas v={d.stars} z={16} /><Text style={{ color: N, fontWeight: '800', marginLeft: 6 }}>{String(d.stars).replace('.', ',')} · {nivel(Number(d.stars))}</Text></View>
      <Text style={{ color: '#667', fontSize: 12, marginTop: 2 }}>Tu pedido lo lleva uno de los mejores repartidores de Cerquita.</Text>
    </View>);
  return d.stars
    ? <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}><Text style={{ color: '#667', fontSize: 12, marginRight: 6 }}>Tu repartidor:</Text><EstrellasFijas v={d.stars} z={14} /><Text style={{ color: '#667', fontSize: 12, marginLeft: 6 }}>{String(d.stars).replace('.', ',')} · {nivel(Number(d.stars))}</Text></View>
    : <Text style={{ color: '#667', fontSize: 12, marginTop: 4 }}>Tu repartidor: Nuevo</Text>;
}

const STEPS = ['pending', 'preparing', 'ready', 'on_way', 'delivered'];
const STEP_L = ['Recibido', 'Preparando', 'Listo', 'En camino', 'Entregado'];
export const Track = ({ st }: any) => {
  const cur = STEPS.indexOf(st);
  return (
    <View style={{ flexDirection: 'row', marginVertical: 8 }}>
      {STEPS.map((k, i) => (
        <View key={k} style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
            <View style={{ flex: 1, height: 3, backgroundColor: i === 0 ? 'transparent' : i <= cur ? G : '#D5DDE2' }} />
            <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: i <= cur ? G : '#D5DDE2', alignItems: 'center', justifyContent: 'center' }}>{i <= cur && <Ico n="check" c="#fff" z={13} />}</View>
            <View style={{ flex: 1, height: 3, backgroundColor: i === STEPS.length - 1 ? 'transparent' : i < cur ? G : '#D5DDE2' }} />
          </View>
          <Text style={{ fontSize: 9.5, marginTop: 3, color: i <= cur ? N : '#8A98A1', fontWeight: i === cur ? '800' : '500' }}>{STEP_L[i]}</Text>
        </View>))}
    </View>
  );
};

export function OrderMap({ o }: any) {
  const st = o.stores;
  const pts: any[] = [];
  if (st?.lat != null) pts.push({ latitude: st.lat, longitude: st.lng });
  if (o.dest_lat != null) pts.push({ latitude: o.dest_lat, longitude: o.dest_lng });
  if (o.courier_lat != null) pts.push({ latitude: o.courier_lat, longitude: o.courier_lng });
  if (!pts.length) return null;
  const la = pts.map((p) => p.latitude), lo = pts.map((p) => p.longitude);
  const region = {
    latitude: (Math.max(...la) + Math.min(...la)) / 2, longitude: (Math.max(...lo) + Math.min(...lo)) / 2,
    latitudeDelta: Math.max(0.012, (Math.max(...la) - Math.min(...la)) * 2.2), longitudeDelta: Math.max(0.012, (Math.max(...lo) - Math.min(...lo)) * 2.2),
  };
  return (
    <MapView key={o.courier_lat != null ? 'c' : 'n'} style={{ height: 220, marginTop: 8 }} initialRegion={region}>
      {st?.lat != null && <Marker coordinate={{ latitude: st.lat, longitude: st.lng }} title={st.name} description="Comercio" pinColor={O} />}
      {o.dest_lat != null && <Marker coordinate={{ latitude: o.dest_lat, longitude: o.dest_lng }} title="Tu entrega" pinColor={G} />}
      {o.courier_lat != null && <Marker coordinate={{ latitude: o.courier_lat, longitude: o.courier_lng }} title="Repartidor" pinColor={B} />}
    </MapView>
  );
}


// ---------- Chat del pedido (cliente <-> repartidor), solo mientras el pedido está activo ----------
export function ChatPedido({ o, yo, otro }: { o: any; yo: string; otro: string }) {
  const [abierto, setAbierto] = useState(false);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [txt, setTxt] = useState('');
  const [nuevos, setNuevos] = useState(0);
  const [env, setEnv] = useState(false);
  const abiertoRef = useRef(false);
  const fin = useRef<any>(null);
  const activo = !!o?.courier_id && !['delivered', 'cancelled'].includes(o.status);
  const cargar = useCallback(async () => {
    const { data } = await sb.from('order_messages').select('*').eq('order_id', o.id).order('created_at', { ascending: true });
    setMsgs(data || []);
  }, [o?.id]);
  useEffect(() => {
    if (!activo) return;
    cargar();
    const ch = sb.channel('m' + o.id + Math.random()).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_messages', filter: 'order_id=eq.' + o.id }, (p: any) => {
      setMsgs((a) => (a.some((x) => x.id === p.new.id) ? a : [...a, p.new]));
      if (p.new.sender_id !== yo && !abiertoRef.current) setNuevos((n) => n + 1);
    }).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [o?.id, activo]);
  if (!activo) return null;
  const abrir = () => { abiertoRef.current = true; setNuevos(0); setAbierto(true); cargar(); };
  const cerrar = () => { abiertoRef.current = false; setAbierto(false); };
  const enviar = async () => {
    const t = txt.trim();
    if (!t) return;
    setEnv(true);
    const { error } = await sb.rpc('send_order_message', { p_order: o.id, p_body: t });
    setEnv(false);
    if (error) return say(error);
    setTxt(''); cargar();
  };
  return (
    <>
      <T onPress={abrir} style={[s.btn, { backgroundColor: '#0B2A3D' }]}>
        <Text style={s.btnT}>Escribir al {otro}{nuevos > 0 ? ` (${nuevos} ${nuevos > 1 ? 'nuevos' : 'nuevo'})` : ''}</Text>
      </T>
      <Modal visible={abierto} animationType="slide" onRequestClose={cerrar}>
        <KeyboardAvoidingView style={{ flex: 1, paddingTop: 50, padding: 16 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.row}><Text style={s.h}>Chat con tu {otro}</Text><T onPress={cerrar}><Text style={{ color: '#D32F2F', fontWeight: '800' }}>Cerrar</Text></T></View>
          <Text style={{ color: '#667', fontSize: 12, marginBottom: 6 }}>Solo funciona mientras el pedido está activo. No se muestran teléfonos.</Text>
          <ScrollView ref={fin} style={{ flex: 1 }} onContentSizeChange={() => fin.current?.scrollToEnd({ animated: true })}>
            {msgs.length === 0 && <Text style={{ color: '#888', textAlign: 'center', marginTop: 20 }}>Escribe el primer mensaje.</Text>}
            {msgs.map((m) => (
              <View key={m.id} style={{ alignSelf: m.sender_id === yo ? 'flex-end' : 'flex-start', backgroundColor: m.sender_id === yo ? '#DDF3E6' : '#F1F3F4', borderRadius: 12, padding: 10, marginVertical: 3, maxWidth: '80%' }}>
                <Text>{m.body}</Text>
                <Text style={{ color: '#889', fontSize: 10, marginTop: 2 }}>{new Date(m.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</Text>
              </View>))}
          </ScrollView>
          <View style={[s.rowc, { marginTop: 8 }]}>
            <TextInput value={txt} onChangeText={setTxt} placeholder="Escribe un mensaje…" maxLength={500} style={[s.input, { flex: 1, width: undefined, marginBottom: 0 }]} />
            <T onPress={enviar} disabled={env} style={{ backgroundColor: G, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, marginLeft: 8, opacity: env ? 0.6 : 1 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Enviar</Text></T>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

// ---------- A cuántos km viene el repartidor (aproximado) ----------
const kmEntre = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};
export function LlegaEn({ o }: any) {
  if (o.status !== 'on_way' || o.courier_lat == null || o.dest_lat == null) return null;
  const km = kmEntre(o.courier_lat, o.courier_lng, o.dest_lat, o.dest_lng) * 1.25;
  const min = Math.max(1, Math.round((km / 18) * 60));
  const cerca = km <= 0.15;
  return (
    <View style={{ backgroundColor: cerca ? '#E8F7EE' : '#EAF2FB', borderRadius: 12, padding: 12, marginTop: 8 }}>
      <Text style={{ fontWeight: '900', color: cerca ? '#0F6E56' : '#0C447C', fontSize: 16 }}>{cerca ? '¡Tu repartidor ya casi llega!' : 'Tu repartidor viene en camino'}</Text>
      {!cerca && <Text style={{ color: '#5B6B77', fontSize: 13 }}>Está a unos {km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1).replace('.', ',') + ' km'} de tu entrega · aprox. {min} min</Text>}
    </View>
  );
}

export const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowc: { flexDirection: 'row', alignItems: 'center' },
  input: { backgroundColor: '#F1F3F4', width: '100%', borderRadius: 12, padding: 14, marginBottom: 10 },
  btn: { borderRadius: 12, padding: 14, alignItems: 'center', width: '100%', marginTop: 6 }, btnT: { color: '#fff', fontWeight: '800', fontSize: 16 },
  chip: { backgroundColor: '#3A5568', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, marginHorizontal: 4 },
  chip2: { borderWidth: 1, borderColor: '#CBD5DA', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, marginRight: 6, marginBottom: 6 },
  h: { fontSize: 20, fontWeight: '900', color: N, marginBottom: 8 }, b: { fontWeight: '700', marginBottom: 4 },
  card: { backgroundColor: '#F7F9FA', borderRadius: 14, padding: 14, marginBottom: 10 },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F3F4', borderRadius: 14, paddingHorizontal: 14, height: 48, marginVertical: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  cat: { width: '25%', alignItems: 'center', marginBottom: 12 },
  catI: { width: 58, height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  catT: { fontSize: 11, color: N, marginTop: 5, fontWeight: '600', textAlign: 'center' },
  tabbar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#E5E9EC', paddingTop: 8, paddingBottom: 8 },
  tabi: { flex: 1, alignItems: 'center' },
  badge: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: O, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  stat: { width: '48.5%', flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#E5E9EC', marginBottom: 10 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: G, alignItems: 'center', justifyContent: 'center' },
  avatarS: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 22, paddingLeft: 4, paddingRight: 12, borderWidth: 1, borderColor: '#E5E9EC' },
  big: { fontSize: 22, fontWeight: '900', color: N }, small: { color: '#666', fontSize: 12 },
  qbtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: G, alignItems: 'center', justifyContent: 'center' },
});
// ===== Guardar / ocultar pedidos (se guarda en la base de datos; NUNCA se borra un pedido) =====
export function useFlags(uid: string) {
  const [flags, setF] = useState<any>({});
  const load = useCallback(async () => {
    if (!uid) return;
    const { data } = await sb.from('order_flags').select('order_id,saved,hidden').eq('user_id', uid);
    const m: any = {};
    (data || []).forEach((r: any) => { m[r.order_id] = r; });
    setF(m);
  }, [uid]);
  useEffect(() => { load(); }, [load]);
  const mark = async (id: string, saved: boolean, hidden: boolean) => {
    setF((f: any) => ({ ...f, [id]: { order_id: id, saved, hidden } }));
    const { error } = await sb.rpc('set_order_flag', { p_order: id, p_saved: saved, p_hidden: hidden });
    if (error) { say(error); load(); }
  };
  const hideMany = async (ids: string[]) => {
    setF((f: any) => { const n = { ...f }; ids.forEach((i) => { n[i] = { order_id: i, saved: false, hidden: true }; }); return n; });
    const { error } = await sb.rpc('hide_orders', { p_orders: ids });
    if (error) { say(error); load(); }
  };
  return { flags, mark, hideMany };
}

// Cronómetro: minutos que lleva el pedido en su estado actual (verde < 5, naranja < 10, rojo después)
export function Crono({ desde }: any) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const m = Math.max(0, Math.floor((Date.now() - new Date(desde).getTime()) / 60000));
  const c = m < 5 ? ['#E3F6EA', '#12803A'] : m < 10 ? ['#FFF1E3', '#B14A0E'] : ['#FDE2E2', '#B3261E'];
  return <View style={{ backgroundColor: c[0], paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}><Text style={{ color: c[1], fontWeight: '800', fontSize: 12 }}>{m} min</Text></View>;
}

// Pestañas en forma de píldoras
export const Segmento = ({ items, v, set }: any) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
    {items.map(([k, t]: any) => (
      <T key={k} onPress={() => set(k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: v === k ? G : '#E3EAEE', marginRight: 8, marginBottom: 6 }}>
        <Text style={{ color: v === k ? '#fff' : '#3B4C58', fontWeight: '700' }}>{t}</Text>
      </T>))}
  </View>
);

// Tarjeta del historial: orden fijo (número y estado, título, detalle, botones)
export function TarjetaHist({ o, titulo, detalle, saved, onSave, onHide, onPrint, onVeto }: any) {
  return (
    <View style={s.card}>
      <View style={s.row}><Text style={s.b}>{shortId(o.id)}</Text><Chip st={o.status} /></View>
      <Text numberOfLines={2} style={{ fontWeight: '700', marginBottom: 2 }}>{titulo}</Text>
      <Text numberOfLines={2} style={{ color: '#5B6B77' }}>{detalle}</Text>
      <View style={{ flexDirection: 'row', marginTop: 10, marginHorizontal: -4 }}>
        <Btn2 t={saved ? 'Quitar de guardados' : 'Guardar'} c="#E3EAEE" tc="#14212B" on={onSave} />
        {onPrint && <Btn2 t="Imprimir" c="#E3EAEE" tc="#14212B" on={onPrint} />}
        <Btn2 t="Ocultar" c="#FDE2E2" tc="#D32F2F" on={onHide} />
      </View>
      {onVeto && <View style={{ flexDirection: 'row', marginTop: 4, marginHorizontal: -4 }}><Btn2 t="Vetar barrio o zona" c="#FDE2E2" tc="#B3261E" on={onVeto} /></View>}
    </View>
  );
}

// ===== Zonas, barrios y vetos =====
const sinTilde = (v: string) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Lista de barrios con buscador
export function BarrioPicker({ visible, onClose, onPick, titulo }: any) {
  const [lista, setLista] = useState<any[]>([]);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (!visible || lista.length) return;
    sb.from('barrios').select('name,zones(name)').eq('active', true).order('name').then(({ data }: any) => setLista(data || []));
  }, [visible]);
  const f = lista.filter((b) => sinTilde(b.name).includes(sinTilde(q)));
  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F3F6F8', paddingTop: 40 }}>
        <View style={[s.row, { paddingHorizontal: 16 }]}>
          <Text style={s.h}>{titulo || 'Elige tu barrio'}</Text>
          <T onPress={onClose}><Text style={{ color: '#5B6B77', fontWeight: '700' }}>Cerrar</Text></T>
        </View>
        <TextInput value={q} onChangeText={setQ} placeholder="Busca tu barrio…" style={{ margin: 16, padding: 12, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD6DC', fontSize: 16 }} />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
          {f.map((b) => (
            <T key={b.name} onPress={() => onPick(b.name)} style={[s.card, { paddingVertical: 12 }]}>
              <Text style={{ fontWeight: '700' }}>{b.name}</Text>
              <Text style={{ color: '#5B6B77', fontSize: 12 }}>{b.zones?.name}</Text>
            </T>))}
          {!f.length && <Text style={{ color: '#5B6B77' }}>No encontramos ese barrio. Escríbenos y lo agregamos.</Text>}
        </ScrollView>
      </View>
    </Modal>
  );
}

// Vetar el barrio o la zona de un pedido (comercio y repartidor). El veto solo vale para quien lo pone.
export function VetoModal({ order, onClose }: any) {
  const [tipo, setTipo] = useState('barrio');
  const [dias, setDias] = useState(7);
  const [motivo, setMotivo] = useState('');
  const [zona, setZona] = useState<any>(null);
  useEffect(() => {
    setTipo('barrio'); setDias(7); setMotivo(''); setZona(null);
    if (!order?.barrio) return;
    sb.from('barrios').select('zone_id,zones(name)').ilike('name', String(order.barrio).trim()).limit(1)
      .then(({ data }: any) => setZona(data?.[0] ? { id: data[0].zone_id, name: data[0].zones?.name } : null));
  }, [order?.id]);
  async function vetar() {
    const { error } = await sb.rpc('create_veto', { p_kind: tipo, p_barrio: tipo === 'barrio' ? order.barrio : null, p_zone: tipo === 'zone' ? zona?.id : null, p_reason: 'Otro', p_note: motivo, p_days: dias, p_order: order.id });
    if (error) return say(error);
    Alert.alert('Listo', tipo === 'barrio' ? `Vetaste el barrio ${order.barrio} por ${dias} días.` : `Vetaste la zona ${zona?.name} por ${dias} días.`);
    onClose();
  }
  return (
    <Modal visible={!!order} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000A', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', marginBottom: 8 }}>Vetar barrio o zona</Text>
          <Segmento v={tipo} set={setTipo} items={[['barrio', `Barrio ${order?.barrio || ''}`], ...(zona ? [['zone', `Zona ${zona.name}`]] : [])]} />
          <Text style={{ fontWeight: '700', marginBottom: 6 }}>Vetar por</Text>
          <Segmento v={dias} set={setDias} items={[[3, '3 días'], [7, '7 días'], [15, '15 días'], [30, '30 días']]} />
          <TextInput value={motivo} onChangeText={setMotivo} placeholder="Motivo (opcional)" multiline style={{ borderWidth: 1, borderColor: '#CBD6DC', borderRadius: 10, padding: 10, minHeight: 60, marginBottom: 8 }} />
          <Text style={{ color: '#5B6B77', fontSize: 12, marginBottom: 8 }}>Este veto solo vale para ti. Durante esos días no recibirás ni harás domicilios a ese lugar. Puedes quitarlo cuando quieras.</Text>
          <Btn t="Vetar" c="#B3261E" on={vetar} />
          <Btn t="Cancelar" c="#7A8A94" on={onClose} />
        </View>
      </View>
    </Modal>
  );
}

// Comercio: su zona y los barrios donde no hace domicilios
export function ConfigComercioModal({ visible, store, onClose, onSaved }: any) {
  const [zones, setZones] = useState<any[]>([]);
  const [zid, setZid] = useState<string | null>(null);
  const [bar, setBar] = useState<string[]>([]);
  const [pick, setPick] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setZid(store?.zone_id || null); setBar(store?.no_delivery_barrios || []);
    sb.from('zones').select('id,name').eq('active', true).order('sort').then(({ data }: any) => setZones(data || []));
  }, [visible]);
  async function guardar() {
    const { data, error } = await sb.from('stores').update({ zone_id: zid, no_delivery_barrios: bar }).eq('id', store.id).select().single();
    if (error) return say(error);
    onSaved && onSaved(data); onClose();
  }
  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F3F6F8', paddingTop: 40 }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Text style={s.h}>Zona y barrios sin domicilio</Text>
          <Text style={{ fontWeight: '700', marginVertical: 6 }}>Zona de mi tienda</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {zones.map((z) => (
              <T key={z.id} onPress={() => setZid(z.id)} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, backgroundColor: zid === z.id ? G : '#E3EAEE', marginRight: 8, marginBottom: 8 }}>
                <Text style={{ color: zid === z.id ? '#fff' : '#3B4C58', fontWeight: '700' }}>{z.name}</Text>
              </T>))}
          </View>
          <Text style={{ fontWeight: '700', marginTop: 10, marginBottom: 6 }}>Barrios donde NO hago domicilios</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {bar.map((b) => (
              <T key={b} onPress={() => setBar(bar.filter((x) => x !== b))} style={{ backgroundColor: '#FDE2E2', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, marginBottom: 6 }}>
                <Text style={{ color: '#B3261E', fontWeight: '700' }}>{b}  ✕</Text>
              </T>))}
          </View>
          <Btn t="Agregar barrio" c="#5B6B77" on={() => setPick(true)} />
          <Text style={{ color: '#5B6B77', fontSize: 12, marginVertical: 8 }}>Tus clientes verán este aviso en tu tienda y no podrán pedir desde esos barrios.</Text>
          <Btn t="Guardar" on={guardar} />
          <Btn t="Cerrar" c="#7A8A94" on={onClose} />
        </ScrollView>
        <BarrioPicker visible={pick} titulo="Barrio sin domicilio" onClose={() => setPick(false)} onPick={(b: string) => { if (!bar.includes(b)) setBar([...bar, b]); setPick(false); }} />
      </View>
    </Modal>
  );
}

// Repartidor: sus zonas, los barrios donde no va y sus vetos activos
export function ConfigRepartidorModal({ visible, cfg, onClose, onSaved }: any) {
  const [zones, setZones] = useState<any[]>([]);
  const [zs, setZs] = useState<string[]>([]);
  const [bar, setBar] = useState<string[]>([]);
  const [pick, setPick] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setZs(cfg.zones || []); setBar(cfg.barrios || []);
    sb.from('zones').select('id,name').eq('active', true).order('sort').then(({ data }: any) => setZones(data || []));
  }, [visible]);
  async function guardar() {
    const a = await sb.rpc('set_courier_zones', { p_zones: zs });
    if (a.error) return say(a.error);
    const b = await sb.rpc('set_courier_blocked_barrios', { p_barrios: bar });
    if (b.error) return say(b.error);
    onSaved && onSaved(); onClose();
  }
  async function quitarVeto(id: string) {
    const { error } = await sb.rpc('lift_veto', { p_id: id });
    if (error) return say(error);
    onSaved && onSaved();
  }
  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F3F6F8', paddingTop: 40 }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Text style={s.h}>Mi zona de trabajo</Text>
          <Text style={{ color: '#5B6B77', marginBottom: 8 }}>Solo recibirás domicilios de las zonas que actives. Si no activas ninguna, recibes de todas.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {zones.map((z) => { const on = zs.includes(z.id); return (
              <T key={z.id} onPress={() => setZs(on ? zs.filter((x) => x !== z.id) : [...zs, z.id])} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, backgroundColor: on ? G : '#E3EAEE', marginRight: 8, marginBottom: 8 }}>
                <Text style={{ color: on ? '#fff' : '#3B4C58', fontWeight: '700' }}>{z.name}</Text>
              </T>); })}
          </View>
          <Text style={{ fontWeight: '700', marginTop: 10, marginBottom: 6 }}>Barrios donde NO voy</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {bar.map((b) => (
              <T key={b} onPress={() => setBar(bar.filter((x) => x !== b))} style={{ backgroundColor: '#FDE2E2', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, marginRight: 6, marginBottom: 6 }}>
                <Text style={{ color: '#B3261E', fontWeight: '700' }}>{b}  ✕</Text>
              </T>))}
          </View>
          <Btn t="Agregar barrio" c="#5B6B77" on={() => setPick(true)} />
          {!!(cfg.vetos || []).length && <Text style={{ fontWeight: '700', marginTop: 12, marginBottom: 6 }}>Mis vetos activos</Text>}
          {(cfg.vetos || []).map((v: any) => (
            <View key={v.id} style={[s.card, s.row]}>
              <Text numberOfLines={2} style={{ flex: 1, marginRight: 8 }}>{v.kind === 'zone' ? `Zona ${v.zones?.name || ''}` : `Barrio ${v.barrio}`} · hasta {new Date(v.ends_at).toLocaleDateString('es-CO')}</Text>
              <T onPress={() => quitarVeto(v.id)}><Text style={{ color: '#B3261E', fontWeight: '800' }}>Quitar</Text></T>
            </View>))}
          <View style={{ height: 10 }} />
          <Btn t="Guardar" on={guardar} />
          <Btn t="Cerrar" c="#7A8A94" on={onClose} />
        </ScrollView>
        <BarrioPicker visible={pick} titulo="Barrio donde no voy" onClose={() => setPick(false)} onPick={(b: string) => { if (!bar.includes(b)) setBar([...bar, b]); setPick(false); }} />
      </View>
    </Modal>
  );
}
