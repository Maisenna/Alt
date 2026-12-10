# ESP32 Remote ID receiver

Receive-only firmware that forwards Remote ID frames (Wi-Fi Beacon, Wi-Fi NAN, Bluetooth LE
legacy) over USB serial to `python -m dronedetect.remoteid.serial_bridge`. See
[docs/SETUP.md § 2b](../../docs/SETUP.md).

* `src/main.cpp`: Wi-Fi promiscuous capture on one channel + passive BLE scan, output queue.
* `src/rid_filter.h`: which frames are forwarded. Plain C; tested on the host against the
  opendroneid-core-c reference frames (`tests/test_firmware_filter.py`).
* Not yet compiled or run on a board.
