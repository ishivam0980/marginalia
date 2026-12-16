"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Feedback";

const CommandPalette = dynamic(
  () => import("./CommandPalette"),
  {
    ssr: false,
    loading: () => <Skeleton className="fixed right-4 bottom-4 h-11 w-11 rounded-sm" />,
  }
);

export default function SearchPaletteLoader({ user }) {
  return <CommandPalette user={user} />;
}
