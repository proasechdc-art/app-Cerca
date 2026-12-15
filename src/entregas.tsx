import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, Modal, Switch, Alert, TouchableOpacity as T } from 'react-native';
import { supabase as sb } from './supabase';
import { s, G, N, money, say, Btn, Inp } from './ui';

// Vehículos, tipos de entrega y municipios (bicicleta, carro grande, intermunicipal)
export const VEH: any = { bicicleta: 'Bicicleta', moto: 'Moto', carro: 'Carro grande' };
const ETQ: any = { grande: ['Para carro grande', '#F26B21'], intermunicipal: ['Intermunicipal', '#6C4BD6'] };
const sinTilde = (t: string) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Etiqueta de color para pedidos grandes o intermunicipales (no sale nada en un pedido normal)
export function Etiqueta({ o }: any) {
  const e = ETQ[o?.delivery_type];
  if (!e) return null;
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: e[1], borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, marginTop: 8 }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{e[0]}{o.delivery_type === 'intermunicipal' && o.dest_municipio ? ` · ${o.dest_municipio}` : ''}</Text>
    </View>
  );
}

// ---------- Cliente: elegir municipio ----------
function MunicipioPicker({ visible, munis, onClose, onPick }: any) {
  const [q, setQ] = useState('');
  const f = munis.filter((m: any) => sinTilde(m.name).includes(sinTilde(q)));
  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F3F6F8', paddingTop: 40 }}>
        <View style={[s.row, { paddingHorizontal: 16 }]}>
          <Text style={s.h}>Municipio de entrega</Text>
          <T onPress={onClose}><Text style={{ color: '#5B6B77', fontWeight: '700' }}>Cerrar</Text></T>
        </View>
        <TextInput value={q} onChangeText={setQ} placeholder="Busca el municipio…" style={{ margin: 16, padding: 12, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD6DC', fontSize: 16 }} />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
          {f.map((m: any) => (
            <T key={m.id} onPress={() => onPick(m)} style={[s.card, { paddingVertical: 12 }]}>
              <View style={s.row}><Text style={{ fontWeight: '700' }}>{m.name}</Text><Text style={{ color: G, fontWeight: '800' }}>{money(m.fee)}</Text></View>
              <Text style={{ color: '#5B6B77', fontSize: 12 }}>{m.region}</Text>
            </T>))}
          {!f.length && <Text style={{ color: '#5B6B77' }}>No encontramos ese municipio entre los disponibles.</Text>}
        </ScrollView>
      </View>
    </Modal>
  );
}

// Tipo de entrega: normal, grande (carro) u otro municipio
export function TipoEntrega({ dtype, setDtype, muni, setMuni, rateGrande, munis }: any) {
  const [pick, setPick] = useState(false);
  const op = (k: string, t: string, sub: string, on: boolean, press: () => void) => (
    <T key={k} onPress={press} style={{ borderWidth: on ? 2 : 1, borderColor: on ? G : '#CBD6DC', backgroundColor: on ? '#E8F6EE' : '#fff', borderRadius: 12, padding: 12, marginBottom: 8 }}>
      <Text style={{ fontWeight: '800', color: N }}>{t}</Text>
      <Text style={{ color: '#5B6B77', fontSize: 12, marginTop: 2 }}>{sub}</Text>
    </T>
  );
  return (
    <View style={{ marginBottom: 6 }}>
      <Text style={[s.h, { marginTop: 4 }]}>Tipo de entrega</Text>
      {op('normal', 'Normal', 'Moto o bicicleta · pedidos de tamaño normal', dtype === 'normal', () => setDtype('normal'))}
      {rateGrande != null && op('grande', `Grande · ${money(rateGrande)}`, 'Carro · mucho volumen o peso', dtype === 'grande', () => setDtype('grande'))}
      {!!munis.length && op('inter', muni && dtype === 'intermunicipal' ? `Otro municipio: ${muni.name} · ${money(muni.fee)}` : 'Entregar en otro municipio', 'Toca para elegir el municipio', dtype === 'intermunicipal', () => setPick(true))}
      <MunicipioPicker visible={pick} munis={munis} onClose={() => setPick(false)} onPick={(m: any) => { setMuni(m); setDtype('intermunicipal'); setPick(false); }} />
    </View>
  );
}

// ---------- Repartidor: municipios que atiende ----------
export function MunicipiosModal({ visible, inter, sel, onClose, onSaved }: any) {
  const [lista, setLista] = useState<any[]>([]);
  const [on, setOn] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (!visible) return;
    setOn(!!inter); setIds(sel || []); setQ('');
    sb.from('municipios').select('id,name,region').eq('active', true).neq('name', 'Quibdó').order('sort').then(({ data }: any) => setLista(data || []));
  }, [visible]);
  async function guardar() {
    const { error } = await sb.rpc('set_my_intermunicipal', { p_on: on, p_municipios: ids });
    if (error) return say(error);
    onSaved && onSaved(on);
    onClose();
  }
  const f = lista.filter((m) => sinTilde(m.name).includes(sinTilde(q)));
  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#F3F6F8', paddingTop: 40 }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Text style={s.h}>Domicilios entre municipios</Text>
          <View style={[s.card, s.row]}>
            <Text style={{ flex: 1, marginRight: 10, fontWeight: '700' }}>Recibir pedidos hacia otros municipios</Text>
            <Switch value={on} onValueChange={setOn} trackColor={{ true: G }} />
          </View>
          {on && <>
            <Text style={{ fontWeight: '700', marginTop: 8, marginBottom: 6 }}>Municipios que atiendo</Text>
            {!lista.length && <Text style={{ color: '#5B6B77' }}>Por ahora no hay municipios habilitados. Cuando el administrador los active aparecerán aquí.</Text>}
            {!!lista.length && <TextInput value={q} onChangeText={setQ} placeholder="Busca un municipio…" style={{ padding: 12, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD6DC', marginBottom: 8 }} />}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {f.map((m) => { const x = ids.includes(m.id); return (
                <T key={m.id} onPress={() => setIds(x ? ids.filter((i) => i !== m.id) : [...ids, m.id])} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, backgroundColor: x ? '#6C4BD6' : '#E3EAEE', marginRight: 8, marginBottom: 8 }}>
                  <Text style={{ color: x ? '#fff' : '#3B4C58', fontWeight: '700' }}>{m.name}</Text>
                </T>); })}
            </View>
          </>}
          <View style={{ height: 10 }} />
          <Btn t="Guardar" on={guardar} />
          <Btn t="Cerrar" c="#7A8A94" on={onClose} />
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- Repartidor: elegir vehículo (en la pantalla de documentos) ----------
export function VehiculoBloque({ app, me, editable, reload }: any) {
  const actual = app.vehicle_type || me.vehicle_type || 'moto';
  const [veh, setVeh] = useState(actual);
  const [placa, setPlaca] = useState(me.vehicle_plate || '');
  const [cap, setCap] = useState(me.vehicle_capacity_kg ? String(me.vehicle_capacity_kg) : '');
  const [busy, setBusy] = useState(false);
  const INFO: any = { bicicleta: 'Pedidos pequeños y cercanos', moto: 'Pedidos normales', carro: 'Gran volumen o muchos productos' };
  async function guardar() {
    setBusy(true);
    const { error } = await sb.rpc('set_my_vehicle', { p_type: veh, p_plate: placa, p_cap: veh === 'carro' ? parseInt(cap, 10) || null : null });
    setBusy(false);
    if (error) return say(error);
    Alert.alert('Vehículo guardado', 'Revisa abajo los documentos que te pedimos para este vehículo.');
    reload && reload();
  }
  if (!editable) return (
    <View style={[s.card, { marginBottom: 10 }]}><Text style={{ fontWeight: '800', color: N }}>Mi vehículo: {VEH[actual] || actual}</Text></View>
  );
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[s.h, { marginBottom: 6 }]}>¿En qué te mueves?</Text>
      {['bicicleta', 'moto', 'carro'].map((k) => (
        <T key={k} onPress={() => setVeh(k)} style={{ borderWidth: veh === k ? 2 : 1, borderColor: veh === k ? G : '#CBD6DC', backgroundColor: veh === k ? '#E8F6EE' : '#fff', borderRadius: 12, padding: 12, marginBottom: 8 }}>
          <Text style={{ fontWeight: '800', color: N }}>{VEH[k]}</Text>
          <Text style={{ color: '#5B6B77', fontSize: 12, marginTop: 2 }}>{INFO[k]}</Text>
        </T>))}
      {veh !== 'bicicleta' && <Inp placeholder="Placa (ej: ABC12D)" autoCapitalize="characters" value={placa} onChangeText={(t: string) => setPlaca(t.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 7))} />}
      {veh === 'carro' && <Inp placeholder="Capacidad de carga en kg (ej: 800)" keyboardType="number-pad" value={cap} onChangeText={(t: string) => setCap(t.replace(/\D/g, '').slice(0, 5))} />}
      <Btn t={busy ? 'Guardando…' : 'Guardar vehículo'} on={busy ? () => {} : guardar} />
      <Text style={{ color: '#5B6B77', fontSize: 12, marginTop: 4 }}>Según tu vehículo te pedimos los documentos que corresponden. Si lo cambias, guarda de nuevo.</Text>
    </View>
  );
}

