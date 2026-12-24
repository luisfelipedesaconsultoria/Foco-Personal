import test from "node:test";
import assert from "node:assert/strict";
import { montarPix, crc16 } from "./pix.js";
import { montarCSV, reaisCSV } from "./csv.js";

test("CRC16 do BR Code confere com o valor de referência", () => {
  assert.equal(crc16("123456789"), "29B1");
});

test("Pix copia e cola: termina com o CRC correto, valor com duas casas e nome sem acento", () => {
  const p = montarPix({ chave: "ana@exemplo.com", recebedor: "Ana Lúcia", cidade: "São Paulo", valorCentavos: 12990, identificador: "AB-12" });
  assert.equal(p.slice(-4), crc16(p.slice(0, -4)));
  assert.ok(p.includes("5406129.90"), "valor com duas casas");
  assert.ok(p.includes("5909ANA LUCIA"), "nome sem acento, maiúsculo");
  assert.ok(p.includes("6009SAO PAULO"), "cidade sem acento");
  assert.ok(p.includes("62080504AB12"), "identificador só com letras e números");
});

test("Pix sem valor não leva o campo de valor e sem nome usa o padrão", () => {
  const p = montarPix({ chave: "k", recebedor: "", cidade: "" });
  assert.ok(!p.includes("5404"));
  assert.match(p, /5909RECEBEDOR/);
  assert.match(p, /6006BRASIL/);
});

test("CSV em português: ponto e vírgula, aspas escapadas, BOM e centavos com vírgula", () => {
  const csv = montarCSV(["Nome", "Obs"], [["Ana; Bia", 'disse "oi"'], ["Caio", null]]);
  assert.ok(csv.startsWith("﻿Nome;Obs"));
  assert.ok(csv.includes('"Ana; Bia";"disse ""oi"""'));
  assert.ok(csv.endsWith("Caio;"));
  assert.equal(reaisCSV(12990), "129,90");
  assert.equal(reaisCSV(null), "");
});
