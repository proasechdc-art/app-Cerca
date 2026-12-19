import React, { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, Switch, ScrollView, Alert, Image, Linking, Modal, TextInput, TouchableOpacity as T } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { supabase as sb } from './supabase';
import { Etiqueta, MunicipiosModal, VEH } from './entregas';
import { DineroCard } from './dinero';
import { AlarmaOferta } from './alarma';
import { BotonPanico } from './panico';
import { s, G, N, O, B, DEF, RT, money, say, ago, shortId, isToday, km, useOrders, Ico, Btn, Btn2, Logo, TabBar, Perfil, useFlags, Segmento, TarjetaHist, VetoModal, ConfigRepartidorModal, MiNota, ChatPedido } from './ui';

const BarrioTag = ({ b }: any) => (b ? <Text style={{ backgroundColor: '#FFF1E0', color: '#B35A00', fontWeight: '700', fontSize: 12, paddingHorizontal: 8, borderRadius: 8, overflow: 'hidden' }}> {'Barrio ' + b} </Text> : null);
const Propina = ({ o }: any) => (o?.tip > 0 ? <Text style={{ color: G, fontWeight: '800', fontSize: 12 }}>🎁 Incluye propina del cliente: +{money(o.tip)}</Text> : null);

function MapaVivo({ visible, onClose, destino, titulo, detalle, pos }: any) {
  const ref = useRef<any>(null);
  const d = pos && destino ? km(pos, destino) : null; // km en línea recta
  const calles = d != null ? d * 1.25 : null;
  const cerca = d != null && d <= 0.15;
  const dist = calles == null ? '…' : calles < 1 ? Math.max(10, Math.round(calles * 100) * 10) + ' m' : calles.toFixed(1).replace('.', ',') + ' km';
  const min = calles == null ? '' : Math.max(1, Math.round((calles / 18) * 60)) + ' min';
  useEffect(() => {
    if (visible && pos && destino && ref.current) ref.current.fitToCoordinates([pos, destino], { edgePadding: { top: 140, bottom: 220, left: 60, right: 60 }, animated: true });
  }, [visible, pos?.latitude, pos?.longitude]);
  if (!destino) return null;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <MapView ref={ref} style={{ flex: 1 }} showsUserLocation followsUserLocation={false} initialRegion={{ ...(pos || destino), latitudeDelta: 0.02, longitudeDelta: 0.02 }}>
          <Marker coordinate={destino} title={titulo} />
          {pos && <Polyline coordinates={[pos, destino]} strokeColor={B} strokeWidth={4} lineDashPattern={[8, 8]} />}
        </MapView>
        <View style={{ position: 'absolute', top: 40, left: 12, right: 12, backgroundColor: cerca ? G : N, borderRadius: 14, padding: 12 }}>
          <Text style={{ color: '#fff', fontWeight: '900' }}>{cerca ? '¡Ya casi llegas! ' + dist : titulo}</Text>
          {!!detalle && <Text style={{ color: '#D5E6EE', fontSize: 12 }}>{detalle}</Text>}
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16 }}>
          <Text style={{ fontSize: 22, fontWeight: '900', color: cerca ? G : N }}>{dist} <Text style={{ fontSize: 13, fontWeight: '400', color: '#777' }}>{min ? '· unos ' + min : ''}</Text></Text>
          <Btn t="Seguir en Google Maps (con voz)" c="#1E6BFF" on={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destino.latitude},${destino.longitude}&travelmode=driving`)} />
          <Btn t="Cerrar mapa" c="#7A8A94" on={onClose} />
        </View>
      </View>
    </Modal>
  );
}

export function Repartidor({ me, email }: any) {
  const [orders, reload] = useOrders();
  const [tab, setTab] = useState('pedidos');
  const { flags, mark, hideMany } = useFlags(me.id);
  const [vista, setVista] = useState('ofertas');
  const [pedirCodigo, setPedirCodigo] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [cmsg, setCmsg] = useState('');
  const [vetoOrder, setVetoOrder] = useState<any>(null);
  const [cfgOpen, setCfgOpen] = useState(false);
  const [cfg, setCfg] = useState<any>({ zones: [], barrios: [], vetos: [], munis: [], muniIds: [] });
  const [inter, setInter] = useState(!!me.intermunicipal);
  const [munOpen, setMunOpen] = useState(false);
  const veh = me.vehicle_type || 'moto';
  const [bmap, setBmap] = useState<any>({});
  const cargarCfg = useCallback(async () => {
    const [z, b, v, bm, cm] = await Promise.all([
      sb.from('courier_zones').select('zone_id').eq('courier_id', me.id),
      sb.from('courier_blocked_barrios').select('barrio').eq('courier_id', me.id),
      sb.from('vetoes').select('id,kind,barrio,zone_id,ends_at,zones(name)').eq('created_by', me.id).is('lifted_at', null).gt('ends_at', new Date().toISOString()),
      sb.from('barrios').select('name,zone_id').eq('active', true),
      sb.from('courier_municipios').select('municipio_id,municipios(name)').eq('courier_id', me.id)]);
    const mp: any = {};
    (bm.data || []).forEach((x: any) => { mp[String(x.name).trim().toLowerCase()] = x.zone_id; });
    setCfg({ zones: (z.data || []).map((x: any) => x.zone_id), barrios: (b.data || []).map((x: any) => x.barrio), vetos: v.data || [], munis: (cm.data || []).map((x: any) => x.municipios?.name).filter(Boolean), muniIds: (cm.data || []).map((x: any) => x.municipio_id) });
    setBmap(mp);
  }, [me.id]);
  useEffect(() => { cargarCfg(); }, [cargarCfg]);
  const [online, setOnline] = useState(false);
  const [pos, setPos] = useState<any>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [fotoLugar, setFotoLugar] = useState<string | null>(null);
  const [bal, setBal] = useState<any>(null);
  const [movs, setMovs] = useState<any[]>([]);
  const [liqs, setLiqs] = useState<any[]>([]);
  const [rating, setRating] = useState('—');
  const mapRef = useRef<any>(null);
  // Ganancias: ocultar/ver y total por período
  const [ocultas, setOcultas] = useState(false);
  const [periodo, setPeriodo] = useState('mes');
  const [totPer, setTotPer] = useState<{ total: number; n: number } | null>(null);
  const [mapaSat, setMapaSat] = useState(false);
  const [navVivo, setNavVivo] = useState<any>(null);
  useEffect(() => { AsyncStorage.getItem('gan_ocultas_' + me.id).then((v) => setOcultas(v === '1')).catch(() => {}); }, [me.id]);
  const cambiarOcultas = () => { const n = !ocultas; setOcultas(n); AsyncStorage.setItem('gan_ocultas_' + me.id, n ? '1' : '0').catch(() => {}); };
  const mm = (v: number) => (ocultas ? '••••••' : money(v));
  const desdePeriodo = (p: string) => {
    const d = new Date();
    if (p === 'semana') d.setDate(d.getDate() - 7);
    else if (p === 'mes') { d.setDate(1); d.setHours(0, 0, 0, 0); }
    else if (p === 'trimestre') d.setMonth(d.getMonth() - 3);
    else if (p === 'semestre') d.setMonth(d.getMonth() - 6);
    else { d.setMonth(0, 1); d.setHours(0, 0, 0, 0); }
    return d.toISOString();
  };
  const TITULO_PER: any = { semana: 'Últimos 7 días', mes: 'Este mes', trimestre: 'Últimos 3 meses', semestre: 'Últimos 6 meses', anio: 'Este año' };
  const centered = useRef(false);
  const activeRef = useRef<any>(null);
  const active = orders.find((o) => o.courier_id === me.id && o.status === 'on_way');
  activeRef.current = active;
  const loadFin = useCallback(async () => {
    const [b, m, l, r] = await Promise.all([
      sb.rpc('my_balance'),
      sb.from('ledger_entries').select('*').order('created_at', { ascending: false }).limit(30),
      sb.from('settlements').select('*').order('created_at', { ascending: false }).limit(10),
      sb.rpc('my_rating'),
    ]);
    setBal(b.data); setMovs(m.data || []); setLiqs(l.data || []);
    setRating(r.data?.stars ? String(r.data.stars).replace('.', ',') : 'Nuevo');
  }, []);
  useEffect(() => { loadFin(); }, [tab, orders.length]);
  useEffect(() => {
    if (tab !== 'ganancias') return;
    let vivo = true;
    sb.from('ledger_entries').select('amount').eq('kind', 'courier_earning').gte('created_at', desdePeriodo(periodo)).limit(5000)
      .then(({ data }: any) => { if (vivo) setTotPer({ total: (data || []).reduce((a: number, m: any) => a + (m.amount || 0), 0), n: (data || []).length }); });
    return () => { vivo = false; };
  }, [tab, periodo, orders.length]);
  useEffect(() => {
    if (!online) { centered.current = false; return; }
    let sub: any; let dead = false;
    (async () => {
      const p = await Location.requestForegroundPermissionsAsync();
      if (p.status !== 'granted') { Alert.alert('Activa la ubicación', 'Sin ubicación no puedes recibir pedidos.'); setOnline(false); return; }
      try {
        sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 4000, distanceInterval: 8 }, (l) => {
          const c = { latitude: l.coords.latitude, longitude: l.coords.longitude };
          setPos(c);
          if (!centered.current) { centered.current = true; mapRef.current?.animateToRegion({ ...c, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 500); }
          const ac = activeRef.current;
          if (ac) sb.from('orders').update({ courier_lat: c.latitude, courier_lng: c.longitude }).eq('id', ac.id).then(() => {});
        });
        if (dead) sub.remove();
      } catch (e) { say(e); }
    })();
    return () => { dead = true; sub?.remove(); };
  }, [online]);
  async function accept(id: string) {
    const ped = orders.find((x) => x.id === id);
    if (ped?.payment_method === 'cash') {
      const { data: b } = await sb.rpc('my_balance');
      setBal(b);
      const saldo = (b?.courier_earnings_pending || 0) - (b?.cash_pending || 0);
      if (saldo < Number(ped.total || 0)) {
        Alert.alert('Saldo insuficiente', `Este pedido es en efectivo por ${money(ped.total)} y tu saldo disponible es ${money(Math.max(saldo, 0))}. Cuando Cerquita te liquide o acumules más ganancias podrás tomar pedidos en efectivo de ese valor.`);
        return;
      }
    }
    const { data, error } = await sb.from('orders').update({ courier_id: me.id, status: 'on_way', courier_lat: pos?.latitude, courier_lng: pos?.longitude })
      .eq('id', id).is('courier_id', null).eq('status', 'ready').select();
    if (error) return say(error);
    if (!data?.length) Alert.alert('Ya no está disponible', 'Otro repartidor lo tomó.');
    reload();
  }
  async function yaLlegue() {
    if (!active) return;
    const { error } = await sb.rpc('courier_arrived', { p_order: active.id });
    if (error) return say(error);
    reload();
  }
  async function verFoto(path: string) {
    const { data, error } = await sb.storage.from('entregas').createSignedUrl(path, 600);
    if (error || !data?.signedUrl) return say(error || 'No se pudo abrir la foto');
    setFotoLugar(data.signedUrl);
  }
  const abrirMapa = (lat: number, lng: number) => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`);
  async function done(id: string) { const { error } = await sb.from('orders').update({ status: 'delivered' }).eq('id', id); if (error) say(error); reload(); loadFin(); }
  // Confirma la entrega con el código de 4 números que le da el cliente
  async function confirmarEntrega(cod: string) {
    if (!active) return;
    setCmsg('');
    const { data, error } = await sb.rpc('confirm_delivery', { p_order: active.id, p_code: cod.trim() });
    if (error) { say(error); return; }
    if (data === 'ok') { setPedirCodigo(false); setCodigo(''); reload(); loadFin(); return; }
    if (data === 'bloqueado') { setCmsg('Demasiados intentos. Comunícate con el administrador de Cerquita.'); return; }
    setCmsg(`Código incorrecto. Te quedan ${String(data).split(':')[1]} intentos.`);
  }
  const pend = bal?.courier_earnings_pending || 0, cash = bal?.cash_pending || 0, neto = pend - cash;
  // REGLA: un pedido en efectivo solo se ofrece al repartidor cuyo saldo disponible
  // (ganancias que Cerquita aún no le ha liquidado, menos el efectivo que ya tiene por entregar)
  // sea igual o mayor al valor del pedido. Los pedidos con pago electrónico se ofrecen a todos.
  const saldoOk = (o: any) => o.payment_method !== 'cash' || neto >= Number(o.total || 0);
  // Solo se ofrecen pedidos de mis zonas, sin los barrios que excluí ni los que vetó el propio repartidor
  const okZona = (o: any) => {
    const zid = o.stores?.zone_id;
    const b = String(o.barrio || '').trim().toLowerCase();
    if (cfg.zones.length && zid && !cfg.zones.includes(zid)) return false;
    if (b && cfg.barrios.some((x: string) => String(x).trim().toLowerCase() === b)) return false;
    if (b && cfg.vetos.some((v: any) => (v.kind === 'barrio' && String(v.barrio || '').trim().toLowerCase() === b) || (v.kind === 'zone' && bmap[b] === v.zone_id))) return false;
    return true;
  };
  // Solo se ofrecen los pedidos que sirven para mi vehículo: grande = carro; intermunicipal = moto o carro con la opción activada;
  // normal = bicicleta (hasta 3 km) o moto
  const okVeh = (o: any) => {
    const dt = o.delivery_type || 'normal';
    if (dt === 'grande') return veh === 'carro';
    if (dt === 'intermunicipal') return veh !== 'bicicleta' && inter && cfg.munis.includes(o.dest_municipio);
    if (veh === 'carro') return false;
    if (veh === 'bicicleta' && o.stores?.lat != null && o.dest_lat != null) return km({ latitude: o.stores.lat, longitude: o.stores.lng }, { latitude: o.dest_lat, longitude: o.dest_lng }) <= 3;
    return true;
  };
  const libres = orders.filter((o) => o.status === 'ready' && !o.courier_id && !hidden.includes(o.id)).filter(okZona).filter(okVeh);
  const avail = libres.filter(saldoOk);
  const bloqueados = libres.length - avail.length;
  const entregas = orders.filter((o) => o.courier_id === me.id && o.status === 'delivered');
  const entregasHoy = entregas.filter((o) => isToday(o.created_at)).length;
  const gananciasHoy = movs.filter((m) => m.kind === 'courier_earning' && isToday(m.created_at)).reduce((a, m) => a + m.amount, 0);
  const line: any[] = [];
  if (active) {
    if (pos) line.push(pos);
    if (active.stores?.lat != null) line.push({ latitude: active.stores.lat, longitude: active.stores.lng });
    if (active.dest_lat != null) line.push({ latitude: active.dest_lat, longitude: active.dest_lng });
  }
  const KL: any = { courier_earning: 'Ganancia por domicilio', courier_cash_pending: 'Efectivo recibido por conciliar', adjustment: 'Ajuste por reclamo' };
  let body: any;
  if (tab === 'mapa') body = (
    <MapView ref={mapRef} style={{ flex: 1 }} userInterfaceStyle="light" mapType={mapaSat ? 'hybrid' : 'standard'} initialRegion={pos ? { ...pos, latitudeDelta: 0.03, longitudeDelta: 0.03 } : DEF} showsUserLocation>
      {avail.map((o) => o.stores?.lat != null && <Marker key={o.id} coordinate={{ latitude: o.stores.lat, longitude: o.stores.lng }} title={o.stores.name} description={`Ganas ${money(o.courier_earnings || 0)}`} pinColor={O} />)}
      {active?.stores?.lat != null && <Marker coordinate={{ latitude: active.stores.lat, longitude: active.stores.lng }} title={active.stores.name} description="Recoger aquí" pinColor={O} />}
      {active?.dest_lat != null && <Marker coordinate={{ latitude: active.dest_lat, longitude: active.dest_lng }} title="Entregar aquí" pinColor={G} />}
      {line.length > 1 && <Polyline coordinates={line} strokeColor={B} strokeWidth={5} />}
    </MapView>
  );
  if (tab === 'mapa') body = (
    <View style={{ flex: 1 }}>
      {body}
      <T onPress={() => setMapaSat(!mapaSat)} style={{ position: 'absolute', top: 12, right: 12, backgroundColor: '#fff', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, elevation: 4 }}><Text style={{ fontWeight: '800', color: N }}>{mapaSat ? 'Mapa' : 'Sat.'}</Text></T>
    </View>
  );
  else if (tab === 'ganancias') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <View style={[s.row, { marginBottom: 8 }]}>
        <Text style={[s.h, { marginBottom: 0 }]}>Ganancias</Text>
        <T onPress={cambiarOcultas} style={{ backgroundColor: ocultas ? G : '#E5E9EC', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18 }}><Text style={{ fontWeight: '800', color: ocultas ? '#fff' : N }}>{ocultas ? 'Ver ganancias' : 'Ocultar ganancias'}</Text></T>
      </View>
      <View style={s.card}>
        <View style={s.row}><Text>Ganancias acumuladas</Text><Text style={{ fontWeight: '900', color: G }}>{mm(pend)}</Text></View>
        <View style={[s.row, { marginTop: 4 }]}><Text>Efectivo pendiente</Text><Text style={{ fontWeight: '900', color: O }}>- {mm(cash)}</Text></View>
        <View style={[s.row, { marginTop: 10 }]}><Text style={{ fontWeight: '900', color: N }}>{neto >= 0 ? 'Pago neto' : 'Debes entregar'}</Text><Text style={{ fontWeight: '900', fontSize: 20, color: neto >= 0 ? G : '#D32F2F' }}>{mm(Math.abs(neto))}</Text></View>
      </View>
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 12 }}>El efectivo pendiente es el dinero de los pedidos en efectivo que debes entregar a Cerquita. Se descuenta en tu liquidación.</Text>
      <Text style={s.h}>Mis ganancias por período</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        {[['semana', 'Semana'], ['mes', 'Mes'], ['trimestre', 'Trimestre'], ['semestre', 'Semestre'], ['anio', 'Año']].map(([k, l]) => (
          <T key={k} onPress={() => setPeriodo(k)} style={[s.chip2, periodo === k && { backgroundColor: G, borderColor: G }]}><Text style={{ fontWeight: '800', color: periodo === k ? '#fff' : N }}>{l}</Text></T>))}
      </View>
      <View style={[s.card, { marginBottom: 14 }]}>
        <Text style={{ color: '#6B7A85' }}>{TITULO_PER[periodo]}</Text>
        <Text style={{ fontSize: 28, fontWeight: '900', color: G, marginVertical: 4 }}>{totPer ? mm(totPer.total) : 'Calculando…'}</Text>
        <Text style={{ color: '#555' }}>{totPer ? `${totPer.n} domicilio${totPer.n === 1 ? '' : 's'}` : ' '}</Text>
      </View>
      <Text style={s.h}>Movimientos</Text>
      {!movs.length && <Text style={{ marginBottom: 10 }}>Aún no tienes movimientos. Aparecen al entregar pedidos.</Text>}
      {movs.map((m) => (
        <View key={m.id} style={[s.card, s.row]}>
          <View style={{ flex: 1 }}><Text style={s.b}>{KL[m.kind] || m.kind}</Text><Text style={{ color: '#888', fontSize: 11 }}>{ago(m.created_at)}</Text></View>
          <Text style={{ fontWeight: '900', color: m.kind === 'courier_earning' ? G : O }}>{m.kind === 'courier_earning' ? '+' : '-'} {mm(Math.abs(m.amount))}</Text>
        </View>))}
      <DineroCard me={me} esRepartidor nombre={me?.name} />
      <Text style={[s.h, { marginTop: 8 }]}>Mis liquidaciones</Text>
      {!liqs.length && <Text>Aún no tienes liquidaciones.</Text>}
      {liqs.map((l) => (
        <View key={l.id} style={[s.card, s.row]}>
          <View><Text style={s.b}>Neto {mm(l.net_amount)}</Text><Text style={{ color: '#888', fontSize: 11 }}>Ganancias {mm(l.gross_amount)} - efectivo {mm(l.cash_applied)} · {ago(l.created_at)}</Text></View>
          <Text style={{ fontWeight: '800', color: l.status === 'PAGADA' ? G : O }}>{l.status}</Text>
        </View>))}
    </ScrollView>
  );
  else if (tab === 'perfil') body = <Perfil me={me} email={email} />;
  else body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <View style={[s.card, { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E9EC' }]}>
        <View style={{ alignItems: 'center' }}><Text style={s.big}>{entregasHoy}</Text><Text style={s.small}>Pedidos hoy</Text></View>
        <View style={{ alignItems: 'center' }}><Text style={s.big}>{money(gananciasHoy)}</Text><Text style={s.small}>Ganancias hoy</Text></View>
        <View style={{ alignItems: 'center' }}><Text style={s.big}>{rating === 'Nuevo' || rating === '—' ? 'Nuevo' : `★ ${rating}`}</Text><Text style={s.small}>Calificación</Text></View>
      </View>
      <MiNota />
      <Segmento v={vista} set={setVista} items={[['ofertas', 'Pedidos'], ['historial', 'Historial'], ['guardados', 'Guardados']]} />
      {vista !== 'ofertas' && (() => {
        const FIN = ['delivered', 'cancelled'];
        const fl = (o: any) => flags[o.id] || {};
        const mias = orders.filter((o) => o.courier_id === me.id && FIN.includes(o.status));
        const hist = mias.filter((o) => !fl(o).hidden && !fl(o).saved);
        const guard = mias.filter((o) => fl(o).saved && !fl(o).hidden);
        const lista = vista === 'historial' ? hist : guard;
        return (<>
          {vista === 'historial' && hist.length > 0 && <Btn t="Ocultar todos" c="#D32F2F" on={() => hideMany(hist.map((o) => o.id))} />}
          {!lista.length && <Text style={{ color: '#5B6B77' }}>{vista === 'historial' ? 'No hay pedidos en el historial.' : 'No has guardado pedidos.'}</Text>}
          {lista.map((o) => (
            <TarjetaHist key={o.id} o={o} titulo={o.stores?.name || 'Pedido'} detalle={`${ago(o.delivered_at || o.status_at || o.created_at)} · ${o.status === 'delivered' ? 'Ganaste ' + money(o.courier_earnings || 0) : 'Cancelado'}`}
              saved={!!fl(o).saved} onSave={() => mark(o.id, !fl(o).saved, false)} onHide={() => mark(o.id, false, true)} onVeto={o.barrio ? () => setVetoOrder(o) : undefined} />
          ))}
          <Text style={{ color: '#5B6B77', fontSize: 12, marginTop: 6 }}>Nada se borra: los pedidos quedan guardados en el sistema. Ocultar solo los quita de esta lista.</Text>
        </>);
      })()}
      <VetoModal order={vetoOrder} onClose={() => { setVetoOrder(null); cargarCfg(); }} />
      <ConfigRepartidorModal visible={cfgOpen} cfg={cfg} onClose={() => setCfgOpen(false)} onSaved={cargarCfg} />
      {vista === 'ofertas' && (<>
        <View style={[s.card, { marginBottom: 10 }]}>
          <Text style={{ fontWeight: '800' }}>Mi zona de trabajo</Text>
          <Text numberOfLines={2} style={{ color: '#5B6B77', marginVertical: 4 }}>{cfg.zones.length ? `${cfg.zones.length} zona(s) activa(s)` : 'Recibes pedidos de todas las zonas'}{cfg.barrios.length ? ` · ${cfg.barrios.length} barrio(s) que no cubres` : ''}</Text>
          <Btn t="Cambiar mi zona y barrios" c="#5B6B77" on={() => setCfgOpen(true)} />
        </View>
        <View style={[s.card, { marginBottom: 10 }]}>
          <Text style={{ fontWeight: '800' }}>Mi vehículo: {VEH[veh] || veh}</Text>
          <Text style={{ color: '#5B6B77', marginVertical: 4 }}>{veh === 'bicicleta' ? 'Recibes pedidos normales a menos de 3 km.' : veh === 'carro' ? 'Recibes pedidos de entrega grande.' : 'Recibes pedidos normales.'}{veh !== 'bicicleta' ? (inter ? ` · Entre municipios: ${cfg.munis.length} municipio(s)` : ' · Entre municipios: desactivado') : ''}</Text>
          {veh !== 'bicicleta' && <Btn t="Domicilios entre municipios" c="#6C4BD6" on={() => setMunOpen(true)} />}
        </View>
        <MunicipiosModal visible={munOpen} inter={inter} sel={cfg.muniIds} onClose={() => setMunOpen(false)} onSaved={(on: boolean) => { setInter(on); cargarCfg(); }} />
      {cash > 0 && <View style={{ backgroundColor: '#FFF3E0', borderRadius: 12, padding: 12, marginBottom: 10 }}><Text style={{ color: '#E65100', fontWeight: '800' }}>Efectivo pendiente por entregar: {money(cash)}</Text></View>}
      {!online && <Text style={{ marginVertical: 12, textAlign: 'center' }}>Estás desconectado. Activa "En línea" arriba para recibir pedidos.</Text>}
      {online && !pos && <Text style={{ marginVertical: 8 }}>Buscando tu ubicación…</Text>}
      {active && (
        <View style={s.card}>
          <View style={s.row}><Text style={s.h}>Entrega en curso</Text><View style={{ alignItems: 'flex-end' }}><Text style={{ color: G, fontWeight: '900', fontSize: 18 }}>{money(active.courier_earnings || 0)}</Text><Text style={s.small}>Tu ganancia</Text>{!!active.courier_commission_amount && <Text style={{ color: '#888', fontSize: 11 }}>Domicilio {money(active.delivery_fee || 0)} − comisión Cerquita {money(active.courier_commission_amount)}</Text>}</View></View>
          <Etiqueta o={active} />
          <View style={s.rowc}><Ico n="map-marker" c={O} z={20} /><Text style={{ marginLeft: 8, flex: 1 }}>1. Recoge en: {active.stores?.name} — {active.stores?.sin_direccion ? 'Sin dirección · ' : ''}{active.stores?.address} <BarrioTag b={active.stores?.barrio} /></Text></View>
          <View style={[s.rowc, { marginVertical: 6 }]}><Ico n="home-outline" c={B} z={20} /><Text style={{ marginLeft: 8, flex: 1 }}>2. Entrega en: {active.address} <BarrioTag b={active.barrio} /></Text></View>
          <Propina o={active} />
          <ChatPedido o={active} yo={me.id} otro="cliente" />
          {active.payment_method === 'cash' && <View style={{ backgroundColor: '#FFF3E0', borderRadius: 10, padding: 10, marginVertical: 6 }}><Text style={{ fontWeight: '800', color: '#E65100' }}>Cobra {money(active.total)} en efectivo al cliente</Text></View>}
          {active.stores?.lat != null && <Btn t="Ir al comercio (mapa en vivo)" c="#1E6BFF" on={() => setNavVivo({ destino: { latitude: active.stores.lat, longitude: active.stores.lng }, titulo: 'Yendo a recoger · ' + active.stores?.name, detalle: active.stores?.address })} />}
          {active.dest_lat != null && <Btn t="Ir al cliente (mapa en vivo)" c="#1E6BFF" on={() => setNavVivo({ destino: { latitude: active.dest_lat, longitude: active.dest_lng }, titulo: 'Yendo al cliente' + (active.barrio ? ' · Barrio ' + active.barrio : ''), detalle: active.address })} />}
          {!!active.dest_photo_path && <Btn t="Ver foto del lugar" c="#6C4BD6" on={() => verFoto(active.dest_photo_path)} />}
          {!!fotoLugar && <View><Image source={{ uri: fotoLugar }} style={{ width: '100%', height: 220, borderRadius: 12, marginTop: 8 }} /><Btn t="Cerrar foto" c="#7A8A94" on={() => setFotoLugar(null)} /></View>}
          {active.arrived_at
            ? <View style={{ backgroundColor: '#FFF3E0', borderRadius: 10, padding: 10, marginVertical: 6 }}><Text style={{ fontWeight: '800', color: '#E65100' }}>Llegaste a las {new Date(active.arrived_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}. El cliente ya fue avisado.</Text></View>
            : <Btn t="Ya llegué al destino" c={O} on={yaLlegue} />}
          <MapaVivo visible={!!navVivo} onClose={() => setNavVivo(null)} destino={navVivo?.destino} titulo={navVivo?.titulo} detalle={navVivo?.detalle} pos={pos} />
          <Btn t="Marcar como entregado" on={() => { setCodigo(''); setCmsg(''); setPedirCodigo(true); }} />
          <Modal visible={pedirCodigo} transparent animationType="fade" onRequestClose={() => setPedirCodigo(false)}>
            <View style={{ flex: 1, backgroundColor: '#000A', justifyContent: 'center', padding: 24 }}>
              <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', marginBottom: 6 }}>Código de entrega</Text>
                <Text style={{ color: '#5B6B77', marginBottom: 10 }}>Pídele al cliente su código de 4 números.</Text>
                <TextInput value={codigo} onChangeText={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4} placeholder="0000" style={{ borderWidth: 2, borderColor: G, borderRadius: 12, padding: 12, fontSize: 28, letterSpacing: 10, textAlign: 'center' }} />
                {!!cmsg && <Text style={{ color: '#B3261E', fontWeight: '700', marginTop: 8, textAlign: 'center' }}>{cmsg}</Text>}
                <View style={{ marginTop: 10 }}><Btn t="Confirmar entrega" on={() => (codigo.length === 4 ? confirmarEntrega(codigo) : setCmsg('Escribe los 4 números del código.'))} /></View>
                <Btn t="El cliente no tiene código" c="#5B6B77" on={() => confirmarEntrega('')} />
                <Btn t="Cancelar" c="#7A8A94" on={() => setPedirCodigo(false)} />
              </View>
            </View>
          </Modal>
          {!!active.barrio && <Btn t="Vetar barrio o zona" c="#B3261E" on={() => setVetoOrder(active)} />}
        </View>)}
      {online && !active && <>
        <Text style={s.h}>Ofertas de pedidos</Text>
        {avail.map((o) => (
          <View key={o.id} style={s.card}>
            <View style={s.row}>
              <View style={s.rowc}><View style={[s.avatarS, { backgroundColor: O }]}><Ico n="silverware-fork-knife" c="#fff" z={20} /></View><Text style={[s.b, { marginLeft: 10, marginBottom: 0 }]}>Pedido {shortId(o.id)}</Text></View>
              <View style={{ alignItems: 'flex-end' }}><Text style={{ color: G, fontWeight: '900', fontSize: 18 }}>{money(o.courier_earnings || 0)}</Text><Text style={s.small}>Ganas</Text>{!!o.courier_commission_amount && <Text style={{ color: '#888', fontSize: 11 }}>Domicilio {money(o.delivery_fee || 0)} − comisión Cerquita {money(o.courier_commission_amount)}</Text>}</View>
            </View>
            <Etiqueta o={o} />
            <View style={[s.rowc, { marginTop: 10 }]}><Ico n="map-marker" c={O} z={20} /><Text numberOfLines={2} style={{ marginLeft: 8, flex: 1 }}>{o.stores?.name} · {o.stores?.sin_direccion ? 'Sin dirección · ' : ''}{o.stores?.address} <BarrioTag b={o.stores?.barrio} /></Text></View>
            <View style={[s.rowc, { marginTop: 6 }]}><Ico n="home-outline" c={B} z={20} /><Text numberOfLines={2} style={{ marginLeft: 8, flex: 1 }}>{o.address} <BarrioTag b={o.barrio} /></Text></View>
            <Propina o={o} />
            <Text style={{ color: '#666', marginTop: 4 }}>{o.payment_method === 'cash' ? `Cobrar al cliente: ${money(o.total)} en efectivo` : 'Pago electrónico: no cobras al cliente'}{pos && o.stores?.lat != null ? ` · ${km(pos, { latitude: o.stores.lat, longitude: o.stores.lng }).toFixed(1)} km al comercio` : ''}</Text>
            <View style={{ flexDirection: 'row', marginTop: 10, marginHorizontal: -4 }}>
              <Btn2 t="Rechazar" c="#FDE2E2" tc="#D32F2F" on={() => setHidden([...hidden, o.id])} />
              <Btn2 t="Aceptar" on={() => accept(o.id)} />
            </View>
          </View>))}
        {bloqueados > 0 && <View style={{ backgroundColor: '#FFF3E0', borderRadius: 12, padding: 12, marginBottom: 10 }}><Text style={{ color: '#E65100', fontWeight: '700' }}>{bloqueados === 1 ? 'Hay 1 pedido en efectivo que no puedes tomar' : `Hay ${bloqueados} pedidos en efectivo que no puedes tomar`}: tu saldo disponible ({money(Math.max(neto, 0))}) es menor al valor del pedido.</Text></View>}
        {!avail.length && <Text>Todavía no hay pedidos listos. Aparecen aquí cuando el comercio los marca como "Listo para recoger".</Text>}
      </>}
      </>)}
    </ScrollView>
  );
  return (
    <View style={{ flex: 1 }}>
      <View style={[s.row, { padding: 14 }]}>
        <Logo k={0.85} />
        <View style={s.pill}><Switch value={online} onValueChange={setOnline} trackColor={{ true: G }} /><Text style={{ fontWeight: '700' }}>{online ? 'En línea' : 'Desconectado'}</Text></View>
      </View>
      <View style={{ flex: 1 }}>{body}</View>
      <AlarmaOferta
        oferta={online && !active ? avail[0] || null : null}
        km={pos && avail[0]?.stores?.lat != null ? km(pos, { latitude: avail[0].stores.lat, longitude: avail[0].stores.lng }) : null}
        onAceptar={() => accept(avail[0].id)}
        onRechazar={() => setHidden([...hidden, avail[0].id])}
      />
      <TabBar tabs={RT} tab={tab} go={setTab} />
      <BotonPanico rol="repartidor" nombre={me?.name || ''} />
    </View>
  );
}