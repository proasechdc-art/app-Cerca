import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity as T, ScrollView, Alert, Share, Linking, Modal } from 'react-native';
import { supabase as sb } from './supabase';
import { s, G, O, B, TEAL, CATS, MAS, MT, money, say, shortId, isToday, ago, catOf, itemsTxt, Foto, subirFoto, getPos, useOrders, Ico, Chip, Btn, Inp, Vacio, Stat, Logo, Bell, TabBar, Perfil, useFlags, Crono, Segmento, TarjetaHist, Btn2, VetoModal, ConfigComercioModal, MiNota } from './ui';
import { imprimirRecibo } from './recibo';
import { PromosCard } from './promos';
import { DineroCard } from './dinero';
import { BotonPanico } from './panico';

function BarrioNegocio({ barrio, setBarrio, sinDir, setSinDir }: any) {
  const [lista, setLista] = useState<string[]>([]); const [otro, setOtro] = useState(false);
  useEffect(() => { sb.from('barrios').select('name').eq('active', true).order('name').then(({ data }: any) => setLista((data || []).map((x: any) => x.name))); }, []);
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={s.b}>Barrio o sector del negocio</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 6 }}>
        {lista.map((b) => (
          <T key={b} onPress={() => { setBarrio(b); setOtro(false); }} style={[s.chip2, !otro && barrio === b && { backgroundColor: G, borderColor: G }]}><Text style={{ color: !otro && barrio === b ? '#fff' : '#0B2A3D', fontWeight: '700' }}>{b}</Text></T>))}
        <T onPress={() => { setOtro(true); setBarrio(''); }} style={[s.chip2, otro && { backgroundColor: G, borderColor: G }]}><Text style={{ color: otro ? '#fff' : '#0B2A3D', fontWeight: '700' }}>Otro…</Text></T>
      </View>
      {otro && <Inp placeholder="Escribe el barrio o sector" value={barrio} onChangeText={setBarrio} />}
      <T onPress={() => setSinDir(!sinDir)} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 6 }}>
        <Ico n={sinDir ? 'checkbox-marked' : 'checkbox-blank-outline'} c={sinDir ? G : '#9FB3BF'} z={24} /><Text style={{ marginLeft: 8, flex: 1 }}>Mi negocio no tiene dirección con calle y número</Text>
      </T>
    </View>
  );
}

