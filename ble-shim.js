/* Web-Bluetooth look-alike on top of the Capacitor Bluetooth LE plugin, so the app code that talks to the BMS stays the same. */
(function () {
  var C = window.Capacitor;
  if (!C || !(C.isNativePlatform && C.isNativePlatform())) return;
  var BLE = C.Plugins && C.Plugins.BluetoothLe; if (!BLE && C.registerPlugin) { try { BLE = C.registerPlugin('BluetoothLe'); } catch (e) {} }
  if (!BLE) return;
  function full(u) { if (typeof u === 'number') u = u.toString(16).padStart(4, '0'); u = String(u).toLowerCase(); return u.length <= 4 ? '0000' + u.padStart(4, '0') + '-0000-1000-8000-00805f9b34fb' : u; }
  function toHex(u8) { var a = []; for (var i = 0; i < u8.length; i++) a.push(u8[i].toString(16).padStart(2, '0')); return a.join(' '); }
  function fromHex(s) {
    s = String(s || '').trim(); var parts = /\s/.test(s) ? s.split(/\s+/) : (s.match(/../g) || []); var o = new Uint8Array(parts.length);
    for (var i = 0; i < parts.length; i++) o[i] = parseInt(parts[i], 16); return o;
  }
  var inited = false;
  async function init() { if (inited) return; await BLE.initialize({ androidNeverForLocation: true }); inited = true; }
  function Char(dev, svc, id) {
    var self = this, lst = [];
    self.properties = { writeWithoutResponse: true, write: true, notify: true };
    self.addEventListener = function (t, f) { if (t === 'characteristicvaluechanged') lst.push(f); };
    self.startNotifications = async function () {
      await BLE.addListener('notification|' + dev.id + '|' + svc + '|' + id, function (ev) {
        var u8 = fromHex(ev.value); lst.forEach(function (f) { f({ target: { value: { buffer: u8.buffer } } }); });
      });
      await BLE.startNotifications({ deviceId: dev.id, service: svc, characteristic: id });
    };
    self.writeValueWithoutResponse = async function (b) {
      var p = { deviceId: dev.id, service: svc, characteristic: id, value: toHex(b) };
      try { await BLE.writeWithoutResponse(p); } catch (e) { await BLE.write(p); }
    };
    self.writeValue = async function (b) { await BLE.write({ deviceId: dev.id, service: svc, characteristic: id, value: toHex(b) }); };
  }
  navigator.bluetooth = {
    requestDevice: async function (opt) {
      await init();
      var o = await BLE.requestDevice({ optionalServices: ((opt && opt.optionalServices) || []).map(full) });
      var d = o.device || o, id = d.deviceId, dev = { id: id, name: d.name, _l: [] };
      dev.addEventListener = function (t, f) { if (t === 'gattserverdisconnected') dev._l.push(f); };
      dev.gatt = {
        connect: async function () {
          await BLE.addListener('disconnected|' + id, function () { dev._l.forEach(function (f) { f({}); }); });
          await BLE.connect({ deviceId: id, timeout: 15000 });
          return { getPrimaryService: async function (s) { var sv = full(s); return { getCharacteristic: async function (c) { return new Char(dev, sv, full(c)); } }; } };
        },
        disconnect: function () { try { BLE.disconnect({ deviceId: id }); } catch (e) {} }
      };
      return dev;
    }
  };
})();