// ---------- Administrador: tarifa del carro grande y municipios ----------
export function AdminEntregas() {
  const [grande, setGrande] = useState('');
  const [lista, setLista] = useState<any[]>([]);
  const [ed, setEd] = useState<any>({});
  const [q, setQ] = useState('');
  const load = () => {
    sb.from('delivery_rates').select('key,amount').eq('key', 'grande').maybeSingle().then(({ data }: any) => setGrande(data ? String(data.amount) : ''));
    sb.from('municipios').select('id,name,region,fee,active').neq('name', 'Quibdó').order('sort').then(({ data }: any) => setLista(data || []));
  };
  useEffect(load, []);
  async function guardarGrande() {
    const { error } = await sb.rpc('admin_set_delivery_rate', { p_key: 'grande', p_amount: parseInt(grande, 10) || 0 });
    if (error) return say(error);
    Alert.alert('Listo', 'Tarifa de entrega grande actualizada.');
  }
  async function guardarMuni(m: any) {
    const e = ed[m.id] || {};
    const fee = e.fee !== undefined ? parseInt(e.fee, 10) || 0 : m.fee;
    const active = e.active !== undefined ? e.active : m.active;
    const { error } = await sb.rpc('admin_set_municipio', { p_id: m.id, p_fee: fee, p_active: active });
    if (error) return say(error);
    setEd({ ...ed, [m.id]: undefined });
    load();
  }
  const f = lista.filter((m) => sinTilde(m.name).includes(sinTilde(q)));
  return (
    <View>
      <Text style={[s.h, { marginTop: 24 }]}>Entrega grande (carro)</Text>
      <Text style={s.b}>Valor del domicilio grande (pesos)</Text>
      <Inp keyboardType="number-pad" value={grande} onChangeText={setGrande} />
      <Btn t="Guardar entrega grande" on={guardarGrande} />
      <Text style={[s.h, { marginTop: 24 }]}>Municipios (entregas intermunicipales)</Text>
      <Text style={{ color: '#666', fontSize: 12, marginBottom: 6 }}>Pon el valor del domicilio y activa el municipio para que los clientes puedan pedir hacia allá. Quibdó es la ciudad base y no aparece aquí.</Text>
      <Inp placeholder="Buscar municipio…" value={q} onChangeText={setQ} />
      {f.map((m) => {
        const e = ed[m.id] || {};
        const fee = e.fee !== undefined ? e.fee : String(m.fee);
        const active = e.active !== undefined ? e.active : m.active;
        return (
          <View key={m.id} style={s.card}>
            <View style={s.row}>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: N }}>{m.name}</Text><Text style={{ color: '#5B6B77', fontSize: 12 }}>{m.region}</Text></View>
              <Switch value={active} onValueChange={(v) => setEd({ ...ed, [m.id]: { ...e, active: v } })} trackColor={{ true: G }} />
            </View>
            <Inp keyboardType="number-pad" placeholder="Valor del domicilio" value={fee} onChangeText={(t: string) => setEd({ ...ed, [m.id]: { ...e, fee: t.replace(/\D/g, '') } })} />
            {(e.fee !== undefined || e.active !== undefined) && <Btn t="Guardar" on={() => guardarMuni(m)} />}
          </View>);
      })}
    </View>
  );
}
