// Ajanda alarmları.
// Android uygulaması: telefonun kendi bildirimleriyle, uygulama kapalıyken de çalar (Capacitor LocalNotifications).
// iPhone ve tarayıcı: uygulama açıkken bildirim + ekranda uyarı. Uygulama kapalıyken de çalması için
// her alarm "Telefon takvimine ekle" ile alarmlı takvim etkinliği (.ics) olarak telefonun takvimine eklenir.
import { store, toast, modal, esc, download } from './core.js';

export const ALARM_SECENEK = [['', 'Alarm yok'], ['0', 'Zamanında'], ['10', '10 dakika önce'], ['30', '30 dakika önce'], ['60', '1 saat önce'], ['1440', '1 gün önce'], ['2880', '2 gün önce']];
export const alarmAdi = v => (ALARM_SECENEK.find(x => x[0] === String(v ?? '')) || ALARM_SECENEK[0])[1];

const LN = () => window.Capacitor?.Plugins?.LocalNotifications;
const yerel = () => document.documentElement.dataset.yerel === '1';
export const iPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const anaEkranda = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// 'native' Android uygulaması, 'web' tarayıcı bildirimi, 'yok' bildirim desteklenmiyor
export const ortam = () => (LN() ? 'native' : 'Notification' in window ? 'web' : 'yok');

const etkinlikZamani = a => { const [y, m, d] = a.date.split('-').map(Number); const [h, mi] = (a.time || '09:00').split(':').map(Number); return new Date(y, m - 1, d, h, mi); };
export const alarmZamani = a => (a.alarm === '' || a.alarm == null || !a.date ? null : new Date(etkinlikZamani(a) - Number(a.alarm) * 60000));
const kimlik = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000 + 1; };
const govde = a => `${a.time ? a.time + ' · ' : ''}${a.note ? a.note.slice(0, 120) : alarmAdi(a.alarm)}`;

export async function izinDurumu() {
  const o = ortam();
  if (o === 'native') { try { return (await LN().checkPermissions()).display; } catch { return 'prompt'; } }
  if (o === 'web') return Notification.permission === 'default' ? 'prompt' : Notification.permission;
  return 'yok';
}

// Kullanıcının dokunuşuyla çağrılmalı (iPhone başka türlü izin penceresi açmaz)
export async function izinIste() {
  const o = ortam();
  localStorage.setItem('bt:alarm-izin', '1');
  if (o === 'native') {
    const r = await LN().requestPermissions();
    try { if ((await LN().checkExactNotificationSetting()).exact_alarm !== 'granted') await LN().changeExactNotificationSetting(); } catch {}
    await planla();
    return r.display;
  }
  if (o === 'web') return await Notification.requestPermission();
  return 'yok';
}

// Android: bekleyen bütün ajanda alarmlarını telefona kur (kayıt değişince yeniden)
let planlaniyor = null;
export function planla() {
  if (ortam() !== 'native') return Promise.resolve();
  return (planlaniyor = (planlaniyor || Promise.resolve()).then(async () => {
    const ln = LN();
    try {
      const p = await ln.getPending();
      if (p.notifications?.length) await ln.cancel({ notifications: p.notifications.map(n => ({ id: n.id })) });
      const now = Date.now();
      const list = store.list('agenda').filter(a => !a.done).map(a => ({ a, at: alarmZamani(a) })).filter(x => x.at && x.at > now).slice(0, 60);
      if (list.length) await ln.schedule({ notifications: list.map(({ a, at }) => ({ id: kimlik(a.id), title: (a.acil ? 'ACİL: ' : '') + a.title, body: govde(a), schedule: { at, allowWhileIdle: true }, extra: { id: a.id } })) });
    } catch (e) { console.warn('alarm', e); }
  }));
}

// Tarayıcı: uygulama açıkken zamanı gelen alarmı göster
function denetle() {
  const now = Date.now();
  let atilan = {}; try { atilan = JSON.parse(localStorage.getItem('bt:alarm-atilan') || '{}'); } catch {}
  for (const a of store.list('agenda')) {
    const at = alarmZamani(a); if (!at || a.done) continue;
    const k = a.id + '@' + at.getTime();
    if (at <= now && now - at < 6 * 3600e3 && !atilan[k]) {
      atilan[k] = now;
      calar(a);
    }
  }
  for (const k in atilan) if (now - atilan[k] > 7 * 864e5) delete atilan[k];
  localStorage.setItem('bt:alarm-atilan', JSON.stringify(atilan));
}
async function calar(a) {
  const baslik = (a.acil ? 'ACİL: ' : '') + a.title;
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      const r = await navigator.serviceWorker?.getRegistration?.();
      if (r) await r.showNotification(baslik, { body: govde(a), tag: a.id, icon: 'img/logo.png' });
      else new Notification(baslik, { body: govde(a), tag: a.id });
    }
  } catch {}
  try { navigator.vibrate?.([300, 150, 300]); } catch {}
  modal('⏰ Hatırlatma', `<p><b>${esc(baslik)}</b></p><p class="muted">${esc(a.date)} ${esc(a.time || '')}</p>${a.note ? `<p>${esc(a.note)}</p>` : ''}<div class="row end"><a class="btn red" href="#ajanda">Ajandayı aç</a></div>`);
}

