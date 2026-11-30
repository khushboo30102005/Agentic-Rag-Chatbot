import { useEffect, useState } from "react";
import { getCapabilities } from "../services/systemService";

export function useCapabilities() {
  const [caps, setCaps] = useState(null);
  useEffect(() => {
    let live = true;
    getCapabilities().then((c) => live && setCaps(c));
    return () => {
      live = false;
    };
  }, []);
  return caps;
}
