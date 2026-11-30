"use client";

import { useSyncExternalStore } from "react";
import type { Proposal } from "@/components/molecules/transactions/proposals/types";

// Transfers proposed in this visit (from Send tokens). There is no backend to
// write to, so they live here, in memory, and the proposals list merges them in:
// what you just proposed is waiting in Needs approval when you go there.

let proposed: Proposal[] = [];
const listeners = new Set<() => void>();

export function addProposed(p: Proposal) {
  proposed = [p, ...proposed];
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const EMPTY: Proposal[] = [];

export function useProposed(): Proposal[] {
  return useSyncExternalStore(subscribe, () => proposed, () => EMPTY);
}
