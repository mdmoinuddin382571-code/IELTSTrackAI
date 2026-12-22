import { useEffect, useState, type ComponentProps } from "react";

type Props = Pick<ComponentProps<"img">, "className" | "width" | "height" | "loading"> & {
  src: string;
  alt: string;
  avatar?: boolean;
};

const fallback =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#e3efff"/>
    <circle cx="50" cy="38" r="16" fill="#2563eb"/>
    <path d="M17 94a33 33 0 0 1 66 0" fill="#142d4e"/>
    <path d="m22 27 28-12 28 12-28 11z" fill="#142d4e"/>
    <path d="M75 28v21" stroke="#10b981" stroke-width="3"/>
  </svg>`,
  );

export default function AppImage(props: Props) {
  return <Source key={props.src} {...props} />;
}

function Source({ src, alt, avatar, loading = "eager", ...layout }: Props) {
  const valid =
    typeof src === "string" &&
    (avatar
      ? /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/i.test(src)
      : /^\/[\w-]+\.(?:png|webp|svg)$/.test(src));
  const [state, setState] = useState(valid ? "loading" : "fallback");
  const [retry, setRetry] = useState(false);
  const label = avatar ? "profile photo" : valid ? src : "invalid source";

  useEffect(() => {
    if (!valid) console.error(`[image] Rejected ${label}`);
  }, [valid, label]);

  return (
    <img
      {...layout}
      alt={alt}
      decoding="async"
      loading={loading}
      aria-busy={state === "loading"}
      data-image-state={state}
      src={state === "fallback" ? fallback : retry ? `${src}?retry=1` : src}
      onLoad={() => {
        if (state !== "fallback") setState("ready");
      }}
      onError={() => {
        if (state === "fallback") return;
        if (!avatar && !retry) {
          console.warn(`[image] Retrying ${label}`);
          setRetry(true);
        } else {
          console.error(`[image] Failed to load ${label}`);
          setState("fallback");
        }
      }}
    />
  );
}
