// Costura do sensor de frequência cardíaca. As telas e os hooks falam só com este módulo:
//   suportaSensorFC()            o aparelho consegue falar com um bracelete?
//   criarSensorFC()              um sensor novo (um por pessoa medida)
//   aoReceberFC(sensor, fn)      cada leitura chega em fn({ heartRate, energyExpended, ... }); devolve quem cancela
// Hoje tudo isso é o Web Bluetooth (bluetoothHeartRate.js, serviço padrão 0x180D). Num app nativo (Capacitor, ver docs/capacitor.md)
// só este arquivo muda para um plugin BLE; os hooks e as telas não mudam.

import { HeartRateMonitor, isBluetoothSupported } from "./bluetoothHeartRate.js";

export const suportaSensorFC = () => isBluetoothSupported();

export const criarSensorFC = () => new HeartRateMonitor();

export function aoReceberFC(sensor, aoLer) {
  const escuta = (e) => aoLer(e.detail);
  sensor.addEventListener("heartrate", escuta);
  return () => sensor.removeEventListener("heartrate", escuta);
}
