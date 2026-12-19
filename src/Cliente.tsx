import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity as T, ScrollView, Alert, Linking, Image, Share, Modal } from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';
import { supabase as sb } from './supabase';
import { TipoEntrega } from './entregas';
import { s, G, N, O, CATS, MAS, CT, catOf, Foto, tomarFotoLugar, money, say, ago, shortId, itemsTxt, info, getPos, useOrders, Ico, Btn, Btn2, Inp, Vacio, Logo, Bell, TabBar, Perfil, OrderMap, Stars, Track, BarrioPicker, ETIQ_CLI, NotaRepartidor, Sello, ChatPedido, LlegaEn } from './ui';

export function Cliente({ me, email }: any) {
  const [orders, reload] = useOrders();
  const [tab, setTab] = useState('inicio');
  const [stores, setStores] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [ly, setLy] = useState<any>(null); const [usarPts, setUsarPts] = useState(false); const [verPts, setVerPts] = useState(false);
  const [sellos, setSellos] = useState<string[]>([]);
  const [favs, setFavs] = useState<string[]>([]);
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [store, setStore] = useState<any>(null);
  const [prods, setProds] = useState<any[]>([]);
  const [cart, setCart] = useState<any>({});
  const [addr, setAddr] = useState('');
  const [barrio, setBarrio] = useState('');
  const [tip, setTip] = useState(0); const [tipOtro, setTipOtro] = useState(false);
  const [pickB, setPickB] = useState(false);
  const [bloq, setBloq] = useState<any>({ barrios: [], zonas: [] });
  const [sending, setSending] = useState(false);
  const [cpIn, setCpIn] = useState(''); const [cp, setCp] = useState<any>(null); const [cpMsg, setCpMsg] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [here, setHere] = useState('Mi ubicación');
  const [rate, setRate] = useState<any>(null);
  const [rs, setRs] = useState(0);
  const [rc, setRc] = useState(0);
  const [rTags, setRTags] = useState<string[]>([]); const [rCom, setRCom] = useState('');
  const [claimFor, setClaimFor] = useState<any>(null);
  const [cReason, setCReason] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [claims, setClaims] = useState<any[]>([]);
  const [fee, setFee] = useState(0);
  const [dtype, setDtype] = useState('normal');
  const [muni, setMuni] = useState<any>(null);
  const [rateGrande, setRateGrande] = useState<number | null>(null);
  const [munis, setMunis] = useState<any[]>([]);
  const [pay, setPay] = useState('cash');
  const [noAddr, setNoAddr] = useState(false);
  const [pin, setPin] = useState<any>(null);
  const [myPos, setMyPos] = useState<any>(null);
  const [quote, setQuote] = useState<any>(null);
  const [lugarFoto, setLugarFoto] = useState<any>(null);
  const [masOpen, setMasOpen] = useState(false);

  const loadAll = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      sb.from('stores').select('*'),
      sb.rpc('store_stats'),
      sb.from('favorites').select('store_id').eq('customer_id', me.id),
      sb.from('reviews').select('order_id').eq('customer_id', me.id),
    ]);
    setStores(a.data || []);
    sb.rpc('my_loyalty').then(({ data }: any) => setLy(data || null));
    sb.rpc('seal_flags').then(({ data }: any) => setSellos((data || []).filter((x: any) => x.kind === 'comercio').map((x: any) => x.id)));
    sb.from('finance_settings').select('courier_fee').eq('id', 1).maybeSingle().then(({ data }) => setFee(data?.courier_fee || 0));
    sb.from('delivery_rates').select('amount').eq('key', 'grande').maybeSingle().then(({ data }: any) => setRateGrande(data ? data.amount : null));
    sb.from('municipios').select('id,name,region,fee').eq('active', true).neq('name', 'Quibdó').order('sort').then(({ data }: any) => setMunis(data || []));
    const m: any = {}; (b.data || []).forEach((x: any) => { m[x.store_id] = x; }); setStats(m);
    setFavs((c.data || []).map((x: any) => x.store_id));
    setReviewed((d.data || []).map((x: any) => x.order_id));
    sb.from('claims').select('order_id, status, refund_amount').then(({ data }) => setClaims(data || []));
  }, []);
  useEffect(() => { loadAll(); }, [tab]);
  useEffect(() => {
    (async () => {
      const c = await getPos(); if (!c) return;
      setMyPos(c);
      try {
        const r = await Location.reverseGeocodeAsync(c); const a: any = r[0];
        const t = a ? ([a.street, a.streetNumber].filter(Boolean).join(' ') || a.name || '') : '';
        if (t) setHere(t);
      } catch {}
    })();
  }, []);

  const go = (k: string) => { setStore(null); setTab(k); };
  async function toggleFav(st: any) {
    const on = favs.includes(st.id);
    setFavs(on ? favs.filter((x) => x !== st.id) : [...favs, st.id]);
    const { error } = on
      ? await sb.from('favorites').delete().eq('customer_id', me.id).eq('store_id', st.id)
      : await sb.from('favorites').insert({ customer_id: me.id, store_id: st.id });
    if (error) { say(error); loadAll(); }
  }
  async function open(st: any) {
    if (st.is_open === false) return Alert.alert('Comercio cerrado', 'Este comercio no recibe pedidos por ahora.');
    setStore(st); setCart({}); setPay('cash'); setNoAddr(false); setPin(null); setLugarFoto(null); setCp(null); setCpIn(''); setCpMsg('');
    sb.rpc('store_delivery_blocks', { p_store: st.id }).then(({ data: bl }: any) => setBloq(bl || { barrios: [], zonas: [] }));
    const { data } = await sb.from('products').select('*').eq('store_id', st.id);
    setProds(data || []);
  }
  const setQty = (id: string, d: number) => setCart({ ...cart, [id]: Math.max(0, (cart[id] || 0) + d) });
  const lines = prods.filter((p) => cart[p.id] > 0).map((p) => ({ id: p.id, name: p.name, price: p.price, qty: cart[p.id] }));
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const posQ = (noAddr && pin) ? pin : myPos;
  const refrescarTarifa = useCallback(async () => {
    if (!store?.id || (dtype === 'intermunicipal' && !muni)) { setQuote(null); return null; }
    const { data, error } = await sb.rpc('delivery_quote', { p_store: store.id, p_lat: posQ?.latitude ?? null, p_lng: posQ?.longitude ?? null, p_type: dtype, p_muni: dtype === 'intermunicipal' ? muni.name : null });
    const q = (!error && data && data.fee != null) ? data : null;
    setQuote(q); return q;
  }, [store?.id, dtype, muni?.name, posQ?.latitude, posQ?.longitude]);
  useEffect(() => { refrescarTarifa(); }, [refrescarTarifa]);
  const feeAct = quote?.fee != null ? quote.fee : (dtype === 'grande' ? (rateGrande ?? fee) : dtype === 'intermunicipal' ? (muni?.fee || 0) : fee);
  const cpOk = !!cp && cp.sub === subtotal && lines.length > 0;
  const descuento = cpOk ? Math.min(cp.discount, subtotal) : 0;
  const propina = lines.length ? tip : 0;
  const puntosOk = !!ly?.activo && ly.saldo >= 100 && !cpOk && lines.length > 0;
  const pasos = puntosOk ? Math.max(0, Math.min(Math.floor(ly.saldo / 100), Math.floor((subtotal * ly.max_pct) / 100 / ly.peso_per_100))) : 0;
  const descPts = usarPts && pasos > 0 && !cpOk ? pasos * ly.peso_per_100 : 0;
  const total = subtotal + (lines.length ? feeAct : 0) - descuento - descPts + propina;
  async function aplicarCupon() {
    const c = cpIn.trim().toUpperCase();
    if (!c) return;
    if (!lines.length) return Alert.alert('Elige productos primero', 'El cupón se calcula sobre tu compra.');
    const { data, error } = await sb.rpc('check_coupon', { p_code: c, p_store: store.id, p_subtotal: subtotal });
    if (error || !data?.ok) { setCp(null); setCpMsg(data?.message || error?.message || 'Cupón no válido'); return; }
    setCp({ code: c, discount: data.discount, sub: subtotal }); setCpMsg(`Cupón aplicado: ${data.description || 'descuento'} (-${money(data.discount)})`);
  }

  async function payOrder(orderId: string) {
    const { data, error } = await sb.functions.invoke('wompi-create-payment', { body: { order_id: orderId } });
    if (error || !data?.checkout_url) {
      let msg = error?.message || 'Intenta de nuevo desde Pedidos.';
      try { const j = await (error as any).context.json(); msg = j.error || msg; } catch {}
      Alert.alert('No se pudo abrir el pago', msg);
      return;
    }
    Linking.openURL(data.checkout_url);
  }
  async function order() {
    if (!lines.length) return Alert.alert('Elige al menos un producto', 'Toca el + de un producto para agregarlo.');
    if (!addr.trim()) return Alert.alert(noAddr ? 'Falta la referencia' : 'Falta tu dirección', noAddr ? 'Describe cómo llegar a tu ubicación (por ejemplo: casa azul, frente a la cancha).' : 'Escribe la dirección de entrega, o marca que tu lugar no tiene dirección.');
    if (dtype === 'intermunicipal' && !muni) return Alert.alert('Falta el municipio', 'Elige el municipio donde entregamos tu pedido.');
    if (dtype !== 'intermunicipal' && !barrio) return Alert.alert('Falta tu barrio', 'Elige el barrio de tu dirección para poder entregarte tu pedido.');
    if (dtype !== 'intermunicipal' && (bloq.barrios || []).some((x: string) => String(x).trim().toLowerCase() === barrio.trim().toLowerCase())) return Alert.alert('Sin domicilio', 'Esta tienda no hace domicilios a tu barrio por ahora.');
    setSending(true);
    try {
      const c = await getPos();
      if (!c) { Alert.alert('No pude ubicarte', 'Activa el GPS, da permiso de ubicación a Cerquita y vuelve a intentar.'); return; }
      const dest = (noAddr && pin) ? pin : (myPos || c);
      const qv = await refrescarTarifa();
      if (quote?.fee != null && qv?.fee != null && qv.fee !== quote.fee) { Alert.alert('El precio del domicilio cambió', `Ahora el domicilio cuesta ${money(qv.fee)}. Revisa el resumen y vuelve a tocar Hacer pedido si estás de acuerdo.`); return; }
      const { data: nuevo, error } = await sb.from('orders').insert({ store_id: store.id, customer_id: me.id, barrio: dtype === 'intermunicipal' ? muni.name : barrio, delivery_type: dtype, dest_municipio: dtype === 'intermunicipal' ? muni.name : null, items: lines, total, address: (noAddr ? 'Sin dirección: ' : '') + addr.trim(), dest_lat: dest.latitude, dest_lng: dest.longitude, expected_fee: qv?.fee ?? null, tip: propina, use_points: descPts > 0, payment_method: pay, dest_photo_path: lugarFoto?.path || null, coupon_code: cpOk ? cp.code : null }).select('id').single();
      if (error) {
        const m = String((error as any).message || '').match(/PRECIO_CAMBIO:(\d+)/);
        if (m) { await refrescarTarifa(); Alert.alert('El precio del domicilio cambió', `Ahora el domicilio cuesta ${money(parseInt(m[1], 10))}. Revisa el resumen y vuelve a tocar Hacer pedido si estás de acuerdo.`); return; }
        say(error); return;
      }
      setStore(null); setCart({}); setUsarPts(false); setCp(null); setCpIn(''); setCpMsg(''); setDtype('normal'); setMuni(null); setAddr(''); setNoAddr(false); setPin(null); setLugarFoto(null); reload(); setTab('pedidos');
      if (pay === 'electronic' && nuevo) payOrder(nuevo.id); else Alert.alert('Pedido enviado', 'El comercio ya lo recibió.');
    } catch (e) { say(e); } finally { setSending(false); }
  }
  function cancelOrder(o: any) {
    Alert.alert('Cancelar pedido', '¿Seguro que quieres cancelarlo?', [{ text: 'No' }, { text: 'Sí, cancelar', style: 'destructive', onPress: async () => {
      const { error } = await sb.rpc('cancel_order', { p_order: o.id, p_reason: 'Cancelado por el cliente' });
      if (error) say(error); else Alert.alert('Pedido cancelado', o.payment_method === 'electronic' && o.status === 'pending' ? 'Tu pago será reembolsado.' : 'Listo.');
      reload();
    } }]);
  }
  async function sendClaim() {
    if (!cReason) return Alert.alert('Elige el problema', 'Selecciona qué pasó con tu pedido.');
    const { error } = await sb.rpc('create_claim', { p_order: claimFor.id, p_reason: cReason, p_description: cDesc.trim() || null });
    if (error) return say(error);
    setClaimFor(null); setCReason(''); setCDesc('');
    Alert.alert('Reclamo enviado', 'Lo revisaremos y verás aquí la respuesta.');
    loadAll();
  }
  async function sendReview() {
    if (!rs) return Alert.alert('Elige las estrellas', 'Califica el comercio de 1 a 5 estrellas.');
    const { error } = await sb.from('reviews').insert({ order_id: rate.id, customer_id: me.id, store_id: rate.store_id, courier_id: rate.courier_id, store_rating: rs, courier_rating: rc || null, tags: rTags, comment: rCom.trim() || null });
    if (error) return say(error);
    setRate(null); setRs(0); setRc(0); setRTags([]); setRCom('');
    Alert.alert('¡Gracias!', 'Tu calificación quedó guardada.');
    loadAll();
  }

  const mine = orders.filter((o) => o.customer_id === me.id);
  const activos = mine.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
  const lista = stores.slice().sort((x: any, y: any) => (sellos.includes(y.id) ? 1 : 0) - (sellos.includes(x.id) ? 1 : 0)).filter((st) => (!cat || catOf(st).k === cat) && (!q.trim() || (st.name + ' ' + (st.address || '')).toLowerCase().includes(q.trim().toLowerCase())));
  const favList = stores.filter((st) => favs.includes(st.id));
  const card = (st: any) => (
    <T key={st.id} style={[s.card, s.rowc, sellos.includes(st.id) && { borderWidth: 2, borderColor: '#F5A623', backgroundColor: '#FFFBEF' }]} onPress={() => open(st)}>
      <Foto uri={st.image_url} w={44} r={12} bg={catOf(st).c} icon={catOf(st).i} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.b}>{st.name}</Text>
        {sellos.includes(st.id) && <Sello />}
        <Text numberOfLines={1} style={{ color: '#666' }}>{st.address}</Text>
        <Text style={{ fontSize: 12, fontWeight: '700', color: st.is_open === false ? '#D32F2F' : G }}>{st.is_open === false ? 'Cerrado' : 'Abierto'}  <Text style={{ color: '#666', fontWeight: '600' }}>{info(stats[st.id])}</Text></Text>
      </View>
      <T onPress={() => toggleFav(st)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}><Ico n={favs.includes(st.id) ? 'heart' : 'heart-outline'} c={favs.includes(st.id) ? '#E8467C' : '#9AA7AF'} z={26} /></T>
    </T>
  );

  const puntosModal = !!ly && (
    <Modal visible={verPts} animationType="slide" onRequestClose={() => setVerPts(false)}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 50 }}>
        <Text style={s.h}>Mis puntos Cerquita</Text>
        <View style={{ backgroundColor: N, borderRadius: 16, padding: 16, marginVertical: 8 }}>
          <Text style={{ color: '#D5E6EE', fontSize: 12 }}>Nivel</Text>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }}>{ly.nivel === 'Oro' ? '🥇' : ly.nivel === 'Plata' ? '🥈' : '🥉'} {ly.nivel}</Text>
          <Text style={{ color: '#fff', fontSize: 30, fontWeight: '900', marginTop: 6 }}>{ly.saldo} puntos</Text>
          {!!ly.siguiente && <Text style={{ color: '#D5E6EE', fontSize: 12, marginTop: 6 }}>Te faltan {ly.falta} puntos para {ly.siguiente === 'Oro' ? '🥇 Oro' : '🥈 Plata'}</Text>}
        </View>
        <View style={{ backgroundColor: '#E8F7EE', borderRadius: 12, padding: 12, marginBottom: 8 }}>
          <Text style={{ fontWeight: '900', color: N }}>Equivalen a {money(ly.vale)} de descuento</Text>
          <Text style={{ color: '#445', fontSize: 12 }}>100 puntos = {money(ly.peso_per_100)} en tu próximo pedido (máximo {ly.max_pct}% de los productos).</Text>
        </View>
        {!ly.activo && <Text style={{ color: O, fontWeight: '700', marginBottom: 8 }}>{ly.starts_at && new Date(ly.starts_at) > new Date() ? `El programa empieza el ${new Date(ly.starts_at).toLocaleDateString('es-CO')}.` : 'El programa terminó o está en pausa. Tus puntos se guardan.'}</Text>}
        {!!ly.activo && !!ly.ends_at && <Text style={{ color: '#667', fontSize: 12, marginBottom: 8 }}>El programa está disponible hasta el {new Date(ly.ends_at).toLocaleDateString('es-CO')}.</Text>}
        <Text style={s.b}>Cómo ganas puntos</Text>
        <View style={s.row}><Text>Cada $1.000 en productos</Text><Text style={{ fontWeight: '800' }}>+{ly.pts_per_1000} {ly.pts_per_1000 === 1 ? 'punto' : 'puntos'}</Text></View>
        <View style={s.row}><Text>Calificar tu pedido</Text><Text style={{ fontWeight: '800' }}>+{ly.pts_review} puntos</Text></View>
        <Text style={{ color: '#667', fontSize: 12, marginTop: 4 }}>Los puntos llegan cuando te entregan el pedido y vencen a los {ly.expire_months} meses. No se combinan con cupones.</Text>
        <InvitaYGana />
        <Text style={[s.b, { marginTop: 12 }]}>Últimos movimientos</Text>
        {(ly.movs || []).length === 0 && <Text style={{ color: '#667' }}>Aún no tienes movimientos.</Text>}
        {(ly.movs || []).map((m: any, i: number) => (
          <View key={i} style={s.row}><Text>{m.kind === 'earn' ? 'Pedido entregado' : m.kind === 'review' ? 'Calificación' : m.kind === 'redeem' ? 'Descuento usado' : m.kind === 'referral' ? 'Invitación premiada' : 'Puntos devueltos'}</Text><Text style={{ fontWeight: '800', color: m.points > 0 ? G : '#D32F2F' }}>{m.points > 0 ? '+' : ''}{m.points}</Text></View>))}
        <Btn t="Cerrar" on={() => setVerPts(false)} c="#7A8A94" />
      </ScrollView>
    </Modal>
  );

  let body: any;
  if (store) body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <T onPress={() => setStore(null)} style={s.rowc}><Ico n="chevron-left" c={O} z={26} /><Text style={{ color: O, fontWeight: '700' }}>Volver</Text></T>
      <View style={[s.card, s.rowc, { marginTop: 8 }]}>
        <Foto uri={store.image_url} w={56} r={12} bg={catOf(store).c} icon={catOf(store).i} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[s.h, { marginBottom: 2 }]}>{store.name}</Text>
          {sellos.includes(store.id) && <Sello />}
          <Text numberOfLines={1} style={{ color: '#666' }}>{catOf(store).t} • {store.address}</Text>
          <Text style={{ color: G, fontWeight: '700', fontSize: 12 }}>Abierto  <Text style={{ color: '#666', fontWeight: '600' }}>{info(stats[store.id])}</Text></Text>
        </View>
        <T onPress={() => toggleFav(store)}><Ico n={favs.includes(store.id) ? 'heart' : 'heart-outline'} c={favs.includes(store.id) ? '#E8467C' : '#9AA7AF'} z={28} /></T>
        <T onPress={() => Share.share({ message: `Mira el menú de ${store.name}: https://proasechdc-art.github.io/cerquita-web/menu.html?t=${store.id}` })} style={{ marginLeft: 12 }}><Ico n="share-variant-outline" c="#9AA7AF" z={26} /></T>
      </View>
      {((bloq.barrios || []).length > 0 || (bloq.zonas || []).length > 0) && (
        <View style={{ backgroundColor: '#FFF1E3', borderRadius: 12, padding: 12, marginBottom: 10 }}>
          <Text style={{ color: '#8A3B08', lineHeight: 19 }}><Text style={{ fontWeight: '800' }}>No hacemos domicilios a: </Text>{[...(bloq.zonas || []).map((z: string) => `zona ${z}`), ...(bloq.barrios || [])].join(', ')}.</Text>
        </View>
      )}
      <Text style={s.h}>Productos</Text>
      {Object.entries(prods.reduce((a: any, p: any) => { const k = p.category || 'Sin categoría'; (a[k] = a[k] || []).push(p); return a; }, {})).map(([cat, list]: any, gi: number, todos: any[]) => (
        <View key={cat}>
          {(todos.length > 1 || cat !== 'Sin categoría') && <Text style={{ fontWeight: '800', color: N, marginTop: 8, marginBottom: 6, fontSize: 15 }}>{cat}</Text>}
          {list.map((p: any) => (
            <View key={p.id} style={[s.card, s.row, p.available === false && { opacity: 0.55 }]}>
              {!!p.image_url && <Foto uri={p.image_url} w={56} r={10} />}
              <View style={{ flex: 1, marginLeft: p.image_url ? 10 : 0, marginRight: 8 }}>
                <Text numberOfLines={2} style={s.b}>{p.name}</Text>
                {!!p.description && <Text numberOfLines={2} style={{ color: '#5B6B77', fontSize: 13 }}>{p.description}</Text>}
                <Text style={{ color: G, fontWeight: '800' }}>{money(p.price)}</Text>
              </View>
              {p.available === false ? <Text style={{ color: '#B3261E', fontWeight: '800' }}>Agotado</Text> : cart[p.id] > 0 ? (
                <View style={s.rowc}>
                  <T onPress={() => setQty(p.id, -1)} style={s.qbtn}><Ico n="minus" c="#fff" z={20} /></T>
                  <Text style={{ marginHorizontal: 10, fontWeight: '800', fontSize: 16 }}>{cart[p.id]}</Text>
                  <T onPress={() => setQty(p.id, 1)} style={s.qbtn}><Ico n="plus" c="#fff" z={20} /></T>
                </View>
              ) : (
                <T onPress={() => setQty(p.id, 1)} style={s.qbtn}><Ico n="plus" c="#fff" z={20} /></T>
              )}
            </View>))}
        </View>))}
      {!prods.length && <Text>Este comercio aún no tiene productos.</Text>}
      <View style={[s.card, { backgroundColor: '#E8F7EE', marginTop: 6 }]}>
        <Text style={s.b}>Tu pedido</Text>
        {lines.map((l) => <View key={l.id} style={s.row}><Text>{l.qty}x {l.name}</Text><Text>{money(l.price * l.qty)}</Text></View>)}
        {!lines.length && <Text>Aún no has elegido productos.</Text>}
        <View style={[s.row, { marginTop: 6 }]}><Text>Subtotal</Text><Text>{money(subtotal)}</Text></View>
        <View style={s.row}><Text>Domicilio{dtype === 'grande' ? ' (carro grande)' : dtype === 'intermunicipal' && muni ? ` (a ${muni.name})` : ''}</Text><Text>{money(lines.length ? feeAct : 0)}</Text></View>
        {!!lines.length && quote?.type === 'normal' && (
          <View style={{ paddingLeft: 12, marginBottom: 2 }}>
            {quote.km != null && <Text style={{ color: '#667', fontSize: 12 }}>Distancia aproximada: {String(quote.km).replace('.', ',')} km</Text>}
            {quote.base != null && <View style={s.row}><Text style={{ color: '#667', fontSize: 12 }}>Tarifa base</Text><Text style={{ color: '#667', fontSize: 12 }}>{money(quote.base)}</Text></View>}
            {quote.distance > 0 && <View style={s.row}><Text style={{ color: '#667', fontSize: 12 }}>Distancia</Text><Text style={{ color: '#667', fontSize: 12 }}>{money(quote.distance)}</Text></View>}
            {quote.night > 0 && <View style={s.row}><Text style={{ color: '#B45309', fontSize: 12 }}>Recargo nocturno</Text><Text style={{ color: '#B45309', fontSize: 12 }}>+{money(quote.night)}</Text></View>}
            {quote.peak > 0 && <View style={s.row}><Text style={{ color: '#B45309', fontSize: 12 }}>Hora de mucha demanda</Text><Text style={{ color: '#B45309', fontSize: 12 }}>+{money(quote.peak)}</Text></View>}
            {quote.holiday > 0 && <View style={s.row}><Text style={{ color: '#B45309', fontSize: 12 }}>Domingo / festivo</Text><Text style={{ color: '#B45309', fontSize: 12 }}>+{money(quote.holiday)}</Text></View>}
            {quote.rain > 0 && <View style={s.row}><Text style={{ color: '#B45309', fontSize: 12 }}>Lluvia fuerte</Text><Text style={{ color: '#B45309', fontSize: 12 }}>+{money(quote.rain)}</Text></View>}
            {quote.capped && <View style={s.row}><Text style={{ color: '#0E7AC4', fontSize: 12 }}>Tope máximo de recargos</Text><Text style={{ color: '#0E7AC4', fontSize: 12 }}>-{money(quote.night + quote.peak + quote.holiday + quote.rain - quote.surcharge)}</Text></View>}
            {quote.surcharge > 0 && <Text style={{ color: '#667', fontSize: 11, marginTop: 2 }}>Los recargos van para el repartidor.</Text>}
          </View>
        )}
        {descuento > 0 && <View style={s.row}><Text style={{ color: '#B45309' }}>Descuento ({cp.code})</Text><Text style={{ color: '#B45309' }}>-{money(descuento)}</Text></View>}
        {puntosOk && pasos > 0 && (
          <T onPress={() => setUsarPts(!usarPts)} style={{ backgroundColor: '#E8F7EE', borderRadius: 12, padding: 10, marginVertical: 6 }}>
            <View style={s.row}><Text style={{ fontWeight: '800', color: N }}>🎁 Usar mis puntos</Text><Ico n={usarPts ? 'toggle-switch' : 'toggle-switch-off-outline'} c={usarPts ? G : '#9FB3BF'} z={34} /></View>
            <Text style={{ color: '#445', fontSize: 12 }}>Tienes {ly.saldo} puntos. Usarás {pasos * 100} y ahorras {money(pasos * ly.peso_per_100)}.</Text>
          </T>)}
        {descPts > 0 && <View style={s.row}><Text>Descuento por puntos</Text><Text style={{ color: G, fontWeight: '800' }}>− {money(descPts)}</Text></View>}
        {!!ly?.activo && !cpOk && lines.length > 0 && <Text style={{ color: '#667', fontSize: 12 }}>Ganarás +{Math.floor((subtotal / 1000) * ly.pts_per_1000)} puntos cuando te entreguen este pedido.</Text>}
        {!!ly?.activo && cpOk && <Text style={{ color: '#667', fontSize: 12 }}>Con un cupón no se pueden usar puntos en el mismo pedido.</Text>}
        {!!lines.length && (<View style={{ marginTop: 6 }}>
          <Text style={s.b}>¿Quieres dejar propina al repartidor?</Text>
          <Text style={{ color: '#667', fontSize: 12 }}>El 100% es para él. Es opcional.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 6 }}>
            {[0, 1000, 2000, 3000].map((v) => (
              <T key={v} onPress={() => { setTip(v); setTipOtro(false); }} style={[s.chip, { backgroundColor: !tipOtro && tip === v ? G : '#E3EAEE', marginBottom: 6 }]}><Text style={{ color: !tipOtro && tip === v ? '#fff' : N, fontWeight: '700' }}>{v ? money(v) : 'Sin propina'}</Text></T>))}
            <T onPress={() => setTipOtro(true)} style={[s.chip, { backgroundColor: tipOtro ? G : '#E3EAEE', marginBottom: 6 }]}><Text style={{ color: tipOtro ? '#fff' : N, fontWeight: '700' }}>Otro valor</Text></T>
          </View>
          {tipOtro && <Inp keyboardType="number-pad" placeholder="Valor en pesos (máx. $20.000)" value={tip ? String(tip) : ''} onChangeText={(t: string) => setTip(Math.min(20000, parseInt(t.replace(/\D/g, '')) || 0))} />}
          {propina > 0 && <View style={s.row}><Text>Propina</Text><Text>{money(propina)}</Text></View>}
        </View>)}
        <View style={[s.row, { marginTop: 4 }]}><Text style={{ fontWeight: '900', color: N }}>Total a pagar</Text><Text style={{ fontWeight: '900', color: G, fontSize: 18 }}>{money(total)}</Text></View>
      </View>
      <TipoEntrega dtype={dtype} setDtype={setDtype} muni={muni} setMuni={setMuni} rateGrande={rateGrande} munis={munis} />
      <Text style={[s.h, { marginTop: 4 }]}>Cupón de descuento</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><Inp placeholder="Escribe tu código (opcional)" autoCapitalize="characters" maxLength={20} value={cpIn} onChangeText={(v: string) => { setCpIn(v.toUpperCase().replace(/[^A-Z0-9]/g, '')); setCp(null); setCpMsg(''); }} /></View>
        <T onPress={aplicarCupon} style={{ backgroundColor: G, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, marginLeft: 8, marginBottom: 8 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Aplicar</Text></T>
      </View>
      {!!cpMsg && <Text style={{ color: cp ? '#14703A' : '#B3261E', fontSize: 12, marginBottom: 8 }}>{cpMsg}{cp && !cpOk ? ' · cambiaste tus productos, vuelve a aplicar el cupón.' : ''}</Text>}
      <Text style={[s.h, { marginTop: 4 }]}>Método de pago</Text>
      <View style={{ flexDirection: 'row', marginBottom: 6 }}>
        <T onPress={() => setPay('cash')} style={[s.chip2, { paddingVertical: 12, paddingHorizontal: 16 }, pay === 'cash' && { backgroundColor: G, borderColor: G }]}>
          <Text style={{ color: pay === 'cash' ? '#fff' : N, fontWeight: '800' }}>Efectivo</Text></T>
        <T onPress={() => setPay('electronic')} style={[s.chip2, { paddingVertical: 12, paddingHorizontal: 16 }, pay === 'electronic' && { backgroundColor: G, borderColor: G }]}>
          <Text style={{ color: pay === 'electronic' ? '#fff' : N, fontWeight: '800' }}>Pago electrónico</Text></T>
      </View>
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 10 }}>{pay === 'electronic' ? 'Se abrirá la página segura de Wompi para pagar con tarjeta, PSE o Nequi.' : 'Pagas en efectivo al recibir tu pedido.'}</Text>
      <T onPress={() => { const v = !noAddr; setNoAddr(v); if (v && !pin) getPos().then((c) => c && setPin(c)); }} style={[s.rowc, { marginBottom: 8 }]}>
        <Ico n={noAddr ? 'checkbox-marked' : 'checkbox-blank-outline'} c={noAddr ? G : '#7A8A94'} z={24} />
        <Text style={{ marginLeft: 8, flex: 1 }}>Mi lugar no tiene dirección (sin nomenclatura)</Text>
      </T>
      <Inp placeholder={noAddr ? 'Cómo llegar (ej: casa azul, frente a la cancha)' : 'Tu dirección de entrega'} value={addr} onChangeText={setAddr} />
      {dtype !== 'intermunicipal' && <T onPress={() => setPickB(true)} style={{ borderWidth: 1, borderColor: barrio ? G : '#CBD6DC', borderRadius: 12, padding: 14, marginBottom: 10, backgroundColor: '#fff' }}>
        <Text style={{ color: barrio ? '#14212B' : '#5B6B77', fontWeight: barrio ? '700' : '400' }}>{barrio ? `Barrio: ${barrio}` : 'Elige tu barrio'}</Text>
      </T>}
      <BarrioPicker visible={pickB} onClose={() => setPickB(false)} onPick={(b: string) => { setBarrio(b); setPickB(false); }} />
      {noAddr && (
        <View style={{ marginBottom: 10 }}>
          <Text style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>Toca el mapa o arrastra el pin hasta tu puerta. El repartidor verá este punto exacto.</Text>
          {!!pin && <Text style={{ color: '#888', fontSize: 11 }}>Punto marcado: {pin.latitude.toFixed(5)}, {pin.longitude.toFixed(5)}</Text>}
          <T onPress={() => getPos().then((c) => c && setPin(c))} style={{ marginBottom: 6 }}><Text style={{ color: '#1E6BFF', fontWeight: '700' }}>Usar mi ubicación actual</Text></T>
          {pin ? (
            <MapView style={{ height: 220, borderRadius: 12 }} initialRegion={{ ...pin, latitudeDelta: 0.004, longitudeDelta: 0.004 }} onPress={(e: any) => setPin(e.nativeEvent.coordinate)}>
              <Marker draggable coordinate={pin} onDragEnd={(e: any) => setPin(e.nativeEvent.coordinate)} pinColor={G} title="Aquí entregamos" />
            </MapView>
          ) : <Text>Buscando tu ubicación…</Text>}
        </View>)}
      <View style={{ marginBottom: 10 }}>
        <T onPress={async () => { const f = await tomarFotoLugar(me.id); if (f) setLugarFoto(f); }} style={[s.chip2, { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }]}>
          <Ico n="camera-outline" c={N} z={18} /><Text style={{ marginLeft: 6, fontWeight: '700', color: N }}>{lugarFoto ? 'Cambiar foto del lugar' : (noAddr ? 'Tomar foto del lugar (recomendado)' : 'Agregar foto del lugar (opcional)')}</Text>
        </T>
        {!!lugarFoto && <Image source={{ uri: lugarFoto.uri }} style={{ width: '100%', height: 160, borderRadius: 12, marginTop: 6 }} />}
        <Text style={{ color: '#888', fontSize: 11, marginTop: 4 }}>La foto solo la ve el repartidor que lleva tu pedido. Ayuda a encontrar tu puerta.</Text>
      </View>
      <Btn t={sending ? 'Enviando…' : pay === 'electronic' ? 'Hacer pedido y pagar' : 'Hacer pedido'} on={sending ? () => {} : order} />
    </ScrollView>
  );
  else if (tab === 'inicio') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
      {!!ly?.publicado && (
        <T onPress={() => setVerPts(true)} style={{ backgroundColor: N, borderRadius: 14, padding: 12, marginBottom: 12 }}>
          <View style={s.row}><Text style={{ color: '#fff', fontWeight: '900' }}>🎁 Mis puntos Cerquita</Text><Text style={{ color: '#7FD6A3', fontWeight: '900' }}>{ly.saldo} pts · {ly.nivel === 'Oro' ? '🥇' : ly.nivel === 'Plata' ? '🥈' : '🥉'} {ly.nivel}</Text></View>
          <Text style={{ color: '#D5E6EE', fontSize: 12 }}>{ly.activo ? `Equivalen a ${money(ly.vale)} de descuento. Toca para ver cómo ganar más.` : 'El programa está en pausa; tus puntos se guardan.'}</Text>
        </T>)}
      <View style={s.row}>
        <Logo k={0.8} />
        <View style={s.rowc}>
          <View style={{ marginRight: 8, maxWidth: 110 }}>
            <View style={s.rowc}><Ico n="map-marker" c={G} z={16} /><Text style={{ fontSize: 10, color: '#666', marginLeft: 2 }}>Mi ubicación</Text></View>
            <Text numberOfLines={1} style={{ fontWeight: '800', color: N, fontSize: 12 }}>{here}</Text>
          </View>
          <Bell n={activos} on={() => go('pedidos')} />
        </View>
      </View>
      <View style={s.search}>
        <Ico n="magnify" c="#7A8A94" z={22} />
        <TextInput style={{ flex: 1, marginLeft: 8 }} placeholder="¿Qué quieres pedir hoy?" placeholderTextColor="#8A98A1" value={q} onChangeText={setQ} />
      </View>
      <View style={s.grid}>
        {CATS.map((c) => (
          <T key={c.k} style={s.cat} onPress={() => c.k === 'mas' ? setMasOpen(!masOpen) : c.soon ? Alert.alert('Próximamente', `${c.t} llegará pronto a Cerquita.`) : setCat(cat === c.k ? '' : c.k)}>
            <View style={[s.catI, { backgroundColor: c.c }, cat === c.k && { borderWidth: 3, borderColor: N }]}><Ico n={c.i} c="#fff" z={28} /></View>
            <Text style={s.catT}>{c.t}</Text>
          </T>))}
      </View>
      {masOpen && (
        <View style={{ backgroundColor: '#F7F9FA', borderRadius: 16, padding: 12, marginBottom: 12 }}>
          <Text style={[s.b, { marginBottom: 8 }]}>Más categorías</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MAS.map((m) => (
              <T key={m.k} onPress={() => m.soon ? Alert.alert('Próximamente', `${m.t} llegará pronto a Cerquita.`) : (setCat(m.k), setMasOpen(false))} style={[s.chip2, { flexDirection: 'row', alignItems: 'center' }, cat === m.k && { backgroundColor: G, borderColor: G }]}>
                <Ico n={m.i} c={cat === m.k ? '#fff' : m.c} z={18} /><Text style={{ marginLeft: 6, color: cat === m.k ? '#fff' : N, fontWeight: '700', fontSize: 12 }}>{m.t}</Text>
              </T>))}
          </View>
        </View>)}
      <View style={{ backgroundColor: N, borderRadius: 18, padding: 18, flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>Todo lo que necesitas</Text>
          <Text style={{ color: G, fontSize: 18, fontWeight: '900' }}>en un solo lugar</Text>
          <Text style={{ color: '#BFD3DD', fontSize: 11, marginTop: 6 }}>Rápido • Seguro • Cerca de ti</Text>
        </View>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: G, alignItems: 'center', justifyContent: 'center' }}><Ico n="moped" c="#fff" z={52} /></View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginVertical: 10 }}>
        {[0, 1, 2, 3, 4].map((i) => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, marginHorizontal: 3, backgroundColor: i === 0 ? G : '#CBD5DA' }} />)}
      </View>
      {!!favList.length && <>
        <Text style={s.h}>Tus favoritos</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          {favList.map((st) => (
            <T key={st.id} onPress={() => open(st)} style={{ width: 140, marginRight: 10, backgroundColor: '#F7F9FA', borderRadius: 14, overflow: 'hidden' }}>
              <Foto uri={st.image_url} w={140} h={70} r={0} bg={catOf(st).c} icon={catOf(st).i} />
              <View style={{ padding: 10 }}>
                <Text numberOfLines={1} style={s.b}>{st.name}</Text>
                <Text style={{ color: '#666', fontSize: 12 }}>{info(stats[st.id])}</Text>
                <Text style={{ color: '#666', fontSize: 11 }}>{catOf(st).t}</Text>
              </View>
            </T>))}
        </ScrollView>
      </>}
      <Text style={s.h}>{cat ? catOf({ category: cat }).t : 'Comercios cerca de ti'}</Text>
      {!!cat && <T onPress={() => setCat('')}><Text style={{ color: O, fontWeight: '700', marginBottom: 8 }}>Quitar filtro ✕</Text></T>}
      {lista.map(card)}
      {!lista.length && <Text>No encontramos comercios con esa búsqueda.</Text>}
    </ScrollView>
  );
  else if (tab === 'pedidos') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Text style={s.h}>Mis pedidos</Text>
      {rate && (
        <View style={[s.card, { backgroundColor: '#FFF8F1', borderWidth: 1, borderColor: O }]}>
          <Text style={s.h}>Califica tu pedido</Text>
          <Text style={s.b}>{rate.stores?.name}</Text>
          <Stars v={rs} set={setRs} />
          {!!rate.courier_id && <><Text style={[s.b, { marginTop: 8 }]}>Tu repartidor</Text><Stars v={rc} set={setRc} /></>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
            {ETIQ_CLI.map((t) => (
              <T key={t} onPress={() => setRTags(rTags.includes(t) ? rTags.filter((x) => x !== t) : [...rTags, t])} style={[s.chip2, { marginBottom: 6 }, rTags.includes(t) && { backgroundColor: G, borderColor: G }]}><Text style={{ color: rTags.includes(t) ? '#fff' : '#0B2A3D', fontWeight: '700', fontSize: 12 }}>{t}</Text></T>))}
          </View>
          <Inp placeholder="Comentario (opcional)" value={rCom} onChangeText={setRCom} maxLength={200} />
          <View style={{ flexDirection: 'row', marginTop: 10, marginHorizontal: -4 }}>
            <Btn2 t="Cancelar" c="#EDEDED" tc="#555" on={() => setRate(null)} />
            <Btn2 t="Enviar" on={sendReview} />
          </View>
        </View>)}
      {claimFor && (
        <View style={[s.card, { backgroundColor: '#FFF3F3', borderWidth: 1, borderColor: '#D32F2F' }]}>
          <Text style={s.h}>Reportar un problema</Text>
          <Text style={s.b}>{claimFor.stores?.name} · {shortId(claimFor.id)}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            {[['missing_item', 'Falta un producto'], ['bad_condition', 'Mal estado'], ['wrong_order', 'Pedido equivocado'], ['not_received', 'No me llegó'], ['other', 'Otro']].map(([k, t]) => (
              <T key={k} onPress={() => setCReason(k)} style={[s.chip2, cReason === k && { backgroundColor: '#D32F2F', borderColor: '#D32F2F' }]}><Text style={{ color: cReason === k ? '#fff' : N, fontWeight: '700' }}>{t}</Text></T>))}
          </View>
          <Inp placeholder="Cuéntanos qué pasó" value={cDesc} onChangeText={setCDesc} />
          <View style={{ flexDirection: 'row', marginHorizontal: -4 }}>
            <Btn2 t="Cancelar" c="#EDEDED" tc="#555" on={() => setClaimFor(null)} />
            <Btn2 t="Enviar" c="#D32F2F" on={sendClaim} />
          </View>
        </View>)}
      {!mine.length && <Text>Todavía no has hecho pedidos.</Text>}
      {mine.map((o) => (
        <View key={o.id} style={s.card}>
          <View style={s.row}><Text numberOfLines={1} style={[s.b, { flex: 1, marginRight: 8 }]}>{o.stores?.name}</Text><Text style={{ color: G, fontWeight: '900' }}>{money(o.total)}</Text></View>
          <Text numberOfLines={2} style={{ color: '#555' }}>{itemsTxt(o.items)}</Text>
          <Text style={{ color: '#888', fontSize: 11 }}>{shortId(o.id)} · {ago(o.created_at)}</Text>
          <Text style={{ color: '#666', fontSize: 12 }}>Subtotal {money(o.subtotal ?? o.total)} + Domicilio {money(o.delivery_fee || 0)} · {o.payment_method === 'cash' ? 'Efectivo' : 'Pago electrónico'}</Text>
          <Track st={o.status} />
          {o.status === 'on_way' && !!o.arrived_at && (
            <View style={{ backgroundColor: '#FFF3E0', borderRadius: 12, padding: 12, marginTop: 8 }}>
              <Text style={{ fontWeight: '900', color: '#E65100', fontSize: 16 }}>Tu repartidor llegó</Text>
              <Text style={{ color: '#5B6B77', fontSize: 13 }}>Llegó a las {new Date(o.arrived_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}. Ten listo tu código.</Text>
            </View>)}
          {o.status === 'on_way' && <CodigoEntrega id={o.id} />}
          {o.status === 'awaiting_payment' && <><Text style={{ color: '#E65100', fontWeight: '700', marginBottom: 4 }}>Esperando la confirmación de tu pago</Text><Btn t="Pagar ahora" on={() => payOrder(o.id)} /></>}
          {o.status === 'cancelled' && <Text style={{ color: '#D32F2F', fontWeight: '700' }}>Pedido cancelado{o.cancel_reason ? `: ${o.cancel_reason}` : ''}</Text>}
          {o.status === 'cancelled' && o.payment_method === 'electronic' && <Text style={{ color: '#666', fontSize: 12 }}>Si ya habías pagado, tu dinero se reembolsa. Cerquita procesa el reembolso.</Text>}
          {['awaiting_payment', 'pending'].includes(o.status) && <T onPress={() => cancelOrder(o)}><Text style={{ color: '#D32F2F', fontWeight: '700', marginTop: 6 }}>Cancelar pedido</Text></T>}
          {['preparing', 'ready', 'on_way'].includes(o.status) && <Text style={{ color: '#888', fontSize: 11, marginTop: 4 }}>Ya no se puede cancelar desde la app porque el comercio ya aceptó tu pedido.</Text>}
          {!!o.courier_id && ['on_way', 'delivered'].includes(o.status) && <NotaRepartidor id={o.courier_id} />}
          <LlegaEn o={o} />
          {!['delivered', 'cancelled', 'awaiting_payment'].includes(o.status) && <OrderMap o={o} />}
          <ChatPedido o={o} yo={me.id} otro="repartidor" />
          {o.status === 'delivered' && !reviewed.includes(o.id) && <Btn t="Calificar mi pedido" on={() => { setRate(o); setRs(0); setRc(0); }} />}
          {o.status === 'delivered' && (() => {
            const cl = claims.find((x) => x.order_id === o.id);
            if (cl) return <Text style={{ color: cl.status === 'OPEN' ? '#E65100' : cl.status === 'APPROVED' ? G : '#666', fontWeight: '700', marginTop: 4 }}>Reclamo: {cl.status === 'OPEN' ? 'en revisión' : cl.status === 'APPROVED' ? `aprobado, reembolso ${money(cl.refund_amount)}` : 'no aprobado'}</Text>;
            if (o.delivered_at && Date.now() - new Date(o.delivered_at).getTime() < 24 * 3600 * 1000) return <T onPress={() => { setClaimFor(o); setCReason(''); setCDesc(''); }}><Text style={{ color: '#D32F2F', fontWeight: '700', marginTop: 6 }}>Reportar un problema</Text></T>;
            return null;
          })()}
          {o.status === 'delivered' && reviewed.includes(o.id) && <Text style={{ color: G, fontWeight: '700', marginTop: 4 }}>✓ Ya calificaste este pedido</Text>}
        </View>))}
    </ScrollView>
  );
  else if (tab === 'favoritos') body = favList.length ? (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Text style={s.h}>Tus favoritos</Text>
      {favList.map(card)}
    </ScrollView>
  ) : <Vacio i="heart-outline" t="Favoritos" d="Toca el corazón de un comercio para guardarlo aquí." />;
  else body = <Perfil me={me} email={email} />;
  return <View style={{ flex: 1 }}><View style={{ flex: 1 }}>{body}</View>{puntosModal}<TabBar tabs={CT} tab={tab} go={go} /></View>;
}
// Código de 4 números que el cliente le da al repartidor para confirmar la entrega
function CodigoEntrega({ id }: { id: string }) {
  const [cod, setCod] = useState<string | null>(null);
  useEffect(() => { sb.rpc('my_delivery_code', { p_order: id }).then(({ data }: any) => setCod(data || null)); }, [id]);
  if (!cod) return null;
  return (
    <View style={{ backgroundColor: N, borderRadius: 14, padding: 14, marginTop: 8 }}>
      <Text style={{ color: '#fff', opacity: 0.85, marginBottom: 8 }}>Tu código de entrega</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        {cod.split('').map((d, i) => (
          <View key={i} style={{ width: 52, height: 62, borderRadius: 12, backgroundColor: '#fff', borderWidth: 2, borderColor: G, alignItems: 'center', justifyContent: 'center', marginHorizontal: 5 }}>
            <Text style={{ fontSize: 30, fontWeight: '800', color: N }}>{d}</Text>
          </View>))}
      </View>
      <Text style={{ color: '#fff', fontSize: 13, marginTop: 10, lineHeight: 18 }}>Dáselo al repartidor solo cuando tengas tu pedido en las manos. No lo compartas por mensaje.</Text>
    </View>
  );
}

