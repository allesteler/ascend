import Image from "next/image";

const ROOM_WIDTH = 1672;
const ROOM_HEIGHT = 941;

export default function CozyBackdrop() {
  return (
    <>
      <div
        className="cozy-backdrop"
        aria-hidden="true"
      >
        <div className="cozy-art-stage">
          <Image
            src="/themes/cozy/cozy-room-final-clean-mug-2.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="cozy-room-image"
            draggable={false}
          />

          <div className="cozy-room-tone" />
          <div className="cozy-center-veil" />
          <div className="cozy-title-veil" />

          <div className="cozy-left-leaf-motion">
            <span className="cozy-leaf cozy-leaf-a" />
            <span className="cozy-leaf cozy-leaf-b" />
            <span className="cozy-leaf cozy-leaf-c" />
          </div>

          <div className="cozy-right-leaf-motion">
            <span className="cozy-leaf cozy-leaf-d" />
            <span className="cozy-leaf cozy-leaf-e" />
            <span className="cozy-leaf cozy-leaf-f" />
          </div>

          <svg
            className="cozy-steam-field"
            viewBox="0 0 70 160"
            role="presentation"
          >
            <g className="cozy-steam cozy-steam-one">
              <path
                d="M23 153
                   C15 138 30 127 23 113
                   C17 100 31 89 24 76
                   C18 63 30 52 24 39
                   C19 28 28 18 25 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            <g className="cozy-steam cozy-steam-two">
              <path
                d="M46 154
                   C38 141 52 129 46 116
                   C40 102 53 92 47 79
                   C41 67 52 56 48 44
                   C43 33 52 23 49 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>

        <div className="cozy-light-breathe" />
        <div className="cozy-grain" />
      </div>

      <style>{`
        .cozy-backdrop {
          position: fixed;
          inset: 0;
          z-index: 0;
          overflow: hidden;
          pointer-events: none;
          opacity: 0;
          visibility: hidden;
          transition:
            opacity 260ms ease,
            visibility 260ms ease;
        }

        html[data-style="cozy"] .cozy-backdrop {
          opacity: 1;
          visibility: visible;
        }

        .cozy-art-stage {
          position: absolute;
          left: 50%;
          top: 50%;
          width: max(
            100vw,
            calc(
              100vh *
              ${ROOM_WIDTH / ROOM_HEIGHT}
            )
          );
          aspect-ratio:
            ${ROOM_WIDTH} /
            ${ROOM_HEIGHT};
          transform:
            translate(-50%, -50%);
          overflow: hidden;
        }

        .cozy-room-image {
          object-fit: fill;
          user-select: none;
          -webkit-user-drag: none;
          filter:
            saturate(1)
            contrast(1.04)
            brightness(0.9);
        }

        .cozy-room-tone {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(
              ellipse at 50% 42%,
              rgba(74, 44, 24, 0.02) 0%,
              rgba(74, 44, 24, 0.07) 56%,
              rgba(62, 37, 20, 0.2) 100%
            ),
            linear-gradient(
              180deg,
              rgba(66, 39, 21, 0.04),
              rgba(66, 39, 21, 0.11)
            );
          mix-blend-mode: multiply;
        }

        .cozy-center-veil {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(
              ellipse at 50% 43%,
              rgba(248, 229, 195, 0.34) 0%,
              rgba(247, 227, 191, 0.24) 43%,
              rgba(244, 220, 178, 0.1) 67%,
              rgba(244, 220, 178, 0) 87%
            );
        }

        .cozy-title-veil {
          position: absolute;
          left: 12.8%;
          top: 7.5%;
          width: 48%;
          height: 18%;
          border-radius: 999px;
          background:
            radial-gradient(
              ellipse at 38% 48%,
              rgba(250, 234, 205, 0.8) 0%,
              rgba(248, 230, 198, 0.64) 46%,
              rgba(247, 226, 190, 0.22) 72%,
              rgba(247, 226, 190, 0) 100%
            );
          filter: blur(13px);
        }

        .cozy-left-leaf-motion,
        .cozy-right-leaf-motion {
          position: absolute;
          width: 11%;
          height: 34%;
          opacity: 0.11;
          transform-origin: center bottom;
        }

        .cozy-left-leaf-motion {
          left: -1.5%;
          bottom: 1.5%;
          animation:
            cozyPlantSwayLeft
            10s ease-in-out infinite;
        }

        .cozy-right-leaf-motion {
          right: -1%;
          top: 11%;
          animation:
            cozyPlantSwayRight
            12s ease-in-out 1.5s infinite;
        }

        .cozy-leaf {
          position: absolute;
          display: block;
          width: 27%;
          height: 36%;
          border-radius:
            70% 30% 70% 30%;
          background:
            linear-gradient(
              145deg,
              rgba(61, 95, 46, 0.5),
              rgba(91, 125, 66, 0.2)
            );
          transform-origin:
            50% 90%;
        }

        .cozy-leaf-a {
          left: 10%;
          top: 47%;
          transform: rotate(-34deg);
        }

        .cozy-leaf-b {
          left: 36%;
          top: 29%;
          transform: rotate(-12deg);
        }

        .cozy-leaf-c {
          left: 60%;
          top: 50%;
          transform: rotate(28deg);
        }

        .cozy-leaf-d {
          right: 5%;
          top: 10%;
          transform: rotate(22deg);
        }

        .cozy-leaf-e {
          right: 34%;
          top: 26%;
          transform: rotate(-18deg);
        }

        .cozy-leaf-f {
          right: 58%;
          top: 48%;
          transform: rotate(-34deg);
        }

        /*
          Steam is anchored to the source image itself.
          The mug rim is around x=1495, y=710 in
          the 1672×941 artwork.
        */
        .cozy-steam-field {
          position: absolute;
          left: 87.32%;
          top: 58.5%;
          width: 4.19%;
          height: 17%;
          overflow: visible;
          color:
            rgba(
              255,
              247,
              226,
              0.48
            );
          filter:
            blur(0.2px)
            drop-shadow(
              0 0 2px
              rgba(
                255,
                240,
                205,
                0.1
              )
            );
        }

        .cozy-steam {
          opacity: 0;
          transform-box: fill-box;
          transform-origin:
            center bottom;
          animation:
            cozySteamRise
            4.9s
            ease-in-out
            infinite;
        }

        .cozy-steam-two {
          animation-delay: 1.85s;
        }

        .cozy-light-breathe {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(
              112deg,
              transparent 0 58%,
              rgba(
                255,
                233,
                183,
                0.055
              ) 61% 65%,
              transparent 68% 100%
            );
          mix-blend-mode: screen;
          opacity: 0.4;
          animation:
            cozyLightBreathe
            16s
            ease-in-out
            infinite;
        }

        .cozy-grain {
          position: absolute;
          inset: 0;
          opacity: 0.04;
          background-image:
            repeating-linear-gradient(
              0deg,
              rgba(
                87,
                56,
                32,
                0.018
              ) 0,
              rgba(
                87,
                56,
                32,
                0.018
              ) 1px,
              transparent 1px,
              transparent 5px
            );
          mix-blend-mode: multiply;
        }

        @keyframes cozyPlantSwayLeft {
          0%,
          100% {
            transform:
              rotate(-0.45deg);
          }

          45% {
            transform:
              rotate(0.8deg);
          }

          75% {
            transform:
              rotate(-0.1deg);
          }
        }

        @keyframes cozyPlantSwayRight {
          0%,
          100% {
            transform:
              rotate(0.45deg);
          }

          42% {
            transform:
              rotate(-0.8deg);
          }

          76% {
            transform:
              rotate(0.12deg);
          }
        }

        @keyframes cozySteamRise {
          0% {
            opacity: 0;
            transform:
              translateY(5px)
              translateX(0)
              scaleX(0.94);
          }

          15% {
            opacity: 0.34;
          }

          42% {
            opacity: 0.28;
            transform:
              translateY(-5px)
              translateX(1px)
              scaleX(0.99);
          }

          68% {
            opacity: 0.16;
            transform:
              translateY(-13px)
              translateX(-1px)
              scaleX(1.03);
          }

          100% {
            opacity: 0;
            transform:
              translateY(-23px)
              translateX(1.5px)
              scaleX(1.07);
          }
        }

        @keyframes cozyLightBreathe {
          0%,
          100% {
            opacity: 0.32;
          }

          50% {
            opacity: 0.46;
          }
        }

        @media (max-width: 1180px) {
          .cozy-center-veil {
            background:
              radial-gradient(
                ellipse at center,
                rgba(
                  248,
                  229,
                  195,
                  0.48
                ) 0%,
                rgba(
                  247,
                  227,
                  191,
                  0.34
                ) 54%,
                rgba(
                  244,
                  220,
                  178,
                  0.12
                ) 82%,
                transparent 100%
              );
          }

          .cozy-title-veil {
            left: 8%;
            width: 58%;
            opacity: 0.96;
          }
        }

        @media (max-width: 820px) {
          .cozy-room-image {
            opacity: 0.78;
          }

          .cozy-room-tone {
            background:
              linear-gradient(
                180deg,
                rgba(65, 39, 22, 0.05),
                rgba(65, 39, 22, 0.12)
              );
          }

          .cozy-center-veil {
            background:
              rgba(
                247,
                227,
                191,
                0.6
              );
          }

          .cozy-title-veil {
            left: 0;
            right: 0;
            top: 4%;
            width: auto;
            height: 22%;
            border-radius: 0;
            filter: none;
            background:
              linear-gradient(
                180deg,
                rgba(
                  249,
                  232,
                  201,
                  0.82
                ),
                rgba(
                  249,
                  232,
                  201,
                  0.5
                ),
                transparent
              );
          }

          .cozy-left-leaf-motion,
          .cozy-right-leaf-motion,
          .cozy-steam-field {
            display: none;
          }

          .cozy-grain {
            opacity: 0.03;
          }
        }

        @media (
          prefers-reduced-motion:
          reduce
        ) {
          .cozy-left-leaf-motion,
          .cozy-right-leaf-motion,
          .cozy-steam,
          .cozy-light-breathe {
            animation: none !important;
          }

          .cozy-steam {
            opacity: 0.14;
          }
        }
      `}</style>
    </>
  );
}
