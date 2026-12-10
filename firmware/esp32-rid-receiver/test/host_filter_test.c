// Host build of the firmware's frame filter. Reads lines "wifi <hex>" or "ble <hex>" on
// stdin and prints 1 (forward) or 0 (drop) per line. Used by tests/test_firmware_filter.py.
#include <stdio.h>
#include <stdlib.h>
#include "../src/rid_filter.h"

int main(void) {
  static char line[8192];
  static uint8_t buf[4096];
  char kind[8];
  while (fgets(line, sizeof line, stdin)) {
    char *hex = line;
    if (sscanf(line, "%7s", kind) != 1) continue;
    while (*hex && *hex != ' ') hex++;
    while (*hex == ' ') hex++;
    size_t n = 0;
    while (hex[0] && hex[1] && hex[0] != '\n' && n < sizeof buf) {
      unsigned v;
      if (sscanf(hex, "%2x", &v) != 1) break;
      buf[n++] = (uint8_t)v;
      hex += 2;
    }
    int hit = kind[0] == 'w' ? rid_wifi_match(buf, n) : rid_ble_match(buf, n);
    printf("%d\n", hit);
  }
  return 0;
}
