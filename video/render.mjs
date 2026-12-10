// Lager forklaringsvideoen og et stillbilde til plakat. Kjør: npm run render
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";

const out = path.resolve("out");
const browserExecutable = process.env.REMOTION_CHROME || undefined;
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Forklaring", browserExecutable });
for (const [codec, file] of [["h264", "forklaring.mp4"], ["vp9", "forklaring.webm"]]) {
  await renderMedia({ composition, serveUrl, codec, outputLocation: path.join(out, file), browserExecutable, muted: true, crf: codec === "h264" ? 26 : 36 });
  console.log("ferdig:", file);
}
for (const [frame, name] of [[60, "forklaring-plakat.png"], [400, "kart-info.png"], [520, "kart-advarsel.png"], [700, "kart-alarm.png"], [1050, "slutt.png"]]) {
  await renderStill({ composition, serveUrl, frame, output: path.join(out, name), browserExecutable });
}
console.log("ferdig: stillbilder");
