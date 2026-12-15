import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity as T, ScrollView, Modal, Switch, Alert } from 'react-native';
import { supabase as sb } from './supabase';
import { s, G, N, O, money, say, Btn, Inp } from './ui';

// Tarjeta "Promociones" para la app del comercio: crear, pausar y mostrar cupones en la tienda virtual.
export function PromosCard({ store }: { store: any }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[s.card, { marginBottom: 10 }]}>
      <Text style={{ fontWeight: '800', fontSize: 15 }}>Promociones y cupones</Text>
      <Text numberOfLines={3} style={{ color: '#5B6B77', marginVertical: 4 }}>Crea cupones de descuento para tus clientes. El descuento lo asume tu comercio.</Text>
      <Btn t="Abrir promociones" on={() => setOpen(true)} />
      {open && <PromosModal store={store} onClose={() => setOpen(false)} />}
    </View>
  );
}

const bogotaPlus = (days: number) => {
  const d = new Date(Date.now() - 5 * 3600e3 + days * 864e5);
  return d.toISOString().slice(0, 10);
};
const fmtFecha = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short' });

function PromosModal({ store, onClose }: { store: any; onClose: () => void }) {
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(false);
  const [code, setCode] = useState(''); const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [val, setVal] = useState(''); const [min, setMin] = useState(''); const [uses, setUses] = useState(''); const [days, setDays] = useState('30'); const [show, setShow] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb.from('store_promotions').select('*').eq('store_id', store.id).order('created_at', { ascending: false });
    if (error) say(error);
    setList(data || []); setLoading(false);
  }, [store.id]);
  useEffect(() => { load(); }, [load]);

  const estado = (p: any) => {
    if (!p.active) return ['Pausada', '#8A98A3'];
    if (p.ends_at && new Date(p.ends_at).getTime() < Date.now()) return ['Vencida', '#8A98A3'];
    if (p.max_uses != null && p.uses >= p.max_uses) return ['Agotada', '#B3261E'];
    return ['Activa', '#14703A'];
  };
  async function toggleActive(p: any) {
    const { error } = await sb.rpc('store_set_promo_active', { p_promo: p.id, p_active: !p.active });
    if (error) say(error); else load();
  }
  async function toggleShow(p: any) {
    const { error } = await sb.rpc('store_set_promo_show', { p_promo: p.id, p_show: !p.show_in_store });
    if (error) say(error); else load();
  }
  async function crear() {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(c)) return Alert.alert('Código no válido', 'Usa de 3 a 20 letras o números, sin espacios.');
    const v = parseInt(val, 10);
    if (!(v >= 1) || (type === 'percent' && v > 100)) return Alert.alert('Valor no válido', type === 'percent' ? 'Escribe un porcentaje de 1 a 100.' : 'Escribe el valor del descuento en pesos.');
    const d = parseInt(days, 10);
    if (!(d >= 1 && d <= 365)) return Alert.alert('Duración no válida', 'Escribe de 1 a 365 días.');
    const mu = uses.trim() ? parseInt(uses, 10) : null;
    if (mu !== null && !(mu >= 1)) return Alert.alert('Máximo de usos no válido', 'Déjalo vacío para no poner límite.');
    setSaving(true);
    const { error } = await sb.rpc('store_create_promo', { p_store: store.id, p_code: c, p_type: type, p_value: v, p_min: min.trim() ? parseInt(min, 10) || 0 : 0, p_max_uses: mu, p_ends: bogotaPlus(d), p_max_discount: null, p_show: show });
    setSaving(false);
    if (error) return say(error);
    setForm(false); setCode(''); setVal(''); setMin(''); setUses(''); setDays('30'); setShow(true); load();
    Alert.alert('Promoción creada', 'Tus clientes ya pueden usar el código ' + c + '.');
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={{ backgroundColor: N, padding: 16, paddingTop: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '900' }}>Promociones</Text>
          <T onPress={onClose}><Text style={{ color: '#fff', fontWeight: '800' }}>Cerrar</Text></T>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Btn t={form ? 'Cancelar' : '+  Nueva promoción'} c={form ? '#5B6B77' : G} on={() => setForm(!form)} />
          {form && (
            <View style={[s.card, { marginTop: 4 }]}>
              <Text style={s.b}>Nueva promoción</Text>
              <Inp placeholder="Código (ej. VERANO20)" autoCapitalize="characters" maxLength={20} value={code} onChangeText={(v: string) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
              <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                {([['percent', 'Porcentaje %'], ['fixed', 'Valor fijo $']] as const).map(([k, t]) => (
                  <T key={k} onPress={() => setType(k)} style={[s.chip2, type === k && { backgroundColor: G, borderColor: G }]}><Text style={{ color: type === k ? '#fff' : N, fontWeight: '800' }}>{t}</Text></T>))}
              </View>
              <Inp placeholder={type === 'percent' ? 'Porcentaje (1 a 100)' : 'Descuento en pesos'} keyboardType="number-pad" value={val} onChangeText={(v: string) => setVal(v.replace(/\D/g, ''))} />
              <Inp placeholder="Compra mínima en pesos (opcional)" keyboardType="number-pad" value={min} onChangeText={(v: string) => setMin(v.replace(/\D/g, ''))} />
              <Inp placeholder="Máximo de usos (vacío = sin límite)" keyboardType="number-pad" value={uses} onChangeText={(v: string) => setUses(v.replace(/\D/g, ''))} />
              <Inp placeholder="Válida por cuántos días" keyboardType="number-pad" value={days} onChangeText={(v: string) => setDays(v.replace(/\D/g, ''))} />
              <Text style={{ color: '#5B6B77', fontSize: 12, marginBottom: 8 }}>Vence el {fmtFecha(bogotaPlus(parseInt(days, 10) || 0) + 'T12:00:00-05:00')}.</Text>
              <View style={[s.row, { marginBottom: 10 }]}><Text style={{ flex: 1 }}>Mostrar en mi tienda virtual</Text><Switch value={show} onValueChange={setShow} trackColor={{ true: G }} /></View>
              <Btn t={saving ? 'Creando…' : 'Crear promoción'} on={saving ? () => {} : crear} />
            </View>
          )}
          <Text style={[s.h, { marginTop: 14 }]}>Mis promociones</Text>
          {loading && <Text>Cargando…</Text>}
          {!loading && !list.length && <Text style={{ color: '#5B6B77' }}>Aún no tienes promociones. Crea la primera con el botón verde.</Text>}
          {list.map((p) => {
            const [e, col] = estado(p);
            return (
              <View key={p.id} style={s.card}>
                <View style={s.row}>
                  <Text style={{ fontWeight: '900', fontSize: 16, color: N }}>{p.code}</Text>
                  <Switch value={!!p.active} onValueChange={() => toggleActive(p)} trackColor={{ true: G }} />
                </View>
                <Text>{p.discount_type === 'percent' ? `${p.value}% de descuento` : `${money(p.value)} de descuento`}{p.min_subtotal ? ` · mín. ${money(p.min_subtotal)}` : ''}</Text>
                <Text style={{ color: '#5B6B77', fontSize: 12, marginVertical: 3 }}>{p.uses}{p.max_uses != null ? ` / ${p.max_uses}` : ''} usos{p.ends_at ? ` · hasta ${fmtFecha(p.ends_at)}` : ''}</Text>
                <View style={s.row}>
                  <Text style={{ color: col, fontWeight: '800' }}>{e}</Text>
                  <T onPress={() => toggleShow(p)}><Text style={{ color: p.show_in_store ? G : '#5B6B77', fontWeight: '800' }}>{p.show_in_store ? 'En tu tienda ✓' : 'Mostrar en tienda'}</Text></T>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}
