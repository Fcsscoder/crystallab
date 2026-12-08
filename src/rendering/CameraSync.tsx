import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { OrthographicCamera, Vector3 } from "three";
import type { Vec3 } from "../types/crystal";

interface Pose {
  position: Vec3;
  target: Vec3;
  up: Vec3;
  zoom: number;
}
export interface CameraChannel {
  subscribe: (callback: (pose: Pose, source: string) => void) => () => void;
  publish: (pose: Pose, source: string) => void;
  latest: { pose: Pose; source: string } | null;
}
export function createCameraChannel(): CameraChannel {
  const listeners = new Set<(pose: Pose, source: string) => void>();
  const channel: CameraChannel = {
    latest: null,
    subscribe(callback) {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    },
    publish(pose, source) {
      channel.latest = { pose, source };
      listeners.forEach((callback) => callback(pose, source));
    },
  };
  return channel;
}
export function CameraSync({
  channel,
  id,
  radius,
}: {
  channel?: CameraChannel;
  id?: string;
  radius: number;
}) {
  const { camera, controls, invalidate, size } = useThree();
  const applying = useRef(false);
  useEffect(() => {
    if (!channel || !id || !controls) return;
    const orbit = controls as unknown as {
      target: Vector3;
      update: () => void;
      addEventListener: (event: string, cb: () => void) => void;
      removeEventListener: (event: string, cb: () => void) => void;
    };
    const fitZoom = Math.min(size.width, size.height) / (radius * 2.5);
    const receive = (pose: Pose, source: string) => {
      if (source === id) return;
      applying.current = true;
      camera.position.fromArray(pose.position).multiplyScalar(radius);
      camera.up.fromArray(pose.up);
      orbit.target.fromArray(pose.target).multiplyScalar(radius);
      if (camera instanceof OrthographicCamera)
        camera.zoom = pose.zoom * fitZoom;
      camera.lookAt(orbit.target);
      camera.updateProjectionMatrix();
      orbit.update();
      invalidate();
      applying.current = false;
    };
    const send = () => {
      if (applying.current) return;
      channel.publish(
        {
          position: camera.position
            .clone()
            .divideScalar(radius)
            .toArray() as Vec3,
          target: orbit.target.clone().divideScalar(radius).toArray() as Vec3,
          up: camera.up.toArray() as Vec3,
          zoom:
            camera instanceof OrthographicCamera ? camera.zoom / fitZoom : 1,
        },
        id,
      );
    };
    const unsubscribe = channel.subscribe(receive);
    if (channel.latest && channel.latest.source !== id)
      receive(channel.latest.pose, channel.latest.source);
    orbit.addEventListener("change", send);
    return () => {
      unsubscribe();
      orbit.removeEventListener("change", send);
    };
  }, [channel, id, radius, camera, controls, invalidate, size]);
  return null;
}
