// Frame filters for the Remote ID receiver. Plain C, no Arduino headers, so the same code is
// compiled into the firmware and into the host test (test/host_filter_test.c).
#pragma once
#include <stddef.h>
#include <stdint.h>
#include <string.h>

static inline int rid_contains(const uint8_t *buf, size_t len, const uint8_t *pat, size_t plen) {
  if (len < plen) return 0;
  for (size_t i = 0; i + plen <= len; i++) {
    if (memcmp(buf + i, pat, plen) == 0) return 1;
  }
  return 0;
}

// ASTM F3411 vendor IE in a beacon: OUI FA:0B:BC, OUI type 0x0D.
static const uint8_t RID_ASTM_IE[] = {0xFA, 0x0B, 0xBC, 0x0D};
// Wi-Fi Alliance NAN service discovery: OUI 50:6F:9A, type 0x13.
static const uint8_t RID_NAN_OUI[] = {0x50, 0x6F, 0x9A, 0x13};
// BLE: AD type 0x16 (service data), UUID 0xFFFA little-endian, app code 0x0D.
static const uint8_t RID_BLE_ODID[] = {0x16, 0xFA, 0xFF, 0x0D};

// f: 802.11 frame from the MAC header on, FCS already removed.
static inline int rid_wifi_match(const uint8_t *f, size_t len) {
  if (len < 24) return 0;
  if (((f[0] >> 2) & 0x3) != 0) return 0;  // management frames only
  uint8_t subtype = (f[0] >> 4) & 0x0F;
  if (subtype == 8) return len > 36 && rid_contains(f + 36, len - 36, RID_ASTM_IE, sizeof RID_ASTM_IE);
  if (subtype == 13) return rid_contains(f + 24, len - 24, RID_NAN_OUI, sizeof RID_NAN_OUI);
  return 0;
}

// p: BLE advertising data (AD structures).
static inline int rid_ble_match(const uint8_t *p, size_t len) {
  return rid_contains(p, len, RID_BLE_ODID, sizeof RID_BLE_ODID);
}
