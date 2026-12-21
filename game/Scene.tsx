import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { Physics, useRapier } from "@react-three/rapier";
import { Suspense, useEffect, useRef } from "react";
import * as T from "three";
import { get, useGame, currentProfile } from "./state";
import { world } from "./world";
function Street() {
  const profile = useGame(currentProfile);
  const [model, hero] = useGLTF(["/models/runner.glb", profile.model]),
    [face, shops, faces, sky, paving] = useTexture([
      profile.face,
      profile.shops,
      "/faces.webp",
      profile.sky,
      "/paving.webp",
    ]);
  const { rapier } = useRapier();
  const { scene, setDpr } = useThree();
  const ref = useRef<ReturnType<typeof world> | null>(null);
  const perf = useRef({ time: 0, frames: 0, dpr: 1 });
  const quality = useGame((s) => s.prefs.quality);
  useEffect(() => {
    const portrait = face.clone();
    portrait.colorSpace = T.SRGBColorSpace;
    const atlas = shops.clone(),
      people = faces.clone();
    atlas.colorSpace = people.colorSpace = T.SRGBColorSpace;
    atlas.anisotropy = 4;
    const backdrop = sky.clone(),
      road = paving.clone();
    road.colorSpace = backdrop.colorSpace = T.SRGBColorSpace;
    road.anisotropy = 8;
    const game = world(
      model.scene,
      hero.scene,
      portrait,
      rapier,
      atlas,
      people,
      backdrop,
      road,
      profile,
    );
    scene.add(game.root);
    ref.current = game;
    useGame.setState({
      mounted: profile.id,
      ready: currentProfile(get()) === profile,
    });
    return () => {
      useGame.setState({ mounted: "", ready: false });
      scene.remove(game.root);
      game.dispose();
      portrait.dispose();
      people.dispose();
      ref.current = null;
    };
  }, [model, hero, face, rapier, scene, shops, faces, sky, paving, profile]);
  useEffect(() => {
    perf.current.dpr =
      quality === "Low"
        ? 0.75
        : Math.min(window.devicePixelRatio, quality === "High" ? 2 : 1.4);
    setDpr(perf.current.dpr);
  }, [quality, setDpr]);
  useFrame(({ camera }, delta) => {
    ref.current?.update(camera as T.PerspectiveCamera, Math.min(delta, 0.12));
    if (quality !== "Auto" || get().mode !== "run") return;
    const p = perf.current;
    p.frames++;
    p.time += delta;
    if (p.time > 2) {
      const fps = p.frames / p.time;
      const next = T.MathUtils.clamp(
        p.dpr + (fps < 42 ? -0.15 : fps > 57 ? 0.05 : 0),
        0.7,
        Math.min(1.5, devicePixelRatio),
      );
      if (next !== p.dpr) setDpr(next);
      p.dpr = next;
      p.time = p.frames = 0;
    }
  });
  return null;
}
export default function Scene() {
  const profile = useGame(currentProfile);
  const mode = useGame((s) => s.mode),
    ready = useGame((s) => s.ready),
    quality = useGame((s) => s.prefs.quality);
  return (
    <Canvas
      frameloop={
        ready && ["menu", "settings", "pause"].includes(mode)
          ? "never"
          : "always"
      }
      shadows={quality === "Low" ? false : "percentage"}
      camera={{ fov: 54, far: 89 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#88c2d5"]} />
      <fog attach="fog" args={[profile.fog, 10, 64]} />
      <hemisphereLight args={["#c8d6ff", "#a58890", 1.46]} />
      <directionalLight
        position={[4, 7, -8]}
        intensity={3.15}
        color={profile.sun}
        castShadow
        shadow-mapSize={quality === "High" ? [2048, 2048] : [1024, 1024]}
        shadow-normalBias={0.018}
        shadow-radius={3}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-3, 5, 5]}
        intensity={1.65}
        color="#ffede7"
      />
      <Suspense fallback={null}>
        <Physics paused>
          <Street key={profile.id} />
        </Physics>
      </Suspense>
    </Canvas>
  );
}
