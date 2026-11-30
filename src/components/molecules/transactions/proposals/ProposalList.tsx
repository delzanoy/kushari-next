"use client";

import { Proposal } from "./types";
import { AddressCardProps } from "@/components/molecules/address-book/addresses/types";
import ProposalCard from "./ProposalCard";
import { AnimatePresence, motion } from "framer-motion";

interface ProposalListProps {
    proposals: (Proposal & { showDate?: boolean; isFirstOfDate?: boolean })[];
    addresses: AddressCardProps[];
    wallets?: any[];
    uniqueClassifications: string[];
    userGroups?: any[];
    addressGroups?: Record<number, number[]>;
    onUpdateClassification?: (proposalId: string, newClassification: string) => void;
    onApprove?: (proposalId: string, comment: string | undefined, ready: boolean) => void;
    onReject?: (proposalId: string, comment?: string) => void;
    onExecute?: (proposalId: string) => void;
}

export default function ProposalList({
    proposals,
    addresses,
    wallets,
    uniqueClassifications,
    userGroups,
    addressGroups,
    onUpdateClassification,
    onApprove,
    onReject,
    onExecute
}: ProposalListProps) {
    return (
        <div className="flex flex-col w-full">
            {proposals.length > 0 && (
                <div className="flex w-full items-center gap-4 py-2 px-0 border-b border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)]">
                    <span className="w-40 tracking-tight shrink-0 pl-4">Initiated</span>
                    <span className="w-40 tracking-tight shrink-0">Wallet & Network</span>
                    <span className="w-40 tracking-tight shrink-0">To</span>
                    <span className="w-32 tracking-tight shrink-0">Outgoing</span>
                    <span className="w-40 tracking-tight shrink-0">Classification</span>
                    <span className="w-40 tracking-tight shrink-0">Status</span>
                </div>
            )}
            {/* Rows that leave the tab (approved, rejected, executed) fold away; the rest close up. */}
            <AnimatePresence initial={false}>
                {proposals.map((proposal, index) => (
                    <motion.div
                        key={proposal.id || `proposal-${index}`}
                        // Clipped only while folding, so dropdowns and tooltips aren't cut off.
                        initial={{ opacity: 0, height: 0, overflow: "hidden" }}
                        animate={{ opacity: 1, height: "auto", transitionEnd: { overflow: "visible" } }}
                        exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                        transition={{ duration: 0.36, ease: [0.32, 0.72, 0, 1] }}
                    >
                        <ProposalCard
                            proposal={proposal}
                            uniqueClassifications={uniqueClassifications}
                            addresses={addresses}
                            wallets={wallets}
                            userGroups={userGroups}
                            addressGroups={addressGroups}
                            onUpdateClassification={onUpdateClassification}
                            onApprove={onApprove}
                            onReject={onReject}
                            onExecute={onExecute}
                        />
                    </motion.div>
                ))}
            </AnimatePresence>
            {proposals.length === 0 && (
                <div className="flex items-center justify-center py-12 text-[var(--color-text-muted)] text-sm">
                    No proposals found.
                </div>
            )}
        </div>
    );
}
