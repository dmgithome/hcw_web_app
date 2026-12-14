// src/types/tracking.d.ts
declare module 'tracking' {
  export class ObjectTracker {
    constructor(type: string);

    setInitialScale(scale: number): void;

    setStepSize(step: number): void;

    on(event: 'track', handler: (event: { data: TrackingRect[] }) => void): void;
  }

  interface TrackingRect {
    x: number;
    y: number;
    width: number;
    height: number;
  }

  export function track(element: string | HTMLElement, tracker: ObjectTracker): void;
}

declare module '@/assets/tracking/tracking-min.js';
declare module '@/assets/tracking/data/face-min.js';
