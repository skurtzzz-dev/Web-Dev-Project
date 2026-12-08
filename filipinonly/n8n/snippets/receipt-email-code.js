const prep = $('Prepare Receipt Email').first().json;
const o = prep.order || {};
const peso = (n) => 'PHP ' + Number(n || 0).toFixed(2);
const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
let items = [];
try { items = JSON.parse(String(o.items_json || '[]')); } catch (e) { items = []; }
const rows = items.map(it => {
  const details = [it.serving ? 'Serving: '+it.serving : '', it.custom && it.custom.rice && it.custom.rice !== 'No rice' ? it.custom.rice : '', it.custom && it.custom.spice && it.custom.spice !== 'Regular' ? it.custom.spice+' spice' : ''].filter(Boolean).join(' · ');
  const removed = ((it.custom && it.custom.removed) || []).filter(Boolean).map(r => 'No '+r).join(' · ');
  const sub = [details, removed].filter(Boolean).join(' · ');
  return `<tr>
    <td style="padding:10px 0;border-bottom:1px solid #eee7da;font-size:14px;color:#1f1c19;vertical-align:top;">${esc(it.name || 'Item')}${sub ? `<div style="font-size:12px;color:#6d675e;margin-top:4px;">${esc(sub)}</div>` : ''}</td>
    <td style="padding:10px 0;border-bottom:1px solid #eee7da;font-size:13px;color:#1f1c19;text-align:center;font-family:Courier New,monospace;vertical-align:top;">${Number(it.qty||1)}</td>
    <td style="padding:10px 0;border-bottom:1px solid #eee7da;font-size:13px;color:#1f1c19;text-align:right;font-family:Courier New,monospace;vertical-align:top;">${peso(it.line_total)}</td>
  </tr>`;
}).join('') || '<tr><td colspan="3" style="padding:10px 0;color:#6d675e;">Items shown on your receipt page.</td></tr>';
const branch = [o.branch_area, o.branch_city].filter(Boolean).join(', ') || o.branch_city || 'Quezon City';
const addr = [o.delivery_address, o.landmark].filter(Boolean).join(' · ');
const eta = (o.delivery_type === 'Scheduled' && o.scheduled_at) ? o.scheduled_at : '30-45 minutes';
const html = `<div style="margin:0;padding:24px;background:#f6f3ec;font-family:Arial,Helvetica,sans-serif;color:#1f1c19;">
  <div style="max-width:680px;margin:0 auto;background:#fffdf8;border:1px solid #ddd6c9;padding:32px;">
    <div style="font-size:28px;font-weight:900;letter-spacing:-1px;line-height:1;">filipin<span style="color:#c2412d;">only</span></div>
    <div style="font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#6d675e;margin-top:8px;font-family:Courier New,monospace;">${esc(branch)} &middot; Demo receipt</div>
    <div style="margin-top:24px;padding-top:18px;border-top:3px solid #1f1c19;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#c2412d;font-family:Courier New,monospace;font-weight:700;">Order confirmation</div>
    <div style="font-size:30px;font-weight:900;letter-spacing:-1px;margin:10px 0 18px;">Receipt</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #ddd6c9;border-bottom:1px solid #ddd6c9;margin:0 0 22px 0;">
      <tr>
        <td style="padding:14px 12px 6px 0;width:50%;vertical-align:top;"><div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Receipt number</div><div style="font-size:14px;font-weight:700;margin-top:4px;">${esc(o.receipt_number || '')}</div></td>
        <td style="padding:14px 0 6px 0;width:50%;vertical-align:top;"><div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Order number</div><div style="font-size:14px;font-weight:700;margin-top:4px;">${esc(prep.order_number || o.order_number || '')}</div></td>
      </tr>
      <tr>
        <td style="padding:10px 12px 6px 0;vertical-align:top;"><div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Customer</div><div style="font-size:14px;margin-top:4px;">${esc(o.customer_name || '')}</div></td>
        <td style="padding:10px 0 6px 0;vertical-align:top;"><div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Payment</div><div style="font-size:14px;margin-top:4px;">${esc(o.payment_method || '')}</div></td>
      </tr>
      <tr>
        <td style="padding:10px 12px 6px 0;vertical-align:top;"><div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Status</div><div style="font-size:14px;margin-top:4px;">${esc(o.order_status || 'Order received')}</div></td>
        <td style="padding:10px 0 6px 0;vertical-align:top;"><div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Estimated delivery</div><div style="font-size:14px;margin-top:4px;">${esc(eta)}</div></td>
      </tr>
      <tr>
        <td colspan="2" style="padding:10px 0 14px 0;vertical-align:top;"><div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Delivery address</div><div style="font-size:14px;margin-top:4px;">${esc(addr || o.delivery_address || '')}</div></td>
      </tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:18px;">
      <thead><tr>
        <th align="left" style="padding:8px 0;border-bottom:1px solid #ddd6c9;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Item</th>
        <th align="center" style="padding:8px 0;border-bottom:1px solid #ddd6c9;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Qty</th>
        <th align="right" style="padding:8px 0;border-bottom:1px solid #ddd6c9;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d675e;font-family:Courier New,monospace;">Amount</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:300px;margin-left:auto;">
      <tr><td style="padding:6px 0;font-size:13px;color:#6d675e;">Subtotal</td><td align="right" style="padding:6px 0;font-size:13px;color:#1f1c19;font-family:Courier New,monospace;">${peso(o.subtotal)}</td></tr>
      <tr><td style="padding:6px 0;font-size:13px;color:#6d675e;">Discount</td><td align="right" style="padding:6px 0;font-size:13px;color:#1f1c19;font-family:Courier New,monospace;">-${peso(o.discount)}</td></tr>
      <tr><td style="padding:6px 0;font-size:13px;color:#6d675e;">Delivery fee</td><td align="right" style="padding:6px 0;font-size:13px;color:#1f1c19;font-family:Courier New,monospace;">${peso(o.delivery_fee)}</td></tr>
      <tr><td style="padding:12px 0 0 0;border-top:2px solid #1f1c19;font-size:17px;font-weight:800;color:#1f1c19;">Order total</td><td align="right" style="padding:12px 0 0 0;border-top:2px solid #1f1c19;font-size:17px;font-weight:800;color:#1f1c19;font-family:Courier New,monospace;">${peso(o.total)}</td></tr>
    </table>
    <div style="margin-top:28px;padding-top:18px;border-top:1px solid #ddd6c9;text-align:center;color:#6d675e;font-size:12px;line-height:1.6;">
      <div style="font-size:14px;font-weight:700;color:#1f1c19;margin-bottom:6px;">Salamat.</div>
      <div>Payment status: ${esc(o.payment_status || 'Pending')}</div>
      <div style="margin-top:8px;font-size:11px;">This is an academic demo receipt. No real payment was processed.</div>
    </div>
  </div>
</div>`;
return [{ json: { ...prep, email: { ...prep.email, html } } }];
