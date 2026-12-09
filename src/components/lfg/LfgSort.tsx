"use client";

import SortDropdown from "./SortDropdown";
import {
  LOBBY_SORTS,
  sortLabelKeys,
  type LobbyFilters,
  type LobbySort,
} from "@/lib/lobby-filters";
import { useLobbyFilters } from "@/lib/use-lobby-filters";
import { useT } from "@/i18n/client";

/** The list's sort, kept in the URL with the filters. */
export default function LfgSort({ filters }: { filters: LobbyFilters }) {
  const t = useT();
  const { apply, filters: shown } = useLobbyFilters(filters);
  const options = LOBBY_SORTS.map((sort) => ({
    value: sort,
    label: t.lfg[sortLabelKeys[sort]],
  }));
  return (
    <SortDropdown
      options={options}
      value={shown.sort}
      onChange={(sort) => apply({ sort: sort as LobbySort })}
    />
  );
}
