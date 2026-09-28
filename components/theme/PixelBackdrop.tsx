"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";

type AnimationStep = {
  frame: number;
  duration: number;
};

/* =================================================
   HUSKY
================================================= */

const BREATHING_SEQUENCE: AnimationStep[] = [
  { frame: 1, duration: 380 },
  { frame: 2, duration: 380 },
  { frame: 3, duration: 380 },
  { frame: 4, duration: 380 },
  { frame: 5, duration: 380 },
  { frame: 6, duration: 380 },
  { frame: 7, duration: 380 },
  { frame: 8, duration: 380 },
  { frame: 7, duration: 380 },
  { frame: 6, duration: 380 },
  { frame: 5, duration: 380 },
  { frame: 4, duration: 380 },
  { frame: 3, duration: 380 },
  { frame: 2, duration: 380 },
];

const EAR_TWITCH_SEQUENCE: AnimationStep[] = [
  { frame: 9, duration: 180 },
  { frame: 1, duration: 160 },
  { frame: 9, duration: 180 },
  { frame: 1, duration: 550 },
];

const TAIL_TWITCH_SEQUENCE: AnimationStep[] = [
  { frame: 10, duration: 240 },
  { frame: 1, duration: 170 },
  { frame: 10, duration: 220 },
  { frame: 1, duration: 550 },
];

const EYE_PEEK_SEQUENCE: AnimationStep[] = [
  { frame: 11, duration: 900 },
  { frame: 1, duration: 650 },
];

const YAWN_STRETCH_SEQUENCE: AnimationStep[] = [
  { frame: 12, duration: 1400 },
  { frame: 13, duration: 1600 },
  { frame: 14, duration: 1000 },
  { frame: 1, duration: 800 },
];

function getHuskyFramePosition(frame: number) {
  const index = frame - 1;

  const column = index % 7;
  const row = Math.floor(index / 7);

  const x = (column / 6) * 100;
  const y = row === 0 ? 0 : 100;

  return `${x}% ${y}%`;
}

function randomInteger(
  minimum: number,
  maximum: number
) {
  return (
    Math.floor(
      Math.random() *
        (maximum - minimum + 1)
    ) + minimum
  );
}

/* =================================================
   STEAM

   pixel_steam_clean.png:
   8 horizontal frames.
================================================= */

const STEAM_FRAMES = [
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
];

function getSteamFramePosition(frame: number) {
  return `${(frame / 7) * 100}% 0%`;
}

