// Beneficios en viajes: promociones de la app Cerquita Móvil (transporte) que se usan al pedir un viaje allá.
// Solo lee un servicio público; si no responde, la sección no aparece.
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity as T, Linking, Share } from 'react-native';
import { s, G, N, Ico, money } from './ui';

const URL_PROMOS = 'https://bwcluuunbaxpmdpscekg.supabase.co/functions/v1/promos-viajes';
const APP_VIAJES = 'co.cerquita.app';

export function BeneficiosViajes() {
  const [L, setL] = useState<any[]>([]);
  const [ver, setVer] = useState<any>({});
  useEffect(() => {
    fetch(URL_PROMOS).then((r) => (r.ok ? r.json() : null)).then((j) => setL(j?.promos || [])).catch(() => {});
  }, []);
  if (!L.length) return null;
  const abrir = () => Linking.openURL(`market://details?id=${APP_VIAJES}`).catch(() => Linking.openURL(`https://play.google.com/store/apps/details?id=${APP_VIAJES}`));
  return (
    <View style={{ marginBottom: 8 }}>
      <View style={[s.rowc, { marginBottom: 6 }]}><Ico n="car" c={G} z={22} /><Text style={[s.h, { marginBottom: 0, marginLeft: 6 }]}>Beneficios en viajes</Text></View>
      {L.map((x) => (
        <View key={x.code} style={[s.card, { borderStyle: 'dashed', borderWidth: 1, borderColor: '#9FD8B5' }]}>
          <Text style={s.b}>{x.description || 'Descuento en tu viaje'}</Text>
          <Text style={{ color: '#666', fontSize: 12 }}>Cerquita Móvil{x.max_discount ? ` · hasta ${money(x.max_discount)}` : ''}{x.ends_at ? ` · hasta el ${new Date(x.ends_at).toLocaleDateString('es-CO')}` : ''}</Text>
          {ver[x.code] ? (
            <View style={{ backgroundColor: '#E8F7EE', borderRadius: 10, padding: 10, marginTop: 8, alignItems: 'center' }}>
              <Text style={{ color: G }}>Tu código</Text>
              <Text selectable style={{ color: G, fontSize: 22, fontWeight: '900', letterSpacing: 1 }}>{x.code}</Text>
              <Text style={{ color: G, fontSize: 12, textAlign: 'center' }}>Escríbelo en «Código de descuento» al pedir tu viaje en Cerquita Móvil</Text>
              <View style={[s.rowc, { marginTop: 8 }]}>
                <T onPress={() => Share.share({ message: `Código ${x.code}: ${x.description} en Cerquita Móvil.` })} style={[s.chip2, { marginBottom: 0 }]}><Text style={{ color: N, fontWeight: '700' }}>Compartir</Text></T>
                <T onPress={abrir} style={[s.chip2, { backgroundColor: G, borderColor: G, marginBottom: 0 }]}><Text style={{ color: '#fff', fontWeight: '700' }}>Abrir Cerquita Móvil</Text></T>
              </View>
            </View>
          ) : (
            <T onPress={() => setVer({ ...ver, [x.code]: true })} style={{ backgroundColor: G, borderRadius: 10, padding: 10, alignItems: 'center', marginTop: 8 }}><Text style={{ color: '#fff', fontWeight: '800' }}>Obtener cupón</Text></T>
          )}
        </View>
      ))}
    </View>
  );
}
