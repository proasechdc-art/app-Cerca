import { Alert } from 'react-native';
import * as Print from 'expo-print';
import { money, shortId } from './ui';

const esc = (v: any) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);

// Imprime (o guarda como PDF) el recibo de un pedido usando el menú de impresión de Android.
export async function imprimirRecibo(o: any, tienda: any) {
  try {
    const items = (o.items || []).map((i: any) => `<tr><td>${esc(i.qty)} x ${esc(i.name)}</td><td class="r">${money((i.qty || 1) * (i.price || 0))}</td></tr>`).join('');
    const sub = o.subtotal ?? (o.items || []).reduce((a: number, i: any) => a + (i.qty || 1) * (i.price || 0), 0);
    const fecha = new Date(o.created_at).toLocaleString('es-CO');
    const pago = o.payment_method === 'cash' ? 'Efectivo' : 'Pago en línea';
    const html = `<html><head><meta name="viewport" content="width=device-width"/><style>
      body{font-family:monospace;font-size:13px;color:#000;margin:0;padding:4px}
      h1{font-size:16px;text-align:center;margin:0 0 2px} .c{text-align:center} .r{text-align:right}
      table{width:100%;border-collapse:collapse} td{padding:2px 0;vertical-align:top} hr{border:0;border-top:1px dashed #000;margin:6px 0}
      .t td{font-weight:bold;font-size:15px}</style></head><body>
      <h1>${esc(tienda?.name || 'Cerquita Domicilios')}</h1>
      <div class="c">Cerquita Domicilios</div><hr/>
      <div>Pedido ${esc(shortId(o.id))}</div><div>${esc(fecha)}</div>
      <div>Entregar en: ${esc(o.address)}</div><hr/>
      <table>${items}</table><hr/>
      <table><tr><td>Subtotal</td><td class="r">${money(sub)}</td></tr>
      <tr><td>Domicilio</td><td class="r">${money(o.delivery_fee ?? 0)}</td></tr>
      <tr class="t"><td>TOTAL</td><td class="r">${money(o.total)}</td></tr></table><hr/>
      <div>Pago: ${esc(pago)}</div><div class="c" style="margin-top:8px">¡Gracias por tu compra!</div></body></html>`;
    await Print.printAsync({ html, width: 226 });
  } catch (e: any) {
    Alert.alert('No se pudo imprimir', 'Revisa que tengas una impresora disponible. En el menú de impresión también puedes guardar el recibo como PDF.');
  }
}