export default function PixelBackdrop() {
  const [huskyFrame, setHuskyFrame] =
    useState(1);

  const [steamFrame, setSteamFrame] =
    useState(0);

  /* =================================================
     HUSKY ANIMATION
  ================================================= */

  useEffect(() => {
    let cancelled = false;

    let timeoutId:
      | number
      | undefined;

    const reducedMotion =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

    if (reducedMotion) {
      return () => {
        cancelled = true;
      };
    }

    const wait = (
      duration: number
    ) =>
      new Promise<void>((resolve) => {
        timeoutId =
          window.setTimeout(
            resolve,
            duration
          );
      });

    const playSequence = async (
      sequence: AnimationStep[]
    ) => {
      for (const step of sequence) {
        if (cancelled) {
          return;
        }

        setHuskyFrame(step.frame);

        await wait(step.duration);
      }
    };

    const playSmallAction =
      async () => {
        const roll =
          Math.random();

        if (roll < 0.4) {
          await playSequence(
            EAR_TWITCH_SEQUENCE
          );

          return;
        }

        if (roll < 0.75) {
          await playSequence(
            TAIL_TWITCH_SEQUENCE
          );

          return;
        }

        await playSequence(
          EYE_PEEK_SEQUENCE
        );
      };

    const animationLoop =
      async () => {
        let cyclesUntilBigAction =
          randomInteger(4, 6);

        let completedCycles = 0;

        while (!cancelled) {
          await playSequence(
            BREATHING_SEQUENCE
          );

          if (cancelled) {
            return;
          }

          completedCycles += 1;

          /*
           * Yawn → stretch → sleep
           */
          if (
            completedCycles >=
            cyclesUntilBigAction
          ) {
            await wait(600);

            if (cancelled) {
              return;
            }

            await playSequence(
              YAWN_STRETCH_SEQUENCE
            );

            setHuskyFrame(1);

            completedCycles = 0;

            cyclesUntilBigAction =
              randomInteger(4, 6);

            continue;
          }

          /*
           * Smaller occasional action.
           */
          if (
            Math.random() < 0.38
          ) {
            await wait(
              randomInteger(
                350,
                850
              )
            );

            if (cancelled) {
              return;
            }

            await playSmallAction();

            setHuskyFrame(1);
          }
        }
      };

    void animationLoop();

    return () => {
      cancelled = true;

      if (
        timeoutId !==
        undefined
      ) {
        window.clearTimeout(
          timeoutId
        );
      }
    };
  }, []);

  /* =================================================
     STEAM ANIMATION

     Direct frame switching.
     No scrolling/panning animation.
  ================================================= */

  useEffect(() => {
    const reducedMotion =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

    if (reducedMotion) {
      return;
    }

    const intervalId =
      window.setInterval(() => {
        setSteamFrame(
          (current) =>
            (current + 1) %
            STEAM_FRAMES.length
        );
      }, 260);

    return () => {
      window.clearInterval(
        intervalId
      );
    };
  }, []);

  return (
    <>
      <div
        className="pixel-scene"
        aria-hidden="true"
      >
        <div className="pixel-stage">
          {/* =====================================
              LAYER 1 — ROOM
          ====================================== */}

          <img
            className="pixel-room"
            src="/themes/pixel/pixel_room.png"
            alt=""
            draggable={false}
          />

          {/* =====================================
              LAYER 2 — HUSKY
          ====================================== */}

          <div className="pixel-husky-layer">
            <div
              className="pixel-husky-sprite"
              style={{
                backgroundPosition:
                  getHuskyFramePosition(
                    huskyFrame
                  ),
              }}
            />
          </div>

          {/* =====================================
              LAYER 3 — MUG
          ====================================== */}

          <div className="pixel-mug-layer">
            <img
              className="pixel-mug"
              src="/themes/pixel/pixel_mug_clean.png"
              alt=""
              draggable={false}
            />

            {/* =================================
                LAYER 3.1 — STEAM
            ================================== */}

            <div
              className="pixel-steam"
              style={{
                backgroundPosition:
                  getSteamFramePosition(
                    steamFrame
                  ),
              }}
            />
          </div>

          {/*
            NEXT:
            Layer 4 — computer
            Layer 4.1 — occasional screen shake
          */}
        </div>

        <div className="pixel-scene-shade" />
      </div>

      <style>{`
        /* ========================================
           PIXEL SCENE
        ======================================== */

        .pixel-scene {
          position: fixed;
          inset: 0;

          z-index: 0;

          overflow: hidden;
          pointer-events: none;

          opacity: 0;
          visibility: hidden;

          background: #020611;

          transition:
            opacity 160ms ease,
            visibility 160ms ease;
        }

        html[data-style="pixel"]
          .pixel-scene {
          opacity: 1;
          visibility: visible;
        }

        /* ========================================
           SHARED 16:9 STAGE
        ======================================== */

        .pixel-stage {
          position: absolute;

          left: 50%;
          top: 50%;

          width: max(
            100vw,
            calc(100vh * 16 / 9)
          );

          aspect-ratio: 16 / 9;

          transform:
            translate(-50%, -50%);

          overflow: hidden;
        }

        /* ========================================
           ROOM
        ======================================== */

        .pixel-room {
          position: absolute;
          inset: 0;

          z-index: 1;

          display: block;

          width: 100%;
          height: 100%;

          object-fit: fill;

          user-select: none;
          -webkit-user-drag: none;
        }

        /* ========================================
           HUSKY
        ======================================== */

        .pixel-husky-layer {
          position: absolute;

          left: 3.3%;
          top: 62.5%;

          width: 13.5%;

          aspect-ratio: 400 / 340;

          z-index: 2;

          overflow: hidden;

          image-rendering:
            pixelated;
        }

        .pixel-husky-sprite {
          position: absolute;
          inset: 0;

          width: 100%;
          height: 100%;

          background-image:
            url(
              "/themes/pixel/husky_master_clean.png"
            );

          background-repeat:
            no-repeat;

          background-size:
            700% 200%;

          image-rendering:
            pixelated;

          transition:
            none !important;

          transform:
            none !important;
        }

        /* ========================================
           MUG

           Positioned on the right-side desk.

           We'll fine-tune from your screenshot
           if it needs to move a few pixels.
        ======================================== */

        .pixel-mug-layer {
          position: absolute;

          left: 88.3%;
          top: 58.4%;

          width: 5.3%;

          aspect-ratio:
            400 / 340;

          z-index: 3;

          overflow: visible;

          image-rendering:
            pixelated;
        }

        .pixel-mug {
          position: absolute;
          inset: 0;

          display: block;

          width: 100%;
          height: 100%;

          object-fit: contain;

          image-rendering:
            pixelated;

          user-select: none;
          -webkit-user-drag: none;
        }

        /* ========================================
           STEAM

           Steam is positioned relative to the mug,
           so if we move the mug later, steam moves
           with it automatically.
        ======================================== */

        .pixel-steam {
          position: absolute;

          left: 42%;
          bottom: 72%;

          width: 38%;
          aspect-ratio:
            272 / 324;

          z-index: 4;

          background-image:
            url(
              "/themes/pixel/pixel_steam_clean.png"
            );

          background-repeat:
            no-repeat;

          background-size:
            800% 100%;

          image-rendering:
            pixelated;

          transition:
            none !important;

          transform:
            none !important;

          opacity: 0.84;
        }

        /* ========================================
           READABILITY
        ======================================== */

        .pixel-scene-shade {
          position: absolute;
          inset: 0;

          z-index: 5;

          pointer-events: none;

          background:
            radial-gradient(
              ellipse at center,
              rgba(
                2,
                6,
                17,
                0.01
              )
                0%,
              rgba(
                2,
                6,
                17,
                0.04
              )
                60%,
              rgba(
                2,
                6,
                17,
                0.13
              )
                100%
            );
        }

        /* ========================================
           RESPONSIVE
        ======================================== */

        @media (
          max-width: 1100px
        ) {
          .pixel-scene-shade {
            background:
              rgba(
                2,
                6,
                17,
                0.1
              );
          }
        }

        @media (
          max-width: 820px
        ) {
          .pixel-scene-shade {
            background:
              rgba(
                2,
                6,
                17,
                0.28
              );
          }

          .pixel-husky-layer,
          .pixel-mug-layer {
            opacity: 0.9;
          }
        }

        /* ========================================
           REDUCED MOTION
        ======================================== */

        @media (
          prefers-reduced-motion:
          reduce
        ) {
          .pixel-scene {
            transition: none;
          }

          .pixel-steam {
            opacity: 0.55;
          }
        }
      `}</style>
    </>
  );
}