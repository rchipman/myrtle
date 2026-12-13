"use client";

import { useState } from "react";
import { Segmented } from "@/components/myrtle/segmented";

export function SegmentedDemo({ options }: { options: string[] }) {
  const [v, setV] = useState(options[0]);
  return (
    <Segmented
      label="Demo"
      options={options.map((o) => ({ value: o, label: o }))}
      value={v}
      onChange={setV}
    />
  );
}
