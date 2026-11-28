import { Composition } from "remotion";
import { StylePreview } from "./StylePreview";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="StylePreview" component={StylePreview} durationInFrames={1} fps={30} width={1920} height={1080} />
    </>
  );
};
