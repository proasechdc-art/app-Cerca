import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity as T, ScrollView, Modal, Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import { supabase as sb } from './supabase';
import { s, G, N, O, money, say, Btn, Inp } from './ui';

// "Mi dinero": reclamar el saldo, cuenta de cobro (con comprobante) y recibos de pago.
// Lo usan el comercio y el repartidor.
const ESTP: any = { SOLICITADA: ['En revisión', '#B7791F'], APROBADA: ['Aprobada · pendiente de pago', '#2B6CB0'], RECHAZADA: ['Rechazada', '#C53030'], PAGADA: ['Pagada · confirma que llegó', '#0E8F5B'], CONFIRMADA: ['Pagada y recibida', '#0E8F5B'] };
const ESTC: any = { PENDIENTE: ['En verificación', '#B7791F'], VERIFICADA: ['Verificada', '#0E8F5B'], RECHAZADA: ['Rechazada', '#C53030'] };
const fdt = (iso?: string) => (iso ? new Date(iso).toLocaleString('es-CO', { timeZone: 'America/Bogota', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const cuentaTxt = (a: any) => (a ? (a.kind === 'banco' ? `${a.bank_name || 'Banco'} ${a.account_type || ''}` : a.kind === 'nequi' ? 'Nequi' : 'Daviplata') + ' ****' + String(a.account_number || '').slice(-4) : '—');
const KINDS: any[] = [['nequi', 'Nequi'], ['daviplata', 'Daviplata'], ['banco', 'Banco']];

export function DineroCard({ me, esRepartidor, nombre, storeId }: { me: any; esRepartidor?: boolean; nombre?: string; storeId?: string }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    sb.rpc('my_payouts').then(({ data }) => setN(((data?.pagos || []) as any[]).filter((p) => p.status === 'PAGADA').length));
  }, [open]);
  return (
    <View style={[s.card, { marginBottom: 10, backgroundColor: '#F0FBF5' }]}>
      <Text style={{ fontWeight: '800', fontSize: 15 }}>Mi dinero{n ? `  ·  ${n} pago${n === 1 ? '' : 's'} por confirmar` : ''}</Text>
      <Text style={{ color: '#5B6B77', marginVertical: 4 }}>Reclama lo que ya ganaste, registra tu cuenta de cobro y guarda tus recibos.</Text>
      <Btn t="Abrir Mi dinero" on={() => setOpen(true)} />
      {open && <DineroModal me={me} esRepartidor={esRepartidor} nombre={nombre} storeId={storeId} onClose={() => setOpen(false)} />}
    </View>
  );
}

function DineroModal({ me, esRepartidor, nombre, storeId, onClose }: any) {
  const [d, setD] = useState<any>(null);
  const [efec, setEfec] = useState<any[]>([]);
  const [form, setForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('my_payouts');
    if (error) return say(error);
    setD(data);
    if (storeId) {
      const [{ data: os }, { data: le }] = await Promise.all([
        sb.from('orders').select('id,created_at,delivered_at,total,delivery_fee').eq('store_id', storeId).eq('status', 'delivered').eq('payment_method', 'cash').not('courier_id', 'is', null).order('created_at', { ascending: false }).limit(60),
        sb.from('ledger_entries').select('order_id').eq('kind', 'merchant_cash_received'),
      ]);
      const hechos = new Set((le || []).map((x: any) => x.order_id));
      setEfec((os || []).filter((o: any) => !hechos.has(o.id) && o.total - o.delivery_fee > 0));
    }
  }, [storeId]);
  useEffect(() => { load(); }, [load]);

  const pagos: any[] = d?.pagos || [];
  const c = d?.cuenta;
  const disp = d?.disponible?.net || 0;
  const abierta = pagos.some((p) => p.status === 'SOLICITADA' || p.status === 'APROBADA');
  let why = '';
  if (d) {
    if (!c) why = 'Primero registra tu cuenta de cobro.';
    else if (c.status === 'PENDIENTE') why = 'Tu cuenta está en verificación.';
    else if (c.status === 'RECHAZADA') why = 'Tu cuenta fue rechazada: corrígela.';
    else if (abierta) why = 'Ya tienes una solicitud en curso.';
    else if (disp < d.minimo) why = `El mínimo para reclamar es ${money(d.minimo)}.`;
  }
  const reclamar = () => Alert.alert('Reclamar dinero', `Vas a reclamar ${money(disp)}\nSe pagará a: ${cuentaTxt(c)} (${c.holder_name})`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Enviar solicitud', onPress: async () => { setBusy(true); const { error } = await sb.rpc('request_payout'); setBusy(false); if (error) return say(error); Alert.alert('Listo', 'Solicitud enviada. Te avisaremos cuando se pague.'); load(); } },
  ]);
  const verArchivo = async (path: string) => {
    const { data, error } = await sb.storage.from('pagos').createSignedUrl(path, 300);
    if (error || !data?.signedUrl) return say(error || 'No pude abrir el archivo');
    Linking.openURL(data.signedUrl);
  };
  const recibiEfectivo = (o: any) => Alert.alert('Efectivo recibido', `¿El repartidor te entregó ${money(o.total - o.delivery_fee)} en efectivo?\nCerquita descontará su comisión de lo que te debe.`, [
    { text: 'No', style: 'cancel' },
    { text: 'Sí, lo recibí', onPress: async () => { const { error } = await sb.rpc('confirm_cash_to_merchant', { p_order: o.id }); if (error) return say(error); load(); } },
  ]);
  const confirmar = async (id: string) => { const { error } = await sb.rpc('confirm_payout_received', { p_req: id }); if (error) return say(error); load(); };
  const recibo = async (p: any) => {
    const a = p.account || {};
    const fila = (k: string, v: string) => `<tr><td style="padding:6px;border-bottom:1px solid #eee;color:#667">${k}</td><td style="padding:6px;border-bottom:1px solid #eee;text-align:right"><b>${v}</b></td></tr>`;
    const html = `<html><body style="font-family:Arial;padding:24px;color:#1f2d3a"><h2 style="color:#0E8F5B;margin:0">Cerquita Domicilios</h2><h3>Recibo de pago ${p.receipt_no}</h3><table style="width:100%;border-collapse:collapse;font-size:15px">${fila('Para', nombre || '')}${fila('Titular de la cuenta', a.holder_name || '')}${fila('Cuenta', cuentaTxt(a))}${fila('Solicitado', fdt(p.requested_at))}${fila('Aprobado', fdt(p.decided_at))}${fila('Pagado', fdt(p.paid_at))}${fila('Referencia', p.paid_ref || '—')}${fila('Confirmado', fdt(p.received_at))}${fila('Estado', ESTP[p.status][0])}</table><div style="font-size:30px;font-weight:800;color:#0E8F5B;margin-top:18px">${money(p.amount)}</div></body></html>`;
    try { await Print.printAsync({ html }); } catch (e) { say(e); }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F3F6F8' }}>
        <View style={{ backgroundColor: N, paddingTop: 40, padding: 14, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18, flex: 1 }}>Mi dinero</Text>
          <T onPress={onClose}><Text style={{ color: '#fff', fontWeight: '800' }}>Cerrar</Text></T>
        </View>
        {!d ? <Text style={{ padding: 20 }}>Cargando…</Text> : form ? (
          <CuentaForm me={me} c={c} onCancel={() => setForm(false)} onSaved={() => { setForm(false); load(); }} />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <View style={s.card}>
              <Text style={{ color: '#6B7A85' }}>Disponible para reclamar</Text>
              <Text style={{ fontSize: 34, fontWeight: '900', color: G }}>{money(disp)}</Text>
              {esRepartidor && (d.disponible?.cash || 0) > 0 && <Text style={{ color: '#6B7A85', fontSize: 12 }}>Ya descontamos {money(d.disponible.cash)} de efectivo que debes entregar.</Text>}
              <View style={{ height: 8 }} />
              {busy ? <Text>Enviando…</Text> : why ? <Text style={{ color: '#B7791F' }}>{why}</Text> : <Btn t="Reclamar dinero" on={reclamar} />}
            </View>
            <View style={s.card}>
              <Text style={s.h}>Mi cuenta de cobro</Text>
              {c ? (<>
                <Text style={s.b}>{cuentaTxt(c)} · <Text style={{ color: ESTC[c.status][1] }}>{ESTC[c.status][0]}</Text></Text>
                <Text style={{ color: '#6B7A85', fontSize: 12 }}>Titular: {c.holder_name}{c.holder_relation === 'responsable' ? ' (responsable)' : ''}</Text>
                {c.status === 'RECHAZADA' && <Text style={{ color: '#C53030', fontSize: 12 }}>Motivo: {c.reject_reason}</Text>}
              </>) : <Text style={{ color: '#6B7A85' }}>Aún no has registrado una cuenta.</Text>}
              <View style={{ height: 8 }} />
              <Btn t={c ? 'Cambiar cuenta' : 'Registrar cuenta'} on={() => setForm(true)} c={c ? '#5B6B77' : G} />
            </View>
            {!!efec.length && (
              <View style={s.card}>
                <Text style={s.h}>Efectivo recibido de repartidores</Text>
                <Text style={{ color: '#5B6B77', fontSize: 12, marginBottom: 6 }}>Si el repartidor te entregó en mano el dinero de una venta en efectivo, confírmalo. Ese efectivo ya no se te pagará otra vez.</Text>
                {efec.map((o) => (
                  <View key={o.id} style={[s.row, { marginBottom: 6 }]}>
                    <Text style={{ flex: 1 }}>#{o.id.slice(0, 4).toUpperCase()} · {fdt(o.delivered_at || o.created_at)} · <Text style={{ fontWeight: '800' }}>{money(o.total - o.delivery_fee)}</Text></Text>
                    <T onPress={() => recibiEfectivo(o)} style={[s.chip2, { backgroundColor: G, borderColor: G }]}><Text style={{ fontWeight: '800', color: '#fff' }}>Recibí</Text></T>
                  </View>))}
              </View>)}
            <Text style={s.h}>Mis pagos</Text>
            {!pagos.length && <Text style={{ color: '#6B7A85' }}>Todavía no tienes pagos.</Text>}
            {pagos.map((p) => (
              <View key={p.id} style={s.card}>
                <View style={s.row}>
                  <View style={{ flex: 1 }}><Text style={s.b}>{p.receipt_no ? `Recibo ${p.receipt_no}` : 'Solicitud'}</Text><Text style={{ color: '#888', fontSize: 11 }}>{fdt(p.requested_at)}</Text></View>
                  <Text style={{ fontWeight: '900', color: G, fontSize: 16 }}>{money(p.amount)}</Text>
                </View>
                <Text style={{ fontWeight: '700', color: ESTP[p.status][1], marginTop: 4 }}>{ESTP[p.status][0]}</Text>
                {p.status === 'RECHAZADA' && !!p.reject_reason && <Text style={{ color: '#6B7A85', fontSize: 12 }}>{p.reject_reason}</Text>}
                {p.paid_at && <Text style={{ color: '#6B7A85', fontSize: 12 }}>Pagado el {fdt(p.paid_at)}{p.paid_ref ? ` · Ref. ${p.paid_ref}` : ''}</Text>}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
                  {!!p.receipt_no && p.status !== 'RECHAZADA' && <T onPress={() => recibo(p)} style={s.chip2}><Text style={{ fontWeight: '800', color: N }}>Recibo (PDF)</Text></T>}
                  {!!p.proof_path && <T onPress={() => verArchivo(p.proof_path)} style={s.chip2}><Text style={{ fontWeight: '800', color: N }}>Comprobante</Text></T>}
                  {p.status === 'PAGADA' && <T onPress={() => confirmar(p.id)} style={[s.chip2, { backgroundColor: G, borderColor: G }]}><Text style={{ fontWeight: '800', color: '#fff' }}>Ya recibí el dinero</Text></T>}
                </View>
              </View>))}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

function CuentaForm({ me, c, onCancel, onSaved }: any) {
  const [kind, setKind] = useState(c?.kind || 'nequi');
  const [bank, setBank] = useState(c?.bank_name || ''); const [tipo, setTipo] = useState(c?.account_type || 'ahorros');
  const [num, setNum] = useState(c?.account_number || ''); const [nom, setNom] = useState(c?.holder_name || ''); const [doc, setDoc] = useState(c?.holder_doc || '');
  const [rel, setRel] = useState(c?.holder_relation || 'titular');
  const [img, setImg] = useState<any>(null); const [busy, setBusy] = useState(false);
  const elegir = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, base64: true });
    if (!r.canceled && r.assets?.[0]?.base64) setImg(r.assets[0]);
  };
  const guardar = async () => {
    if (!img) return Alert.alert('Falta el comprobante', 'Sube una foto o captura donde se vea el nombre del titular y el número de la cuenta.');
    if (!/^[0-9\s]{6,20}$/.test(num)) return Alert.alert('Revisa el número', 'Solo dígitos (6 a 20).');
    setBusy(true);
    try {
      const bytes = Uint8Array.from(atob(img.base64), (ch) => ch.charCodeAt(0));
      const path = `${me.id}/cuenta-${Date.now()}.jpg`;
      const up = await sb.storage.from('pagos').upload(path, bytes, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      const { error } = await sb.rpc('save_payout_account', { p_kind: kind, p_bank: bank, p_type: tipo, p_number: num, p_name: nom, p_doc: doc, p_relation: rel, p_proof: path });
      if (error) throw error;
      Alert.alert('Listo', 'Tu cuenta quedó en verificación.');
      onSaved();
    } catch (e) { say(e); } finally { setBusy(false); }
  };
  const chips = (opts: any[], v: string, set: (x: string) => void) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
      {opts.map(([k, l]) => <T key={k} onPress={() => set(k)} style={[s.chip2, v === k && { backgroundColor: G, borderColor: G }]}><Text style={{ fontWeight: '800', color: v === k ? '#fff' : N }}>{l}</Text></T>)}
    </View>);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: '#5B6B77', marginBottom: 10 }}>La cuenta debe estar a nombre tuyo (repartidor) o del comercio / una persona responsable del mismo. Sube un comprobante donde se vea el titular y el número.</Text>
      <Text style={s.b}>Tipo de cuenta</Text>{chips(KINDS, kind, setKind)}
      {kind === 'banco' && (<>
        <Inp placeholder="Banco" value={bank} onChangeText={setBank} />
        {chips([['ahorros', 'Ahorros'], ['corriente', 'Corriente']], tipo, setTipo)}
      </>)}
      <Inp placeholder="Número (celular o cuenta)" keyboardType="number-pad" value={num} onChangeText={setNum} />
      <Inp placeholder="Nombre completo del titular" autoCapitalize="words" value={nom} onChangeText={setNom} />
      <Inp placeholder="Cédula o NIT del titular" value={doc} onChangeText={setDoc} />
      <Text style={s.b}>La cuenta es</Text>{chips([['titular', 'Mía / del comercio'], ['responsable', 'De un responsable']], rel, setRel)}
      <Btn t={img ? 'Comprobante listo ✔ (cambiar)' : 'Subir comprobante de la cuenta'} on={elegir} c="#5B6B77" />
      <View style={{ height: 10 }} />
      {busy ? <Text>Guardando…</Text> : <Btn t="Guardar cuenta" on={guardar} />}
      <View style={{ height: 8 }} /><Btn t="Cancelar" on={onCancel} c="#999" />
    </ScrollView>
  );
}