// Telefonun takvimine alarmlı etkinlik (.ics): iPhone ve Android takvimi alarmı uygulama kapalıyken de çalar
const icsMetin = s => String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
const icsZaman = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
export function ics(a) {
  const bas = etkinlikZamani(a), bit = new Date(+bas + (a.time ? 40 : 60) * 60000);
  const st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const satir = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BILGE TURK//Ajanda//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${a.id || Date.now()}@bilgeturk`, `DTSTAMP:${st}`, `DTSTART:${icsZaman(bas)}`, `DTEND:${icsZaman(bit)}`,
    `SUMMARY:${icsMetin((a.acil ? 'ACİL: ' : '') + a.title)}`, `DESCRIPTION:${icsMetin((a.note || '') + '\n— BİLGE TÜRK')}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsMetin(a.title)}`, `TRIGGER:-PT${Number(a.alarm || 0)}M`, 'END:VALARM'];
  if (Number(a.alarm) >= 60) satir.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsMetin(a.title)}`, 'TRIGGER:-PT10M', 'END:VALARM');
  satir.push('END:VEVENT', 'END:VCALENDAR');
  return satir.join('\r\n') + '\r\n';
}
export async function takvimeEkle(a) {
  const ad = 'alarm-' + (a.date || '') + '.ics';
  const blob = new Blob([ics(a)], { type: 'text/calendar;charset=utf-8' });
  if (iPhone() && yerel() && !window.Capacitor) {
    // iPhone Safari: takvim dosyasını açınca "Takvime ekle" penceresi gelir
    const u = URL.createObjectURL(blob);
    const w = window.open(u, '_blank');
    if (!w) location.href = u;
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    return true;
  }
  return download(ad, blob);
}

// Kayıttan sonra: ortama göre alarmı kur ya da takvime eklemeyi öner
export async function alarmKaydedildi(a) {
  if (a.alarm === '' || a.alarm == null) return;
  const at = alarmZamani(a);
  if (!at || at < Date.now()) return toast('Alarm zamanı geçmiş; tarih ve saati kontrol edin.', 'err');
  const o = ortam(), iz = await izinDurumu();
  if (o === 'native') {
    if (iz !== 'granted') await izinIste();
    await planla();
    return toast(`Alarm kuruldu: ${at.toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}`);
  }
  const m = modal('Alarm kuruldu', `<p><b>${esc(a.title)}</b></p><p>Alarm: ${esc(at.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }))} (${esc(alarmAdi(a.alarm).toLocaleLowerCase('tr'))})</p>
    ${iz === 'granted' ? '<p>Uygulama açıkken bildirim gelir.</p>' : o === 'web' ? '<p>Uygulama açıkken bildirim gelmesi için izin verin.</p><div class="row"><button class="btn ghost" id="alIzin">Bildirim izni ver</button></div>' : ''}
    <p class="muted">Uygulama kapalıyken de telefonunuzun çalması için alarmı telefonunuzun takvimine ekleyin. Takvim, alarmı zamanında kendisi çalar.${iPhone() ? ' iPhone\'da açılan pencerede "Takvime ekle"ye dokunun.' : ''}</p>
    <div class="row end"><button class="btn red" id="alTak">Telefon takvimine ekle</button></div>`);
  m.el.querySelector('#alTak').onclick = async () => { if (await takvimeEkle(a)) m.close(); };
  m.el.querySelector('#alIzin')?.addEventListener('click', async e => { const r = await izinIste(); e.target.textContent = r === 'granted' ? 'İzin verildi' : 'İzin verilmedi'; e.target.disabled = true; });
}

// İlk açılışta bir kez: alarm için izin iste (yalnızca telefon uygulaması ve herkese açık sürüm)
export function ilkAcilis() {
  if (!yerel() || localStorage.getItem('bt:alarm-izin')) return;
  const o = ortam();
  const iosTarayici = iPhone() && !anaEkranda() && !window.Capacitor;
  if (o === 'yok' && !iosTarayici) return;
  setTimeout(() => {
    const m = modal('Hatırlatma izni', `<p>BİLGE TÜRK, ajandaya alarm kurduğunuz işler ve yaklaşan acil konular için sizi uyarır. Bunun için bildirim izni gerekir. İzin yalnızca hatırlatma göstermek için kullanılır; bilgileriniz telefonunuzda kalır.</p>
      ${iosTarayici ? '<p class="muted">iPhone\'da bildirim için önce uygulamayı ana ekrana ekleyin (Safari\'de Paylaş ▸ Ana Ekrana Ekle) ve oradan açın. Ayrıca her alarmı "Telefon takvimine ekle" ile iPhone takvimine ekleyebilirsiniz; takvim alarmı uygulama kapalıyken de çalar.</p>' : ''}
      <div class="row end"><button class="btn ghost" id="izS">Şimdi değil</button>${o !== 'yok' ? '<button class="btn red" id="izV">İzin ver</button>' : ''}</div>`);
    m.el.querySelector('#izS').onclick = () => { localStorage.setItem('bt:alarm-izin', '1'); m.close(); };
    m.el.querySelector('#izV')?.addEventListener('click', async () => { const r = await izinIste(); m.close(); toast(r === 'granted' ? 'Bildirim izni verildi' : 'İzin verilmedi; ayarlardan açabilirsiniz', r === 'granted' ? '' : 'err'); });
  }, 1200);
}

export function baslat() {
  if (ortam() === 'native') {
    planla();
    LN().addListener?.('localNotificationActionPerformed', () => { location.hash = '#ajanda'; });
  } else {
    setInterval(denetle, 30000);
    setTimeout(denetle, 4000);
  }
  ilkAcilis();
}
