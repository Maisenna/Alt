/*
 * Generates Remote ID test vectors with the reference implementation
 * opendroneid-core-c (Apache-2.0, https://github.com/opendroneid/opendroneid-core-c).
 *
 * For each random UAS, it encodes a Wi-Fi Beacon frame (ASD-STAN / ASTM F3411
 * message pack), decodes it again with the reference decoder and prints one JSON
 * line: the raw frame, the 25-byte messages and the reference-decoded fields.
 * tests/test_remoteid_reference.py checks our Python decoder and encoder against it.
 *
 * Build: see tools/odid_vectors/build.sh
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "opendroneid.h"

static double frand(double lo, double hi) { return lo + (hi - lo) * ((double) rand() / RAND_MAX); }

static void hex(const uint8_t *b, size_t n) {
    for (size_t i = 0; i < n; i++) printf("%02x", b[i]);
}

static void jstr(const char *s, size_t max) {
    putchar('"');
    for (size_t i = 0; i < max && s[i]; i++) {
        char c = s[i];
        if (c == '"' || c == '\\') putchar('\\');
        putchar(c);
    }
    putchar('"');
}

static void rand_id(char *out, size_t n) {
    const char *cs = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
    size_t len = 4 + rand() % (n - 4);
    for (size_t i = 0; i < len; i++) out[i] = cs[rand() % 34];
    out[len] = 0;
}

int main(int argc, char **argv) {
    int n = argc > 1 ? atoi(argv[1]) : 200;
    srand(argc > 2 ? atoi(argv[2]) : 42);

    for (int k = 0; k < n; k++) {
        ODID_UAS_Data uas;
        odid_initUasData(&uas);

        uas.BasicID[0].UAType = rand() % 16;
        uas.BasicID[0].IDType = 1 + rand() % 4;
        rand_id(uas.BasicID[0].UASID, ODID_ID_SIZE);
        uas.BasicIDValid[0] = 1;

        ODID_Location_data *L = &uas.Location;
        L->Status = rand() % 5;
        L->Direction = (float) frand(0, 359.9);
        L->SpeedHorizontal = (float) frand(0, 80);
        L->SpeedVertical = (float) frand(-20, 20);
        L->Latitude = frand(-89, 89);
        L->Longitude = frand(-179, 179);
        L->AltitudeBaro = (float) frand(-100, 3000);
        L->AltitudeGeo = (float) frand(-100, 3000);
        L->HeightType = rand() % 2;
        L->Height = (float) frand(0, 500);
        L->HorizAccuracy = rand() % 13;
        L->VertAccuracy = rand() % 7;
        L->BaroAccuracy = rand() % 7;
        L->SpeedAccuracy = rand() % 5;
        L->TSAccuracy = rand() % 16;
        L->TimeStamp = (float) frand(0, 3599);
        uas.LocationValid = 1;

        uas.SelfID.DescType = rand() % 3;
        snprintf(uas.SelfID.Desc, sizeof(uas.SelfID.Desc), "flight %d", k);
        uas.SelfIDValid = 1;

        ODID_System_data *S = &uas.System;
        S->OperatorLocationType = rand() % 3;
        S->ClassificationType = rand() % 2;
        S->OperatorLatitude = frand(-89, 89);
        S->OperatorLongitude = frand(-179, 179);
        S->AreaCount = 1 + rand() % 100;
        S->AreaRadius = (rand() % 255) * 10;
        S->AreaCeiling = (float) frand(0, 1000);
        S->AreaFloor = (float) frand(-100, 100);
        S->CategoryEU = rand() % 4;
        S->ClassEU = rand() % 8;
        S->OperatorAltitudeGeo = (float) frand(-100, 2000);
        S->Timestamp = 100000000u + (uint32_t) rand();
        uas.SystemValid = 1;

        uas.OperatorID.OperatorIdType = 0;
        rand_id(uas.OperatorID.OperatorId, ODID_ID_SIZE);
        uas.OperatorIDValid = 1;

        uint8_t frame[1024];
        char mac[6] = {0x60, 0x60, 0x1f, (char) (k >> 8), (char) k, 0x01};
        int len = odid_wifi_build_message_pack_beacon_frame(&uas, mac, "RID-TEST", 8, 1000,
                                                            (uint8_t) k, frame, sizeof(frame));
        if (len < 0) { fprintf(stderr, "build failed %d\n", len); return 1; }

        /* Locate the message pack: vendor IE FA:0B:BC type 0x0D, 1 byte counter, then pack */
        int pack_off = -1;
        for (int i = 0; i + 5 < len; i++)
            if (frame[i] == 0xDD && frame[i + 2] == 0xFA && frame[i + 3] == 0x0B &&
                frame[i + 4] == 0xBC && frame[i + 5] == 0x0D) { pack_off = i + 7; break; }
        if (pack_off < 0) { fprintf(stderr, "no IE\n"); return 1; }

        ODID_UAS_Data dec;
        if (odid_message_process_pack(&dec, frame + pack_off, len - pack_off) < 0) {
            fprintf(stderr, "decode failed\n"); return 1;
        }
        const ODID_MessagePack_encoded *pk = (const ODID_MessagePack_encoded *) (frame + pack_off);

        uint8_t nan[1024];
        int nan_len = odid_wifi_build_message_pack_nan_action_frame(&uas, mac, (uint8_t) k, nan, sizeof(nan));
        if (nan_len < 0) { fprintf(stderr, "nan build failed %d\n", nan_len); return 1; }

        printf("{\"nan_frame\":\"");
        hex(nan, nan_len);
        printf("\",\"frame\":\"");
        hex(frame, len);
        printf("\",\"messages\":[");
        for (int m = 0; m < pk->MsgPackSize; m++) {
            if (m) putchar(',');
            putchar('"'); hex(pk->Messages[m].rawData, ODID_MESSAGE_SIZE); putchar('"');
        }
        printf("],\"basic_id\":{\"ua_type\":%d,\"id_type\":%d,\"uas_id\":",
               dec.BasicID[0].UAType, dec.BasicID[0].IDType);
        jstr(dec.BasicID[0].UASID, ODID_ID_SIZE);
        L = &dec.Location;
        printf("},\"location\":{\"status\":%d,\"direction\":%.6f,\"speed_horizontal\":%.6f,"
               "\"speed_vertical\":%.6f,\"latitude\":%.9f,\"longitude\":%.9f,"
               "\"altitude_baro\":%.6f,\"altitude_geo\":%.6f,\"height_type\":%d,\"height\":%.6f,"
               "\"horiz_accuracy\":%d,\"vert_accuracy\":%d,\"baro_accuracy\":%d,"
               "\"speed_accuracy\":%d,\"ts_accuracy\":%d,\"timestamp\":%.6f}",
               L->Status, L->Direction, L->SpeedHorizontal, L->SpeedVertical, L->Latitude,
               L->Longitude, L->AltitudeBaro, L->AltitudeGeo, L->HeightType, L->Height,
               L->HorizAccuracy, L->VertAccuracy, L->BaroAccuracy, L->SpeedAccuracy,
               L->TSAccuracy, L->TimeStamp);
        printf(",\"self_id\":{\"desc_type\":%d,\"desc\":", dec.SelfID.DescType);
        jstr(dec.SelfID.Desc, ODID_STR_SIZE);
        S = &dec.System;
        printf("},\"system\":{\"operator_location_type\":%d,\"classification_type\":%d,"
               "\"operator_latitude\":%.9f,\"operator_longitude\":%.9f,\"area_count\":%d,"
               "\"area_radius\":%d,\"area_ceiling\":%.6f,\"area_floor\":%.6f,\"category_eu\":%d,"
               "\"class_eu\":%d,\"operator_altitude_geo\":%.6f,\"timestamp\":%u}",
               S->OperatorLocationType, S->ClassificationType, S->OperatorLatitude,
               S->OperatorLongitude, S->AreaCount, S->AreaRadius, S->AreaCeiling, S->AreaFloor,
               S->CategoryEU, S->ClassEU, S->OperatorAltitudeGeo, S->Timestamp);
        printf(",\"operator_id\":{\"operator_id_type\":%d,\"operator_id\":",
               dec.OperatorID.OperatorIdType);
        jstr(dec.OperatorID.OperatorId, ODID_ID_SIZE);
        printf("}}\n");
    }
    return 0;
}
