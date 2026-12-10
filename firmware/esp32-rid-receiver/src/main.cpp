// dronedetect ESP32 Remote ID receiver (receive only).
//
// Listens for ASTM F3411 / ASD-STAN EN 4709-002 Remote ID on
//   * Wi-Fi Beacon  (vendor IE, OUI FA:0B:BC, type 0x0D) and Wi-Fi NAN action frames
//     (OUI 50:6F:9A, type 0x13) on one 2.4 GHz channel (default 6), and
//   * Bluetooth LE legacy advertising with service data UUID 0xFFFA.
// Every matching frame is written to USB serial as one line:
//   RID {"k":"wifi","r":-61,"h":"80000000..."}          (802.11 frame, no FCS)
//   RID {"k":"ble","a":"aa:bb:cc:dd:ee:ff","r":-70,"h":"1e16faff0d..."}   (advertising data)
// The host bridge (python -m dronedetect.remoteid.serial_bridge) posts the lines to the
// server's /api/remoteid/frames, which decodes them. Decoding lives on the server so the
// codec verified against opendroneid-core-c is the only one in the system.
//
// Not yet run on hardware: written for the Arduino-ESP32 core 3.x. See docs/SETUP.md.

#include <Arduino.h>
#include <WiFi.h>
#include <esp_wifi.h>
#include <BLEDevice.h>
#include <BLEScan.h>
#include <BLEAdvertisedDevice.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>

#include "rid_filter.h"

#ifndef RID_WIFI_CHANNEL
#define RID_WIFI_CHANNEL 6
#endif

static const size_t MAX_FRAME = 512;

struct Item {
  uint8_t kind;  // 0 = wifi, 1 = ble
  int8_t rssi;
  uint16_t len;
  char addr[18];  // BLE advertiser address "aa:bb:cc:dd:ee:ff"
  uint8_t data[MAX_FRAME];
};

static QueueHandle_t queue;
static volatile uint32_t dropped = 0;

// Wi-Fi frames arrive on the Wi-Fi task and BLE reports on the BLE task, so each kind has
// its own staging buffer; xQueueSend copies it into the queue.
static Item staging[2];

static void push(uint8_t kind, int8_t rssi, const uint8_t *data, size_t len, const char *addr) {
  Item &item = staging[kind];
  if (len > MAX_FRAME) len = MAX_FRAME;
  item.kind = kind;
  item.rssi = rssi;
  item.len = (uint16_t)len;
  memcpy(item.data, data, len);
  if (addr) strlcpy(item.addr, addr, sizeof item.addr); else item.addr[0] = 0;
  if (xQueueSend(queue, &item, 0) != pdTRUE) dropped++;
}

// Called on the Wi-Fi task (not an interrupt): keep it short.
static void on_wifi(void *buf, wifi_promiscuous_pkt_type_t type) {
  if (type != WIFI_PKT_MGMT) return;
  const wifi_promiscuous_pkt_t *pkt = (const wifi_promiscuous_pkt_t *)buf;
  size_t len = pkt->rx_ctrl.sig_len;
  if (len <= 4) return;
  len -= 4;  // strip FCS
  if (rid_wifi_match(pkt->payload, len)) push(0, pkt->rx_ctrl.rssi, pkt->payload, len, nullptr);
}

class BleCallbacks : public BLEAdvertisedDeviceCallbacks {
  void onResult(BLEAdvertisedDevice dev) override {
    const uint8_t *p = dev.getPayload();
    size_t len = dev.getPayloadLength();
    if (!rid_ble_match(p, len)) return;
    push(1, (int8_t)dev.getRSSI(), p, len, dev.getAddress().toString().c_str());
  }
};

static void print_hex(const uint8_t *d, size_t n) {
  static const char *H = "0123456789abcdef";
  for (size_t i = 0; i < n; i++) {
    Serial.write(H[d[i] >> 4]);
    Serial.write(H[d[i] & 0x0F]);
  }
}

static void ble_task(void *) {
  BLEScan *scan = BLEDevice::getScan();
  scan->setAdvertisedDeviceCallbacks(new BleCallbacks(), true /* report duplicates: RID repeats */);
  scan->setActiveScan(false);  // passive: never sends scan requests
  scan->setInterval(100);
  scan->setWindow(99);
  for (;;) {
    scan->start(5, false);
    scan->clearResults();
  }
}

void setup() {
  Serial.begin(921600);
  queue = xQueueCreate(32, sizeof(Item));

  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  esp_wifi_set_promiscuous(false);
  wifi_promiscuous_filter_t filt = {.filter_mask = WIFI_PROMIS_FILTER_MASK_MGMT};
  esp_wifi_set_promiscuous_filter(&filt);
  esp_wifi_set_promiscuous_rx_cb(&on_wifi);
  esp_wifi_set_promiscuous(true);
  esp_wifi_set_channel(RID_WIFI_CHANNEL, WIFI_SECOND_CHAN_NONE);

  BLEDevice::init("");
  xTaskCreate(ble_task, "ble_scan", 4096, nullptr, 1, nullptr);
  Serial.printf("# dronedetect rid receiver ready, wifi channel %d\n", RID_WIFI_CHANNEL);
}

void loop() {
  static Item it;
  static uint32_t last_stat = 0;
  while (xQueueReceive(queue, &it, pdMS_TO_TICKS(100)) == pdTRUE) {
    Serial.print("RID {\"k\":\"");
    Serial.print(it.kind == 0 ? "wifi" : "ble");
    Serial.print("\",");
    if (it.kind == 1) {
      Serial.printf("\"a\":\"%s\",", it.addr);
    }
    Serial.printf("\"r\":%d,\"h\":\"", it.rssi);
    print_hex(it.data, it.len);
    Serial.print("\"}\n");
  }
  if (millis() - last_stat > 10000) {
    last_stat = millis();
    Serial.printf("# alive, dropped=%lu\n", (unsigned long)dropped);
  }
}