// ---------- Invita y gana ----------
function InvitaYGana() {
  const [d, setD] = useState<any>(null);
  const [cod, setCod] = useState('');
  const [env, setEnv] = useState(false);
  const cargar = () => { sb.rpc('my_referral').then(({ data }: any) => setD(data || null)); };
  useEffect(() => { cargar(); }, []);
  if (!d?.code) return null;
  const compartir = () => {
    const t = `Pide tus domicilios con Cerquita. Usa mi código ${d.code} antes de tu primer pedido: cuando te lo entreguen, los dos ganamos ${d.ref_pts} puntos. Descarga la app: https://play.google.com/store/apps/details?id=com.proasech.cerquita`;
    Linking.openURL('whatsapp://send?text=' + encodeURIComponent(t)).catch(() => Share.share({ message: t }).catch(() => {}));
  };
  const usar = async () => {
    if (!cod.trim()) return Alert.alert('Falta el código', 'Escribe el código de tu amigo.');
    setEnv(true);
    const { error } = await sb.rpc('apply_referral', { p_code: cod.trim() });
    setEnv(false);
    if (error) return say(error);
    setCod(''); Alert.alert('Listo', `Cuando te entreguen tu primer pedido, tú y tu amigo ganan ${d.ref_pts} puntos.`); cargar();
  };
  return (
    <View style={{ backgroundColor: '#F7F9FA', borderRadius: 14, padding: 14, marginTop: 14 }}>
      <Text style={{ fontWeight: '900', color: N, fontSize: 16 }}>Invita y gana</Text>
      <View style={{ backgroundColor: '#EAF2FB', borderRadius: 10, padding: 10, marginTop: 8, alignItems: 'center' }}>
        <Text style={{ color: '#5B6B77', fontSize: 12 }}>Tu código</Text>
        <Text style={{ fontSize: 24, fontWeight: '900', letterSpacing: 3, color: N }}>{d.code}</Text>
      </View>
      <Text style={{ color: '#667', fontSize: 12, marginTop: 6 }}>Cuando tu amigo reciba su primer pedido, los dos ganan {d.ref_pts} puntos.{!d.activo ? ' Los puntos se entregan mientras el programa esté activo.' : ''}</Text>
      <Btn t="Compartir por WhatsApp" on={compartir} />
      <Text style={{ fontSize: 12, marginTop: 6 }}>Amigos invitados: {d.invitados} · Ya premiados: {d.premiados} · Puntos ganados: {d.puntos}</Text>
      {d.puede_usar && (
        <View style={{ marginTop: 10 }}>
          <Text style={s.b}>¿Te invitó alguien?</Text>
          <Inp placeholder="Escribe su código" value={cod} onChangeText={(t: string) => setCod(t.toUpperCase())} />
          <Btn t={env ? 'Enviando…' : 'Usar código'} on={usar} />
        </View>)}
      {d.usado && <Text style={{ color: '#0F6E56', fontSize: 12, marginTop: 8 }}>✓ Ya usaste un código de invitación.</Text>}
    </View>
  );
}
