import clsx from "clsx";
import type { MatchStatus } from "@/lib/types";
import { statusLabel } from "@/lib/format";

export function StatusBadge({ status }: { status: MatchStatus }) {
  return (
    <span
      className={clsx(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
        status === "scheduled" && "bg-grass/10 text-grass",
        status === "locked" && "bg-sun/20 text-ink",
        status === "live" && "bg-fjord/10 text-fjord",
        status === "finished" && "bg-ink text-white",
        status === "cancelled" && "bg-brick/10 text-brick"
      )}
    >
      {statusLabel(status)}
    </span>
  );
}
