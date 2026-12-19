import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Alert, Switch, TouchableOpacity as T } from 'react-native';
import { supabase as sb } from './supabase';
import { s, G, N, O, AT, abrirWeb, money, say, ago, Btn, Btn2, Inp, PassInp, Stat, Logo, TabBar } from './ui';
import { AdminEntregas } from './entregas';

const AUD: any = {
  payment_created: 'Pago creado', payment_approved: 'Pago aprobado (Wompi)', payment_declined: 'Pago rechazado', payment_failed: 'Pago fallido',
  payment_cancelled: 'Pago anulado', payment_amount_mismatch: 'El monto no coincide', payment_event_after_approved: 'Aviso posterior a un pago aprobado',
  order_delivered_ledger: 'Pedido entregado: dinero registrado', settlement_created: 'Liquidación creada', settlement_approved: 'Liquidación aprobada',
  payout_paid: 'Pago al beneficiario confirmado', settlement_closed: 'Liquidación cerrada', settlement_cancelled: 'Liquidación cancelada',
  settings_changed: 'Tarifas cambiadas', order_cancelled: 'Pedido cancelado', refund_confirmed: 'Reembolso confirmado', payment_approved_after_cancel: 'Pago recibido de un pedido cancelado', admin_role_assigned: 'Rol de administrador asignado',
};
const RSN: any = { missing_item: 'Falta un producto', bad_condition: 'Producto en mal estado', wrong_order: 'Pedido equivocado', not_received: 'No le llegó', other: 'Otro problema' };
export function Admin({ me, email }: any) {
  const [tab, setTab] = useState('resumen');
  const [sum, setSum] = useState<any>(null);
  const [pend, setPend] = useState<any[]>([]);
  const [setts, setSetts] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [com, setCom] = useState('');
  const [ccom, setCcom] = useState('');
  const [fee, setFee] = useState('');
  const [tAcc, setTAcc] = useState('');
  const [tPay, setTPay] = useState('');
  const [tCou, setTCou] = useState('');
  const [tGra, setTGra] = useState('');
  const [tAfter, setTAfter] = useState(false);
  const [ref, setRef] = useState('');
  const [dp, setDp] = useState<any>(null); // null=cargando, {activo:boolean}
  const [dpEnr, setDpEnr] = useState<any>(null); const [dpCode, setDpCode] = useState('');
  const cargarDp = useCallback(async () => {
    const { data } = await sb.auth.mfa.listFactors();
    setDp({ activo: !!data?.totp?.some((x: any) => x.status === 'verified') });
  }, []);
  useEffect(() => { cargarDp(); }, [cargarDp]);
  async function dpActivar() {
    const { data: fl } = await sb.auth.mfa.listFactors();
    for (const f of (fl?.all || []) as any[]) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Cerquita ' + Date.now() });
    if (error) return say(/disabled|not enabled/i.test(error.message) ? 'La verificación en dos pasos no está habilitada en Supabase todavía.' : error);
    setDpEnr({ id: data.id, secret: data.totp.secret }); setDpCode('');
  }
  async function dpConfirmar() {
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: dpEnr.id, code: dpCode.trim() });
    if (error) return say('Código incorrecto. Revisa el que muestra tu app e inténtalo de nuevo.');
    setDpEnr(null); await cargarDp(); Alert.alert('¡Listo!', 'La verificación en dos pasos quedó activada.');
  }
  async function dpQuitar() {
    const { data } = await sb.auth.mfa.listFactors();
    for (const f of (data?.totp || []) as any[]) await sb.auth.mfa.unenroll({ factorId: f.id });
    await cargarDp(); Alert.alert('Desactivada', 'Ya no te pediremos código al entrar.');
  }
  const [notas, setNotas] = useState<any[]>([]);
  useEffect(() => { sb.rpc('admin_ratings').then(({ data }: any) => setNotas((data || []).slice().sort((x: any, y: any) => (y.alerta ? 1 : 0) - (x.alerta ? 1 : 0) || (x.stars ?? 9) - (y.stars ?? 9)))); }, [tab]);
  const [cAct, setCAct] = useState('');
  const [cMail, setCMail] = useState('');
  const [cN1, setCN1] = useState('');
  const [cNuevo, setCNuevo] = useState<any>(null);
  const [cVer, setCVer] = useState(false);
  const [claims, setClaims] = useState<any[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [cAmt, setCAmt] = useState('');
  const [cFault, setCFault] = useState('merchant');
  const [cNote, setCNote] = useState('');
  const [refs, setRefs] = useState<any[]>([]);
  // Cupones de comercios (también se muestran en la app Cerquita Móvil)
  const [cps, setCps] = useState<any[]>([]);
  const [tiendas, setTiendas] = useState<any[]>([]);
  const cp0 = { store: '', code: '', desc: '', type: 'percent', value: '', max: '', min: '', uses: '', per: '1', ends: '', payer: 'merchant', pas: true, con: true };
  const [cp, setCp] = useState<any>(cp0);
  const loadCupones = useCallback(async () => {
    const [a, b] = await Promise.all([
      sb.from('store_promotions').select('*, stores(name)').order('created_at', { ascending: false }),
      sb.from('stores').select('id, name').is('deleted_at', null).order('name'),
    ]);
    setCps(a.data || []); setTiendas(b.data || []);
  }, []);
  async function crearCupon() {
    const code = cp.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const value = parseInt(cp.value) || 0;
    const num = (v: string) => (v.trim() === '' ? null : parseInt(v) || null);
    if (!cp.store) return Alert.alert('Falta el comercio', 'Elige a qué comercio pertenece el cupón.');
    if (code.length < 3) return Alert.alert('Falta el código', 'Escribe un código de mínimo 3 letras o números (ej: FM20).');
    if (!cp.desc.trim()) return Alert.alert('Falta la descripción', 'Es lo que verán los clientes, pasajeros y conductores.');
    if (value <= 0 || (cp.type === 'percent' && value > 100)) return Alert.alert('Valor inválido', cp.type === 'percent' ? 'El porcentaje debe estar entre 1 y 100.' : 'Escribe el valor del descuento en pesos.');
    let ends: string | null = null;
    if (cp.ends.trim()) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cp.ends.trim())) return Alert.alert('Fecha inválida', 'Escribe la fecha así: 2026-12-31');
      ends = new Date(cp.ends.trim() + 'T23:59:59-05:00').toISOString();
    }
    const { error } = await sb.from('store_promotions').insert({ store_id: cp.store, code, description: cp.desc.trim(), discount_type: cp.type, value,
      max_discount: num(cp.max), min_subtotal: num(cp.min) || 0, max_uses: num(cp.uses), max_uses_per_user: num(cp.per) || 1,
      paid_by: cp.payer, show_passengers: cp.pas, show_drivers: cp.con, ends_at: ends, created_by: me?.id || null });
    if (error) return say(error.message?.includes('duplicate') ? 'Ese código ya existe. Usa otro.' : error);
    Alert.alert('Cupón creado', `El código ${code} ya se puede usar.`);
    setCp(cp0); loadCupones();
  }
  const load = useCallback(async () => {
    const [a, b, c, d, e] = await Promise.all([
      sb.rpc('admin_summary'), sb.rpc('admin_pending'), sb.rpc('admin_settlements'),
      sb.from('audit_log').select('*').order('id', { ascending: false }).limit(40),
      sb.from('finance_settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    setSum(a.data); setPend(b.data || []); setSetts(c.data || []); setLogs(d.data || []);
    sb.rpc('admin_refunds').then(({ data }) => setRefs(data || []));
    if (e.data) {
      setCom(String(e.data.commission_pct)); setFee(String(e.data.courier_fee)); setCcom(String(e.data.courier_commission_pct ?? 0));
      setTAcc(String(e.data.accept_timeout_minutes)); setTPay(String(e.data.payment_timeout_minutes)); setTCou(String(e.data.courier_timeout_minutes));
      setTGra(String(e.data.cancel_grace_minutes)); setTAfter(!!e.data.client_cancel_after_accept);
    }
  }, []);
  useEffect(() => { load(); sb.rpc('admin_claims').then(({ data }) => setClaims(data || [])); if (tab === 'cupones') loadCupones(); }, [tab]);
  const run = async (p: any, ok: string) => { const { error } = await p; if (error) say(error); else Alert.alert('Listo', ok); load(); };
  const cambiarDatos = async () => {
    const mail = cMail.trim();
    if (!cAct) return Alert.alert('Falta tu contraseña de ahora', 'Escríbela para poder hacer el cambio.');
    if (!mail && !cN1) return Alert.alert('Falta algo nuevo', 'Escribe el correo nuevo, la contraseña nueva, o los dos.');
    if (mail && !/^\S+@\S+\.\S+$/.test(mail)) return Alert.alert('Correo no válido', 'Escribe el correo nuevo completo.');
    if (cN1 && cN1.length < 8) return Alert.alert('Contraseña muy corta', 'La nueva debe tener al menos 8 caracteres.');
    const { error } = await sb.rpc('admin_change_my_credentials', { p_email_actual: '', p_password_actual: cAct, p_email_nuevo: mail, p_password_nueva: cN1 });
    if (error) return say(error);
    setCNuevo({ mail: mail || email, pw: cN1 || '(la misma de antes)', cambioPw: !!cN1 });
    setCAct(''); setCMail(''); setCN1('');
  };
  const sure = (t: string, f: () => void) => Alert.alert(t, '¿Confirmas?', [{ text: 'No' }, { text: 'Sí', onPress: f }]);
  const who = (x: any) => x.name?.trim() || x.email;
  let body: any;
  if (tab === 'resumen') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      {notas.length > 0 && (
        <View style={[s.card, { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E9EC', marginBottom: 12 }]}>
          <Text style={s.b}>Calificaciones de repartidores y comercios</Text>
          {notas.map((n: any) => (
            <View key={n.kind + n.id} style={[s.row, { marginTop: 6 }]}>
              <Text style={{ flex: 1 }}>{n.kind === 'repartidor' ? '🛵' : '🏪'} {n.name}</Text>
              <Text style={{ fontWeight: '800', color: n.alerta ? '#D32F2F' : N }}>{n.stars ? String(n.stars).replace('.', ',') + ' ★' : 'Nuevo'} ({n.rating_count}){n.alerta ? ' ⚠' : ''}</Text>
            </View>))}
          <Text style={{ color: '#888', fontSize: 11, marginTop: 6 }}>⚠ = nota menor a 3,5. Solo es un aviso: tú decides qué hacer.</Text>
        </View>)}
      <Text style={s.h}>Resumen financiero</Text>
      {!sum && <Text>Cargando…</Text>}
      {!!sum && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Stat i="cash-multiple" c={G} v={money(sum.cerquita_revenue)} l="Ingresos Cerquita" />
        <Stat i="shopping-outline" c={O} v={money(sum.sales_total)} l="Ventas totales" />
        <Stat i="check-circle-outline" c={G} v={sum.orders_delivered} l="Pedidos entregados" />
        <Stat i="hand-coin-outline" c={O} v={money(sum.cash_pending)} l="Efectivo en la calle" />
        <Stat i="moped" c={G} v={money(sum.couriers_pending)} l="Por pagar repartidores" />
        <Stat i="storefront-outline" c={G} v={money(sum.merchants_pending)} l="Por pagar comercios" />
      </View>}
      <Text style={{ color: '#666', fontSize: 12 }}>Los pedidos anteriores al módulo financiero no tienen movimientos y no se incluyen en lo pendiente.</Text>
    </ScrollView>
  );
  else if (tab === 'liquidar') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <View style={[s.card, { backgroundColor: '#F0FBF5', marginBottom: 10 }]}>
        <Text style={{ fontWeight: '800' }}>Pagos de "Reclamar dinero"</Text>
        <Text style={{ color: '#5B6B77', marginVertical: 4 }}>Las solicitudes de comercios y repartidores se aprueban y pagan en la página de pagos.</Text>
        <Btn t="Abrir pagos y emergencias" on={() => abrirWeb('admin-pagos.html')} />
      </View>
      <Text style={s.h}>Pendiente por liquidar</Text>
      {!pend.length && <Text>No hay movimientos pendientes.</Text>}
      {pend.map((p) => {
        const rep = p.role === 'repartidor';
        const neto = rep ? Number(p.earnings_pending) - Number(p.cash_pending) : Number(p.merchant_pending);
        return (
          <View key={p.party_id} style={s.card}>
            <Text style={s.b}>{who(p)} · {rep ? 'Repartidor' : 'Comercio'}</Text>
            {rep ? <>
              <View style={s.row}><Text>Ganancias</Text><Text>{money(p.earnings_pending)}</Text></View>
              <View style={s.row}><Text>Efectivo pendiente</Text><Text>- {money(p.cash_pending)}</Text></View>
            </> : <View style={s.row}><Text>Ventas menos comisión</Text><Text>{money(p.merchant_pending)}</Text></View>}
            <View style={[s.row, { marginTop: 4 }]}><Text style={{ fontWeight: '900', color: N }}>{neto >= 0 ? 'Cerquita paga' : 'El repartidor debe'}</Text><Text style={{ fontWeight: '900', color: neto >= 0 ? G : '#D32F2F' }}>{money(Math.abs(neto))}</Text></View>
            <Btn t="Crear liquidación" on={() => sure('Crear liquidación', () => run(sb.rpc('create_settlement', { p_party: p.party_id, p_type: rep ? 'courier' : 'merchant' }), 'Liquidación creada'))} />
          </View>);
      })}
    </ScrollView>
  );
  else if (tab === 'liquidaciones') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <View style={[s.card, { backgroundColor: '#F0FBF5', marginBottom: 10 }]}>
        <Text style={{ fontWeight: '800' }}>Pagos de "Reclamar dinero"</Text>
        <Text style={{ color: '#5B6B77', marginVertical: 4 }}>Las solicitudes de comercios y repartidores se aprueban y pagan en la página de pagos.</Text>
        <Btn t="Abrir pagos y emergencias" on={() => abrirWeb('admin-pagos.html')} />
      </View>
      <Text style={s.h}>Liquidaciones</Text>
      <Inp placeholder="Referencia del pago (comprobante, opcional)" value={ref} onChangeText={setRef} />
      {!!refs.filter((r) => r.status === 'PENDING').length && <Text style={[s.h, { marginTop: 4 }]}>Reembolsos pendientes</Text>}
      {refs.filter((r) => r.status === 'PENDING').map((r) => (
        <View key={r.id} style={[s.card, { backgroundColor: '#FFF8F1' }]}>
          <Text style={s.b}>{money(r.amount)} · {r.email}</Text>
          <Text style={{ color: '#666', fontSize: 12 }}>{r.reason} · {ago(r.created_at)}</Text>
          <Text style={{ color: '#666', fontSize: 11 }}>Referencia Wompi: {r.reference}</Text>
          <Btn t="Ya reembolsé: confirmar" on={() => sure('Confirmar que el dinero ya se devolvió', () => run(sb.rpc('confirm_refund', { p_refund: r.id, p_ref: ref.trim() || 'manual' }), 'Reembolso registrado'))} />
        </View>))}
      {!setts.length && <Text>Aún no hay liquidaciones.</Text>}
      {setts.map((x) => (
        <View key={x.id} style={s.card}>
          <View style={s.row}><Text style={s.b}>{who(x)} · {x.party_type === 'courier' ? 'Repartidor' : 'Comercio'}</Text><Text style={{ fontWeight: '800', color: x.status === 'PAGADA' ? G : O }}>{x.status}</Text></View>
          <Text>Ganancias/ventas {money(x.gross_amount)} - efectivo {money(x.cash_applied)} = neto {money(x.net_amount)}</Text>
          <Text style={{ color: '#888', fontSize: 11, marginBottom: 6 }}>{ago(x.created_at)}</Text>
          {x.status === 'CALCULADA' && <View style={{ flexDirection: 'row', marginHorizontal: -4 }}>
            <Btn2 t="Cancelar" c="#FDE2E2" tc="#D32F2F" on={() => sure('Cancelar liquidación', () => run(sb.rpc('cancel_settlement', { p_id: x.id }), 'Liquidación cancelada'))} />
            <Btn2 t="Aprobar" on={() => sure('Aprobar liquidación', () => run(sb.rpc('approve_settlement', { p_id: x.id }), 'Liquidación aprobada'))} />
          </View>}
          {x.status === 'APROBADA' && x.payout_status === 'PENDING' && <Btn t="Ya pagué: confirmar pago" on={() => sure('Confirmar que el pago se hizo', () => run(sb.rpc('confirm_payout', { p_payout: x.payout_id, p_ref: ref.trim() || 'manual' }), 'Pago confirmado'))} />}
          {x.status === 'APROBADA' && x.net_amount <= 0 && <Btn t="Efectivo recibido: cerrar" on={() => sure('Cerrar liquidación', () => run(sb.rpc('close_settlement', { p_id: x.id, p_ref: ref.trim() || 'manual' }), 'Liquidación cerrada'))} />}
          {x.status === 'APROBADA' && <Btn t="Cancelar liquidación" c="#D32F2F" on={() => sure('Cancelar liquidación', () => run(sb.rpc('cancel_settlement', { p_id: x.id }), 'Liquidación cancelada'))} />}
        </View>))}
    </ScrollView>
  );
  else if (tab === 'reclamos') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>Reclamos</Text>
      {!claims.length && <Text>No hay reclamos.</Text>}
      {claims.map((c) => (
        <View key={c.id} style={[s.card, c.status === 'OPEN' && { backgroundColor: '#FFF8F1' }]}>
          <View style={s.row}><Text style={s.b}>{RSN[c.reason] || c.reason}</Text><Text style={{ fontWeight: '800', color: c.status === 'OPEN' ? O : c.status === 'APPROVED' ? G : '#666' }}>{c.status === 'OPEN' ? 'ABIERTO' : c.status === 'APPROVED' ? 'APROBADO' : 'RECHAZADO'}</Text></View>
          <Text>{c.store_name} · {c.email} · pedido {money(c.order_total)}</Text>
          {!!c.description && <Text style={{ color: '#444', marginVertical: 4 }}>"{c.description}"</Text>}
          <Text style={{ color: '#888', fontSize: 11 }}>{ago(c.created_at)}{c.courier_email ? ` · repartidor ${c.courier_email}` : ''}</Text>
          {c.status !== 'OPEN' && <Text style={{ color: '#666', marginTop: 4 }}>Reembolso {money(c.refund_amount || 0)} · asume: {c.fault}{c.admin_note ? ` · ${c.admin_note}` : ''}</Text>}
          {c.status === 'OPEN' && sel !== c.id && <Btn t="Resolver" on={() => { setSel(c.id); setCAmt(String(c.order_total)); setCFault('merchant'); setCNote(''); }} />}
          {c.status === 'OPEN' && sel === c.id && <>
            <Text style={[s.b, { marginTop: 8 }]}>Valor a reembolsar (0 = rechazar el reclamo)</Text>
            <Inp keyboardType="number-pad" value={cAmt} onChangeText={setCAmt} />
            <Text style={s.b}>¿Quién asume el costo?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {[['merchant', 'Comercio'], ['courier', 'Repartidor'], ['cerquita', 'Cerquita']].map(([k, t]) => (
                <T key={k} onPress={() => setCFault(k)} style={[s.chip2, cFault === k && { backgroundColor: G, borderColor: G }]}><Text style={{ color: cFault === k ? '#fff' : N, fontWeight: '700' }}>{t}</Text></T>))}
            </View>
            <Inp placeholder="Nota (opcional)" value={cNote} onChangeText={setCNote} />
            <View style={{ flexDirection: 'row', marginHorizontal: -4 }}>
              <Btn2 t="Cancelar" c="#EDEDED" tc="#555" on={() => setSel(null)} />
              <Btn2 t="Guardar decisión" on={() => sure('Guardar la decisión', async () => {
                await run(sb.rpc('resolve_claim', { p_claim: c.id, p_refund: parseInt(cAmt) || 0, p_fault: (parseInt(cAmt) || 0) > 0 ? cFault : 'none', p_note: cNote.trim() || null }), 'Decisión guardada');
                setSel(null);
                sb.rpc('admin_claims').then(({ data }) => setClaims(data || []));
              })} />
            </View>
          </>}
        </View>))}
    </ScrollView>
  );
  else if (tab === 'cupones') {
    const chip = (on: boolean, t: string, f: () => void) => <T key={t} onPress={f} style={[s.chip2, on && { backgroundColor: G, borderColor: G }]}><Text style={{ color: on ? '#fff' : N, fontWeight: '700' }}>{t}</Text></T>;
    const set = (k: string) => (v: any) => setCp({ ...cp, [k]: v });
    body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>Nuevo cupón de comercio</Text>
      <Text style={s.b}>Comercio</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{tiendas.map((t) => chip(cp.store === t.id, t.name, () => set('store')(t.id)))}</View>
      <Text style={s.b}>Código (lo escriben al pagar)</Text>
      <Inp placeholder="Ej: FM20" autoCapitalize="characters" value={cp.code} onChangeText={set('code')} />
      <Text style={s.b}>Descripción</Text>
      <Inp placeholder="Ej: 20% en Supermercado FM" value={cp.desc} onChangeText={set('desc')} />
      <Text style={s.b}>Tipo de descuento</Text>
      <View style={{ flexDirection: 'row' }}>{chip(cp.type === 'percent', 'Porcentaje %', () => set('type')('percent'))}{chip(cp.type === 'fixed', 'Valor fijo $', () => set('type')('fixed'))}</View>
      <Inp placeholder={cp.type === 'percent' ? 'Porcentaje (ej: 20)' : 'Valor en pesos (ej: 5000)'} keyboardType="number-pad" value={cp.value} onChangeText={set('value')} />
      {cp.type === 'percent' && <Inp placeholder="Descuento máximo en pesos (opcional)" keyboardType="number-pad" value={cp.max} onChangeText={set('max')} />}
      <Inp placeholder="Compra mínima en pesos (opcional)" keyboardType="number-pad" value={cp.min} onChangeText={set('min')} />
      <Inp placeholder="Usos totales (opcional, vacío = sin límite)" keyboardType="number-pad" value={cp.uses} onChangeText={set('uses')} />
      <Inp placeholder="Usos por persona (normalmente 1)" keyboardType="number-pad" value={cp.per} onChangeText={set('per')} />
      <Inp placeholder="Vence (opcional, ej: 2026-12-31)" value={cp.ends} onChangeText={set('ends')} />
      <Text style={s.b}>¿Quién asume el descuento?</Text>
      <View style={{ flexDirection: 'row' }}>{chip(cp.payer === 'merchant', 'El comercio', () => set('payer')('merchant'))}{chip(cp.payer === 'platform', 'Cerquita', () => set('payer')('platform'))}</View>
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>{cp.payer === 'merchant' ? 'El comercio recibe menos por esa venta.' : 'El comercio recibe lo mismo; Cerquita deja de ganar ese valor.'}</Text>
      <Text style={s.b}>Mostrar también en la app Cerquita Móvil a:</Text>
      <View style={[s.row, { marginVertical: 4 }]}><Text style={{ flex: 1 }}>Pasajeros</Text><Switch value={cp.pas} onValueChange={set('pas')} trackColor={{ true: G }} /></View>
      <View style={[s.row, { marginBottom: 8 }]}><Text style={{ flex: 1 }}>Conductores</Text><Switch value={cp.con} onValueChange={set('con')} trackColor={{ true: G }} /></View>
      <Btn t="Crear cupón" on={() => sure('Crear cupón', crearCupon)} />
      <Text style={[s.h, { marginTop: 20 }]}>Cupones</Text>
      {!cps.length && <Text>Aún no hay cupones.</Text>}
      {cps.map((x) => {
        const vencido = x.ends_at && new Date(x.ends_at) < new Date();
        return (
        <View key={x.id} style={[s.card, !x.active && { opacity: 0.6 }]}>
          <View style={s.row}><Text style={s.b}>{x.code} · {x.stores?.name}</Text><Text style={{ fontWeight: '800', color: vencido ? '#666' : x.active ? G : '#D32F2F' }}>{vencido ? 'VENCIDO' : x.active ? 'ACTIVO' : 'PAUSADO'}</Text></View>
          <Text>{x.description}</Text>
          <Text style={{ color: '#666', fontSize: 12 }}>{x.discount_type === 'percent' ? `${x.value}%` : money(x.value)}{x.max_discount ? ` (máx. ${money(x.max_discount)})` : ''}{x.min_subtotal ? ` · desde ${money(x.min_subtotal)}` : ''} · usos {x.uses}{x.max_uses ? `/${x.max_uses}` : ''} · asume {x.paid_by === 'platform' ? 'Cerquita' : 'el comercio'}{x.ends_at ? ` · vence ${new Date(x.ends_at).toLocaleDateString('es-CO')}` : ''}</Text>
          <Text style={{ color: '#666', fontSize: 12 }}>En Cerquita Móvil: {[x.show_passengers && 'pasajeros', x.show_drivers && 'conductores'].filter(Boolean).join(' y ') || 'no se muestra'}</Text>
          <Btn t={x.active ? 'Pausar cupón' : 'Activar cupón'} c={x.active ? O : G} on={async () => { const { error } = await sb.from('store_promotions').update({ active: !x.active }).eq('id', x.id); if (error) say(error); loadCupones(); }} />
        </View>); })}
    </ScrollView>
  ); }
  else if (tab === 'auditoria') body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <Text style={s.h}>Auditoría</Text>
      {logs.map((l) => (
        <View key={l.id} style={s.card}>
          <View style={s.row}><Text style={s.b}>{AUD[l.action] || l.action}</Text><Text style={{ color: '#888', fontSize: 11 }}>{ago(l.at)}</Text></View>
          <Text style={{ color: '#666', fontSize: 12 }}>{JSON.stringify(l.detail || {}).slice(0, 160)}</Text>
        </View>))}
      {!logs.length && <Text>Sin registros todavía.</Text>}
    </ScrollView>
  );
  else body = (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>Tarifas</Text>
      <Text style={s.b}>Comisión sobre los productos (%)</Text>
      <Inp keyboardType="decimal-pad" value={com} onChangeText={setCom} />
      <Text style={s.b}>Valor del domicilio (pesos)</Text>
      <Inp keyboardType="number-pad" value={fee} onChangeText={setFee} />
      <Text style={s.b}>Comisión al repartidor (% del domicilio)</Text>
      <Inp keyboardType="decimal-pad" value={ccom} onChangeText={setCcom} />
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>Los cambios solo aplican a pedidos nuevos. Los anteriores conservan su valor.</Text>
      <Btn t="Guardar tarifas" on={() => sure('Cambiar tarifas', () => run(sb.rpc('set_finance_settings', { p_commission: parseFloat(com), p_fee: parseInt(fee), p_courier_commission: parseFloat(ccom) }), 'Tarifas actualizadas'))} />
      <AdminEntregas />
      <Text style={[s.h, { marginTop: 24 }]}>Reglas de cancelación</Text>
      <Text style={s.b}>Minutos para que el comercio acepte el pedido</Text>
      <Inp keyboardType="number-pad" value={tAcc} onChangeText={setTAcc} />
      <Text style={s.b}>Minutos para completar el pago electrónico</Text>
      <Inp keyboardType="number-pad" value={tPay} onChangeText={setTPay} />
      <Text style={s.b}>Minutos para conseguir repartidor (pedido listo)</Text>
      <Inp keyboardType="number-pad" value={tCou} onChangeText={setTCou} />
      <View style={[s.row, { marginVertical: 8 }]}>
        <Text style={{ flex: 1, fontWeight: '700', marginRight: 10 }}>El cliente puede cancelar después de que el comercio acepta</Text>
        <Switch value={tAfter} onValueChange={setTAfter} trackColor={{ true: G }} />
      </View>
      <Text style={s.b}>Minutos de gracia para cancelar después de aceptar</Text>
      <Inp keyboardType="number-pad" value={tGra} onChangeText={setTGra} />
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>Los cambios aplican de inmediato a los pedidos que están en curso y a los nuevos.</Text>
      <Btn t="Guardar reglas de cancelación" on={() => sure('Cambiar las reglas de cancelación', () => run(sb.rpc('set_cancel_settings', { p_accept: parseInt(tAcc), p_payment: parseInt(tPay), p_courier: parseInt(tCou), p_grace: parseInt(tGra) || 0, p_after: tAfter }), 'Reglas actualizadas'))} />
      <Text style={[s.h, { marginTop: 24 }]}>Seguridad de mi cuenta</Text>
      {dpEnr ? (
        <View style={s.card}>
          <Text style={s.b}>1. En tu celular abre Google Authenticator y elige "Ingresar clave de configuración".</Text>
          <Text style={s.b}>2. Escribe esta clave (guárdala en un lugar seguro, sirve si pierdes el celular):</Text>
          <Text selectable style={{ fontWeight: '900', color: N, fontSize: 16, marginVertical: 8 }}>{dpEnr.secret}</Text>
          <Text style={s.b}>3. Escribe aquí el código de 6 números que te muestra la app:</Text>
          <Inp keyboardType="number-pad" maxLength={6} value={dpCode} onChangeText={setDpCode} placeholder="000000" />
          <Btn t="Confirmar y activar" on={dpConfirmar} />
          <Btn t="Cancelar" on={() => setDpEnr(null)} c={O} />
        </View>
      ) : dp?.activo ? (
        <View style={s.card}>
          <Text style={s.b}>Verificación en dos pasos: <Text style={{ color: G, fontWeight: '900' }}>ACTIVADA</Text></Text>
          <Text style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>Al entrar te pedimos el código de 6 números de Google Authenticator.</Text>
          <Btn t="Desactivar" on={() => sure('Desactivar la verificación en dos pasos', dpQuitar)} c={O} />
        </View>
      ) : (
        <View style={s.card}>
          <Text style={s.b}>Verificación en dos pasos: <Text style={{ color: O, fontWeight: '900' }}>NO activada</Text></Text>
          <Text style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>Protege el panel: además de la contraseña pedimos un código de tu celular.</Text>
          <Btn t="Activar verificación en dos pasos" on={dpActivar} />
        </View>
      )}
      <Text style={[s.h, { marginTop: 24 }]}>Mi cuenta</Text>
      <Text style={{ marginBottom: 8 }}>{email} · administrador</Text>
      {!cNuevo ? (<>
        <Text style={{ marginBottom: 8 }}>Estás entrando como: <Text style={{ fontWeight: '900' }}>{email}</Text></Text>
        <Text style={s.b}>1. Tu contraseña de ahora</Text>
        <PassInp value={cAct} onChangeText={setCAct} />
        <Text style={s.b}>2. Correo nuevo (vacío si no lo quieres cambiar)</Text>
        <Inp keyboardType="email-address" value={cMail} onChangeText={setCMail} placeholder="nuevo@correo.com" />
        <Text style={s.b}>3. Contraseña nueva (vacía si no la quieres cambiar)</Text>
        <PassInp value={cN1} onChangeText={setCN1} />
        <Btn t="Guardar cambios" on={() => sure('Cambiar tus datos de administrador', cambiarDatos)} />
      </>) : (
        <View style={[s.card, { backgroundColor: '#E8F7EE' }]}>
          <Text style={[s.b, { marginBottom: 8 }]}>¡Listo! Anota tus datos nuevos:</Text>
          <Text style={{ color: '#666', fontSize: 12 }}>Tu nuevo correo</Text>
          <Text style={{ fontWeight: '900', color: N, fontSize: 16, marginBottom: 8 }}>{cNuevo.mail}</Text>
          <Text style={{ color: '#666', fontSize: 12 }}>Tu nueva contraseña</Text>
          <T onPress={() => setCVer(!cVer)}><Text style={{ fontWeight: '900', color: N, fontSize: 16 }}>{cNuevo.cambioPw && !cVer ? '••••••••  (toca para ver)' : cNuevo.pw}</Text></T>
          <Btn t="Entrar de nuevo con estos datos" on={() => { setCNuevo(null); setCVer(false); sb.auth.signOut(); }} />
        </View>
      )}
      <Btn t="Cerrar sesión" on={() => sb.auth.signOut()} c={O} />
    </ScrollView>
  );
  return (
    <View style={{ flex: 1 }}>
      <View style={[s.row, { padding: 14 }]}><Logo k={0.85} /><Text style={{ color: N, fontWeight: '900' }}>Administrador</Text></View>
      <View style={{ flex: 1 }}>{body}</View>
      <TabBar tabs={AT} tab={tab} go={setTab} />
    </View>
  );
}
