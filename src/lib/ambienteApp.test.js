import test from "node:test";
import assert from "node:assert/strict";
import { apiBaseDe, urlDaApi, plataformaDe } from "./ambienteApp.js";
import { aoReceberFC } from "./sensorFC.js";

test("apiBaseDe: vazio na web; só http(s); sem barra no fim", () => {
  assert.equal(apiBaseDe(undefined), "");
  assert.equal(apiBaseDe(""), "");
  assert.equal(apiBaseDe("   "), "");
  assert.equal(apiBaseDe("javascript:alert(1)"), "");
  assert.equal(apiBaseDe("//outro.com"), "");
  assert.equal(apiBaseDe("https://sistemafocopersonal.web.app/"), "https://sistemafocopersonal.web.app");
  assert.equal(apiBaseDe(" http://localhost:5001 "), "http://localhost:5001");
});

test("urlDaApi: sem base o caminho é o mesmo de sempre", () => {
  assert.equal(urlDaApi("/api/me", ""), "/api/me");
  assert.equal(urlDaApi("/api/me"), "/api/me");
  assert.equal(urlDaApi("/api/me", "https://x.web.app"), "https://x.web.app/api/me");
  assert.equal(urlDaApi("https://outro.com/y", "https://x.web.app"), "https://outro.com/y");
});

test("plataformaDe: web por padrão; ios e android só pelo Capacitor", () => {
  assert.equal(plataformaDe(undefined), "web");
  assert.equal(plataformaDe({}), "web");
  assert.equal(plataformaDe({ Capacitor: { getPlatform: () => "ios" } }), "ios");
  assert.equal(plataformaDe({ Capacitor: { getPlatform: () => "android" } }), "android");
  assert.equal(plataformaDe({ Capacitor: { getPlatform: () => "web" } }), "web");
  assert.equal(plataformaDe({ Capacitor: { getPlatform: () => "windows" } }), "web");
});

test("aoReceberFC entrega a leitura e para de entregar depois de cancelar", () => {
  const sensor = new EventTarget();
  const lidas = [];
  const parar = aoReceberFC(sensor, (l) => lidas.push(l.heartRate));
  sensor.dispatchEvent(new CustomEvent("heartrate", { detail: { heartRate: 120 } }));
  parar();
  sensor.dispatchEvent(new CustomEvent("heartrate", { detail: { heartRate: 130 } }));
  assert.deepEqual(lidas, [120]);
});
