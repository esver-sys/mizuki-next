"use client";

import { useEffect, useMemo, useState } from "react";

export function Typewriter({
  text,
  speed = 80,
  deleteSpeed = 50,
  pause = 2000,
  loop = false,
}: {
  text: string | string[];
  speed?: number;
  deleteSpeed?: number;
  pause?: number;
  loop?: boolean;
}) {
  const values = useMemo(() => (Array.isArray(text) ? text : [text]), [text]);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState("");
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const value = values[index] ?? "";
    let delay = deleting ? deleteSpeed : speed;
    if (!deleting && shown === value) delay = loop || values.length > 1 ? pause : 60_000;
    if (deleting && shown === "") delay = 200;
    const timer = window.setTimeout(() => {
      if (!deleting && shown === value) setDeleting(true);
      else if (deleting && shown === "") {
        setDeleting(false);
        setIndex((index + 1) % values.length);
      } else setShown(value.slice(0, shown.length + (deleting ? -1 : 1)));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [deleteSpeed, deleting, index, loop, pause, shown, speed, values]);
  return (
    <span>
      {shown}
      <span className="animate-pulse" aria-hidden="true">
        |
      </span>
    </span>
  );
}