export function Comercio({ me, email }: any) {
  const [orders, reload] = useOrders();
  const [tab, setTab] = useState('inicio');
  const [store, setStore] = useState<any>(undefined);
  const [prods, setProds] = useState<any[]>([]);
  const [rt, setRt] = useState<any>(null);
  const [bal, setBal] = useState<any>(null);
  const [liqs, setLiqs] = useState<any[]>([]);
  const [bar, setBar] = useState(''); const [sinDir, setSinDir] = useState(false); const [editBar, setEditBar] = useState(false); const [pol, setPol] = useState('');
  const [n, setN] = useState(''); const [a, setA] = useState(''); const [cat, setCat] = useState('restaurantes');
  const [pn, setPn] = useState(''); const [pp, setPp] = useState('');
  const [pimg, setPimg] = useState<string | null>(null);
  const { flags, mark, hideMany } = useFlags(me.id);
  const [vista, setVista] = useState('activos');
  const [vetoOrder, setVetoOrder] = useState<any>(null);
  const [cfgOpen, setCfgOpen] = useState(false);
  useEffect(() => { sb.from('stores').select('*').eq('owner_id', me.id).maybeSingle().then(({ data }) => setStore(data || null)); }, []);
  const loadProds = useCallback(async () => {
    if (!store) return;
    const { data } = await sb.from('products').select('*').eq('store_id', store.id).order('name');
    setProds(data || []);
  }, [store?.id]);
  useEffect(() => { loadProds(); }, [loadProds]);
  useEffect(() => {
    if (!store) return;
    sb.rpc('store_stats').then(({ data }) => setRt((data || []).find((x: any) => x.store_id === store.id) || null));
    sb.rpc('my_balance').then(({ data }) => setBal(data));
    sb.from('settlements').select('*').order('created_at', { ascending: false }).limit(10).then(({ data }) => setLiqs(data || []));
  }, [store?.id, orders.length, tab]);
  async function createStore() {
    if (!n.trim()) return Alert.alert('Falta el nombre', 'Escribe el nombre de tu comercio.');
    const c = await getPos();
    const { data, error } = await sb.from('stores').insert({ owner_id: me.id, name: n.trim(), address: a.trim(), barrio: bar.trim() || null, sin_direccion: sinDir, police_phone: pol.trim() || null, category: cat, lat: c?.latitude, lng: c?.longitude }).select().single();
    error ? say(error) : setStore(data);
  }
  async function addProd() {
    if (!pn.trim() || !parseInt(pp)) return Alert.alert('Faltan datos', 'Escribe el nombre y el precio del producto.');
    const { error } = await sb.from('products').insert({ store_id: store.id, name: pn.trim(), price: parseInt(pp), image_url: pimg });
    if (error) return say(error);
    setPn(''); setPp(''); setPimg(null); loadProds();
  }
  function delProd(p: any) {
    Alert.alert('Borrar producto', `¿Borrar "${p.name}"?`, [{ text: 'Cancelar' }, { text: 'Borrar', style: 'destructive', onPress: async () => { await sb.from('products').delete().eq('id', p.id); loadProds(); } }]);
  }
  async function cambiarFotoTienda() {
    const u = await subirFoto(me.id, [1, 1]); if (!u) return;
    const { data, error } = await sb.from('stores').update({ image_url: u }).eq('id', store.id).select().single();
    error ? say(error) : setStore(data);
  }
  async function cambiarFotoProducto(p: any) {
    const u = await subirFoto(me.id, [1, 1]); if (!u) return;
    const { error } = await sb.from('products').update({ image_url: u }).eq('id', p.id);
    if (error) say(error);
    loadProds();
  }
  async function toggleOpen() {
    const { data, error } = await sb.from('stores').update({ is_open: !store.is_open }).eq('id', store.id).select().single();
    error ? say(error) : setStore(data);
  }
  const cancelarMotivo = (o: any, motivo: string) => sb.rpc('cancel_order', { p_order: o.id, p_reason: motivo }).then(({ error }) => { if (error) say(error); reload(); });
  const cancelar = (o: any) => Alert.alert('¿Por qué cancelas este pedido?', 'El cliente recibirá su dinero de vuelta.', [
    { text: 'Volver' },
    { text: 'Otro motivo', onPress: () => cancelarMotivo(o, 'El comercio canceló el pedido') },
    { text: 'Sin productos', onPress: () => cancelarMotivo(o, 'El comercio no tiene los productos') }]);
  const setSt = (id: string, status: string) => sb.from('orders').update({ status }).eq('id', id).then(({ error }) => { if (error) say(error); reload(); });
  if (store === undefined) return <Vacio i="clock-outline" t="Cargando…" d="" />;
  const mine = store ? orders.filter((o) => o.store_id === store.id) : [];
  const hoy = mine.filter((o) => isToday(o.created_at));
  const ventas = hoy.reduce((a2, o) => a2 + (o.subtotal ?? o.total), 0);
  const pendientes = mine.filter((o) => o.status === 'pending').length;
  const Acciones = ({ o }: any) => (<>
    {o.status === 'pending' && <Btn t="Aceptar pedido y empezar a preparar" on={() => setSt(o.id, 'preparing')} />}
    {o.status === 'preparing' && <Btn t="Marcar como listo para recoger" on={() => setSt(o.id, 'ready')} />}
    {['pending', 'preparing', 'ready'].includes(o.status) && <Btn t={o.status === 'pending' ? 'Rechazar pedido' : 'Cancelar pedido'} c="#D32F2F" on={() => cancelar(o)} />}
  </>);
  let body: any;
  if (!store) body = tab === 'perfil' ? <Perfil me={me} email={email} /> : (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <View style={{ marginBottom: 16 }}><Logo k={0.9} /></View>
      <Text style={s.h}>Crea tu comercio</Text>
      <Text style={{ marginBottom: 10 }}>Esta cuenta aún no tiene comercio. Si ya creaste uno, entra con la cuenta que lo creó.</Text>
      <Inp placeholder="Nombre del comercio" value={n} onChangeText={setN} />
      <Inp placeholder="Dirección (o referencia si no tiene)" value={a} onChangeText={setA} />
      <BarrioNegocio barrio={bar} setBarrio={setBar} sinDir={sinDir} setSinDir={setSinDir} />
      <Text style={s.b}>Teléfono del cuadrante de policía de mi zona</Text>
      <Inp placeholder="Ej: 300 123 4567" keyboardType="phone-pad" value={pol} onChangeText={setPol} />
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 8 }}>Es el número al que llamarás si activas el botón SOS. Si no lo sabes, puedes ponerlo después.</Text>
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 8 }}>Crea el comercio estando en tu negocio: así su ubicación queda guardada en el mapa aunque no tenga dirección.</Text>
      <Text style={s.b}>Categoría</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 }}>
        {[...CATS.filter((c) => !c.soon), ...MAS.filter((c) => !c.soon)].map((c) => (
          <T key={c.k} onPress={() => setCat(c.k)} style={[s.chip2, cat === c.k && { backgroundColor: G, borderColor: G }]}><Text style={{ color: cat === c.k ? '#fff' : '#0B2A3D', fontWeight: '700' }}>{c.t}</Text></T>))}
      </View>
      <Btn t="Crear comercio" on={createStore} />
    </ScrollView>
  );
  else if (tab === 'inicio') body = (
    <ScrollView>
      <Modal visible={editBar} animationType="slide" onRequestClose={() => setEditBar(false)}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 50 }} keyboardShouldPersistTaps="handled">
          <Text style={s.h}>Barrio, referencia y cuadrante de mi negocio</Text>
          <BarrioNegocio barrio={bar} setBarrio={setBar} sinDir={sinDir} setSinDir={setSinDir} />
          <Text style={s.b}>Teléfono del cuadrante de policía de mi zona</Text>
          <Inp placeholder="Ej: 300 123 4567" keyboardType="phone-pad" value={pol} onChangeText={setPol} />
          <Text style={{ color: '#666', fontSize: 12, marginBottom: 8 }}>Es el número al que llamarás si activas el botón SOS. Si no lo sabes, puedes ponerlo después.</Text>
          <Text style={s.b}>Dirección o cómo llegar (referencia)</Text>
          <Inp value={a} onChangeText={setA} placeholder="Ej: frente a la iglesia, casa amarilla" />
          <Btn t="Guardar" on={async () => {
            const { data, error } = await sb.from('stores').update({ barrio: bar.trim() || null, sin_direccion: sinDir, address: a.trim(), police_phone: pol.trim() || null }).eq('id', store.id).select().single();
            if (error) return say(error); setStore(data); setEditBar(false);
          }} />
          <Btn t="Cancelar" on={() => setEditBar(false)} c="#7A8A94" />
        </ScrollView>
      </Modal>
      <View style={{ backgroundColor: TEAL, padding: 16, paddingBottom: 22 }}>
        <View style={s.row}><Logo light k={0.85} /><Bell dark n={pendientes} on={() => setTab('pedidos')} /></View>
        <View style={[s.rowc, { marginTop: 14 }]}>
          <T onPress={cambiarFotoTienda}><Foto uri={store.image_url} w={60} r={14} bg={catOf(store).c} icon={catOf(store).i} /></T>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={s.rowc}>
              <Text numberOfLines={1} style={{ color: '#fff', fontSize: 20, fontWeight: '900', flexShrink: 1 }}>{store.name}</Text>
              <T onPress={toggleOpen} style={{ backgroundColor: store.is_open ? G : '#D32F2F', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, marginLeft: 8 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{store.is_open ? 'Abierto' : 'Cerrado'}</Text></T>
            </View>
            <Text numberOfLines={1} style={{ color: '#BFE9CF' }}>{catOf(store).t} • {store.address}{store.barrio ? ' · Barrio ' + store.barrio : ''}</Text>
            <T onPress={() => { setBar(store.barrio || ''); setSinDir(!!store.sin_direccion); setA(store.address || ''); setPol(store.police_phone || ''); setEditBar(true); }}><Text style={{ color: '#7FD6A3', fontSize: 12, textDecorationLine: 'underline' }}>{store.barrio && store.police_phone ? 'Cambiar barrio, referencia y cuadrante' : 'Completar mi barrio y el cuadrante de policía'}</Text></T>
            <Text style={{ color: '#BFD3DD', fontSize: 11, marginTop: 2 }}>Toca "Abierto" para abrir o cerrar tu comercio</Text>
          </View>
        </View>
      </View>
      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, marginTop: -14, padding: 16 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <Stat i="shopping-outline" c={O} v={hoy.length} l="Pedidos hoy" />
          <Stat i="trending-up" c={G} v={money(ventas)} l="Ventas hoy" />
          <Stat i="star" c={O} v={rt?.rating ? `★ ${String(rt.rating).replace('.', ',')}` : 'Nuevo'} l="Calificación" />
          <Stat i="clock-outline" c={O} v={rt?.avg_minutes ? `${rt.avg_minutes} min` : '—'} l="Tiempo promedio" />
        </View>
        <MiNota />
        <View style={[s.row, { marginTop: 6, marginBottom: 8 }]}><Text style={[s.h, { marginBottom: 0 }]}>Pedidos recientes</Text><T onPress={() => setTab('pedidos')}><Text style={{ color: B, fontWeight: '700' }}>Ver todos ›</Text></T></View>
        {!mine.length && <Text style={{ marginBottom: 10 }}>Aún no te han hecho pedidos.</Text>}
        {mine.slice(0, 3).map((o) => (
          <View key={o.id} style={[s.card, s.row]}>
            <View style={[s.rowc, { flex: 1 }]}>
              <View style={[s.avatarS, { backgroundColor: '#FDE3D3' }]}><Ico n="shopping-outline" c={O} z={22} /></View>
              <View style={{ marginLeft: 10, flex: 1 }}><Text style={s.b}>{shortId(o.id)}</Text><Text numberOfLines={1} style={{ color: '#666' }}>{itemsTxt(o.items)}</Text></View>
            </View>
            <View style={{ alignItems: 'flex-end' }}><Chip st={o.status} /><Text style={{ color: '#888', fontSize: 11, marginTop: 4 }}>{ago(o.created_at)}</Text></View>
          </View>))}
        <Btn t="+  Crear nuevo producto" on={() => setTab('productos')} />
      </View>
    </ScrollView>
  );
  else if (tab === 'pedidos') {
    const FIN = ['delivered', 'cancelled'];
    const fl = (o: any) => flags[o.id] || {};
    const activos = mine.filter((o) => !FIN.includes(o.status));
    const hist = mine.filter((o) => FIN.includes(o.status) && !fl(o).hidden && !fl(o).saved);
    const guard = mine.filter((o) => FIN.includes(o.status) && fl(o).saved && !fl(o).hidden);
    const lista = vista === 'activos' ? activos : vista === 'historial' ? hist : guard;
    body = (
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <Text style={s.h}>Pedidos</Text>
        <VetoModal order={vetoOrder} onClose={() => setVetoOrder(null)} />
        <Segmento v={vista} set={setVista} items={[['activos', `Activos ${activos.length}`], ['historial', `Historial ${hist.length}`], ['guardados', `Guardados ${guard.length}`]]} />
        {vista === 'historial' && hist.length > 0 && <Btn t="Ocultar todos" c="#D32F2F" on={() => hideMany(hist.map((o) => o.id))} />}
        {!lista.length && <Text style={{ color: '#5B6B77' }}>{vista === 'activos' ? 'No tienes pedidos activos.' : vista === 'historial' ? 'No hay pedidos en el historial.' : 'No has guardado pedidos.'}</Text>}
        {vista === 'activos' ? lista.map((o) => (
          <View key={o.id} style={s.card}>
            <View style={s.row}><Text style={s.b}>{shortId(o.id)} · {money(o.subtotal ?? o.total)}</Text><Crono desde={o.status_at || o.created_at} /></View>
            <View style={{ marginBottom: 6 }}><Chip st={o.status} /></View>
            <Text numberOfLines={2}>{itemsTxt(o.items)}</Text>
            <Text numberOfLines={2} style={{ color: '#666', marginVertical: 4 }}>Entregar en: {o.address}</Text>
            <Text style={{ color: G, fontWeight: '700' }}>Recibes {money(o.merchant_amount ?? o.total)} (comisión {o.commission_pct ?? 0}%: {money(o.commission_amount ?? 0)})</Text>
            <View style={{ marginTop: 6 }}><Acciones o={o} /></View>
            <View style={{ marginTop: 6 }}><Btn t="Imprimir recibo" c="#5B6B77" on={() => imprimirRecibo(o, store)} /></View>
            {!!o.barrio && <View style={{ marginTop: 6 }}><Btn t="Vetar barrio o zona" c="#B3261E" on={() => setVetoOrder(o)} /></View>}
          </View>
        )) : lista.map((o) => (
          <TarjetaHist key={o.id} o={o} titulo={`${money(o.subtotal ?? o.total)} · ${itemsTxt(o.items)}`} detalle={`${ago(o.status_at || o.created_at)}${o.code_confirmed ? ' · Entrega confirmada con código' : ''} · ${o.address}`}
            saved={!!fl(o).saved} onSave={() => mark(o.id, !fl(o).saved, false)} onHide={() => mark(o.id, false, true)} onPrint={() => imprimirRecibo(o, store)} onVeto={o.barrio ? () => setVetoOrder(o) : undefined} />
        ))}
        {vista !== 'activos' && <Text style={{ color: '#5B6B77', fontSize: 12, marginTop: 6 }}>Nada se borra: los pedidos quedan guardados en el sistema. Ocultar solo los quita de esta lista.</Text>}
      </ScrollView>
    );
  }
  else if (tab === 'productos') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>Productos</Text>
      {store && (
        <View style={[s.card, { marginBottom: 10 }]}>
          <Text style={{ fontWeight: '800', fontSize: 15 }}>Zona y barrios sin domicilio</Text>
          <Text numberOfLines={3} style={{ color: '#5B6B77', marginVertical: 4 }}>Elige la zona de tu tienda y los barrios donde no haces domicilios. Tus clientes lo verán en tu tienda.</Text>
          <Btn t="Configurar entregas" c="#5B6B77" on={() => setCfgOpen(true)} />
          <ConfigComercioModal visible={cfgOpen} store={store} onClose={() => setCfgOpen(false)} onSaved={(d: any) => { Object.assign(store, d); }} />
        </View>
      )}
      {store && (
        <View style={[s.card, { marginBottom: 10 }]}>
          <Text style={{ fontWeight: '800', fontSize: 15 }}>Cargar productos desde Excel</Text>
          <Text numberOfLines={3} style={{ color: '#5B6B77', marginVertical: 4 }}>Descarga la plantilla, llénala con todos tus productos y súbela. Es más fácil desde un computador.</Text>
          <Btn t="Abrir cargador de Excel" on={() => Linking.openURL('https://proasechdc-art.github.io/cerquita-web/cargar-productos.html')} />
        </View>
      )}
      {store && <PromosCard store={store} />}
      {store && (
        <View style={[s.card, { marginBottom: 14 }]}>
          <Text style={{ fontWeight: '800', fontSize: 15 }}>Tu menú digital</Text>
          <Text numberOfLines={3} style={{ color: '#5B6B77', marginVertical: 4 }}>Comparte el enlace o imprime el cartel con QR para que tus clientes vean tu menú.</Text>
          <View style={{ flexDirection: 'row', marginHorizontal: -4, marginTop: 6 }}>
            <Btn2 t="Compartir" on={() => Share.share({ message: `Mira el menú de ${store.name}: https://proasechdc-art.github.io/cerquita-web/menu.html?t=${store.id}` })} />
            <Btn2 t="Ver menú" c="#E3EAEE" tc="#14212B" on={() => Linking.openURL(`https://proasechdc-art.github.io/cerquita-web/menu.html?t=${store.id}`)} />
            <Btn2 t="Cartel QR" c="#E3EAEE" tc="#14212B" on={() => Linking.openURL(`https://proasechdc-art.github.io/cerquita-web/menu.html?t=${store.id}&qr=1`)} />
          </View>
        </View>
      )}
      <Inp placeholder="Nombre del producto" value={pn} onChangeText={setPn} />
      <Inp placeholder="Precio (ej. 12000)" keyboardType="number-pad" value={pp} onChangeText={setPp} />
      <View style={[s.rowc, { marginBottom: 8 }]}>
        <T onPress={async () => { const u = await subirFoto(me.id, [1, 1]); if (u) setPimg(u); }} style={[s.chip2, { flexDirection: 'row', alignItems: 'center' }]}>
          <Ico n="camera-outline" c="#0B2A3D" z={18} /><Text style={{ marginLeft: 6, fontWeight: '700', color: '#0B2A3D' }}>{pimg ? 'Cambiar foto' : 'Agregar foto'}</Text>
        </T>
        {!!pimg && <Foto uri={pimg} w={44} r={8} />}
      </View>
      <Btn t="+  Guardar producto" on={addProd} />
      <Text style={[s.h, { marginTop: 18 }]}>Mis productos ({prods.length})</Text>
      {prods.map((p) => (
        <View key={p.id} style={[s.card, s.row]}>
          <T onPress={() => cambiarFotoProducto(p)}><Foto uri={p.image_url} w={52} r={10} bg="#CBD5DA" icon="camera-outline" /></T>
          <View style={{ flex: 1, marginLeft: 10 }}><Text style={s.b}>{p.name}</Text><Text style={{ color: G, fontWeight: '800' }}>{money(p.price)}</Text></View>
          <T onPress={() => delProd(p)}><Ico n="trash-can-outline" c="#D32F2F" z={24} /></T>
        </View>))}
      {!prods.length && <Text>Aún no tienes productos.</Text>}
    </ScrollView>
  );
  else if (tab === 'stats') {
    const entregados = mine.filter((o) => o.status === 'delivered');
    body = (
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
        <Text style={s.h}>Estadísticas</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <Stat i="shopping-outline" c={O} v={mine.length} l="Pedidos totales" />
          <Stat i="check-circle-outline" c={G} v={entregados.length} l="Entregados" />
          <Stat i="cash" c={G} v={money(bal?.merchant_sales || 0)} l="Ventas" />
          <Stat i="percent" c={O} v={money(bal?.merchant_commissions || 0)} l="Comisiones" />
          <Stat i="wallet-outline" c={B} v={money(bal?.merchant_net || 0)} l="Neto" />
          <Stat i="check-decagram" c={G} v={money(bal?.merchant_settled || 0)} l="Liquidado" />
        </View>
        <View style={[s.card, { backgroundColor: '#FFF8F1' }]}>
          <Text style={s.b}>Pendiente por liquidar</Text>
          <Text style={{ fontSize: 24, fontWeight: '900', color: O }}>{money(bal?.merchant_pending || 0)}</Text>
        </View>
        <DineroCard me={me} nombre={store?.name} storeId={store?.id} />
        <Text style={[s.h, { marginTop: 8 }]}>Mis liquidaciones</Text>
        {!liqs.length && <Text>Aún no tienes liquidaciones.</Text>}
        {liqs.map((l) => (
          <View key={l.id} style={[s.card, s.row]}>
            <View><Text style={s.b}>{money(l.net_amount)}</Text><Text style={{ color: '#888', fontSize: 11 }}>{ago(l.created_at)}</Text></View>
            <Text style={{ fontWeight: '800', color: l.status === 'PAGADA' ? G : O }}>{l.status}</Text>
          </View>))}
      </ScrollView>
    );
  } else body = <Perfil me={me} email={email} />;
  return <View style={{ flex: 1 }}><View style={{ flex: 1 }}>{body}</View><TabBar tabs={MT} tab={tab} go={setTab} />{!!store && <BotonPanico rol="comercio" store={store} nombre={me?.name || ''} />}</View>;
}