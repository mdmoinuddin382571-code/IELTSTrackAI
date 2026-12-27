import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

type Vars = CSSProperties & Record<`--${string}`, string | number>;
// A real cuboid: six faces positioned in 3D, so it keeps its depth under rotation and parallax.
function Box({
  w,
  h,
  d,
  className = "",
  children,
}: {
  w: number;
  h: number;
  d: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={"box " + className}
      style={{ "--w": w + "px", "--h": h + "px", "--d": d + "px" } as Vars}
    >
      {["front", "back", "left", "right", "top", "bottom"].map((face) => (
        <i key={face} className={"face " + face}>
          {face === "top" ? children : null}
        </i>
      ))}
    </div>
  );
}
// Extrusion: the same flat shape repeated along Z gives a solid with thickness.
const layers = (n: number, step: number) =>
  Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step);

function Headphones() {
  return (
    <div className="phones">
      <div className="band">
        {layers(9, 3).map((z, i) => (
          <svg key={i} viewBox="0 0 220 130" style={{ transform: `translateZ(${z}px)` }}>
            <path
              d="M16 124 C16 10 204 10 204 124"
              fill="none"
              strokeLinecap="round"
              strokeWidth="15"
              className={i === 4 ? "bandTop" : "bandSide"}
            />
          </svg>
        ))}
      </div>
      {["l", "r"].map((side) => (
        <div key={side} className={"cup " + side}>
          {layers(10, 3.4).map((z, i, all) => (
            <b
              key={i}
              style={{ transform: `translateZ(${z}px)` }}
              className={i === all.length - 1 ? "outer" : i === 0 ? "inner" : ""}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
const ring = (v: string, text: string) => (
  <div className="ring" style={{ "--v": v } as Vars}>
    <b>{text}</b>
  </div>
);
export default function AuthStage() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (
      !el ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !matchMedia("(pointer: fine)").matches
    )
      return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty(
          "--px",
          String(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2))),
        );
        el.style.setProperty(
          "--py",
          String(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2))),
        );
      });
    };
    const leave = () => {
      el.style.setProperty("--px", "0");
      el.style.setProperty("--py", "0");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <aside className="authStage" ref={root} aria-hidden="true">
      <div className="glow g1" />
      <div className="glow g2" />
      <div className="scene">
        <div className="sway">
          <div className="world">
            <div className="floor" />
            <div className="item stack" style={{ "--k": 10 } as Vars}>
              <div className="bob">
                <div className="book b1">
                  <Box w={250} h={34} d={176} className="navy">
                    <span>READING</span>
                  </Box>
                </div>
                <div className="book b2">
                  <Box w={232} h={30} d={164} className="green">
                    <span>LISTENING</span>
                  </Box>
                </div>
                <div className="book b3">
                  <Box w={214} h={28} d={152} className="gold">
                    <span>WRITING</span>
                  </Box>
                </div>
              </div>
            </div>
            <div className="item headset" style={{ "--k": 22 } as Vars}>
              <div className="bob slow">
                <Headphones />
              </div>
            </div>
            <div className="item orbWrap" style={{ "--k": 34 } as Vars}>
              <div className="bob">
                <div className="orb" />
                <div className="orbit o1" />
                <div className="orbit o2" />
                <span className="spark s1" />
                <span className="spark s2" />
                <span className="spark s3" />
              </div>
            </div>
            <div className="item card c1" style={{ "--k": 46 } as Vars}>
              <div className="bob slow">
                <div className="vocab">
                  <small>Vocabulary</small>
                  <b>coherent</b>
                  <em>/kəʊˈhɪərənt/</em>
                  <span>logical and consistent</span>
                </div>
              </div>
            </div>
            <div className="item card c2" style={{ "--k": 28 } as Vars}>
              <div className="bob">
                <div className="vocab alt">
                  <small>Collocation</small>
                  <b>draw a conclusion</b>
                  <span>Writing Task 2</span>
                </div>
              </div>
            </div>
            <div className="item glassA" style={{ "--k": 58 } as Vars}>
              <div className="bob slow">
                <div className="glass">
                  <div className="row between">
                    <b>Target band</b>
                    {ring("0.83", "7.5")}
                  </div>
                  <i style={{ "--w": "82%" } as Vars} />
                  <i style={{ "--w": "64%" } as Vars} />
                  <i style={{ "--w": "73%" } as Vars} />
                </div>
              </div>
            </div>
            <div className="item glassB" style={{ "--k": 40 } as Vars}>
              <div className="bob">
                <div className="glass wave">
                  <small>AI feedback · sample</small>
                  <div className="bars">
                    {Array.from({ length: 16 }, (_, i) => (
                      <u key={i} style={{ "--i": i } as Vars} />
                    ))}
                  </div>
                  <span>Clear overview. Add a comparison in paragraph 3.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
