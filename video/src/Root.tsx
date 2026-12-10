import { Composition } from "remotion";
import { Forklaring, FPS, TOTAL } from "./Forklaring";

export const Root = () => (
  <Composition id="Forklaring" component={Forklaring} durationInFrames={TOTAL} fps={FPS} width={1280} height={720} />
);
