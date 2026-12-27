// Small stand-ins for older Android phones whose web engine has not been updated. Loaded only by the Android apps.
if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
if (!Array.prototype.at) { const at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; }; for (const C of [Array, String]) Object.defineProperty(C.prototype, 'at', { value: at, writable: true, configurable: true }); }
if (!window.structuredClone) window.structuredClone = (v) => JSON.parse(JSON.stringify(v)); // the app only copies plain saved data
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...kids) { while (this.firstChild) this.removeChild(this.firstChild); this.append(...kids); };
