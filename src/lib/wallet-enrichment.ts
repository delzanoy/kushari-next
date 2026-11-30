import type { WalletSummary } from "@/components/molecules/wallet/types";
import type { Cryptocurrency } from "@/components/molecules/assets/types";

// Assets that migrated to a new token keep their old id in the data; price them
// through their successor at the swap rate. MATIC → POL 1:1, MKR → SKY 1:24,000.
const MIGRATED: Record<number, { id: number; rate: number; symbol: string; name: string }> = {
  3890: { id: 28321, rate: 1, symbol: "MATIC", name: "Polygon" },
  1518: { id: 33038, rate: 24000, symbol: "MKR", name: "Maker" },
};

/** The price quote for an asset id, following a migration if there is one. */
export function findQuote(cryptocurrencies: Cryptocurrency[], assetId: unknown) {
  const id = Number(assetId);
  const direct = cryptocurrencies.find((c) => Number(c.id) === id);
  if (direct) return { price: Number(direct.quote?.USD?.price) || 0, change: Number(direct.quote?.USD?.percent_change_24h) || 0, symbol: direct.symbol, name: direct.name };
  const m = MIGRATED[id];
  const next = m && cryptocurrencies.find((c) => Number(c.id) === m.id);
  if (!m || !next) return undefined;
  return { price: (Number(next.quote?.USD?.price) || 0) * m.rate, change: Number(next.quote?.USD?.percent_change_24h) || 0, symbol: m.symbol, name: m.name };
}

/**
 * Enriches a list of wallets with updated USD balances and 24h percentage changes
 * based on current cryptocurrency prices.
 */
export function enrichWalletsWithPrices(
  wallets: WalletSummary[],
  cryptocurrencies: Cryptocurrency[]
): WalletSummary[] {
  if (!cryptocurrencies || cryptocurrencies.length === 0) {
    return wallets;
  }

  return wallets.map((wallet) => {
    let walletUSDBalance = 0;
    let weightedPercentChangeSum = 0;

    // Map and enrich individual asset balances
    const enrichedBalance = (wallet.balance as any[]).map((asset) => {
      const q = findQuote(cryptocurrencies, asset.assetId);

      const currentPrice = Number(q?.price ?? asset.price) || 0;
      const percentChange24h = Number(q?.change ?? asset.percent_change_24h) || 0;
      const tokens = Number(asset.tokens) || 0;
      
      const currentValue = tokens * currentPrice;
      const valueChange24hUSD = currentValue * (percentChange24h / 100);

      walletUSDBalance += currentValue;
      weightedPercentChangeSum += valueChange24hUSD;

      return {
        ...asset,
        uniqueId: `${wallet.id}-${asset.assetId}`,
        tokens,
        assetId: Number(asset.assetId),
        USD: currentValue,
        price: currentPrice,
        percent_change_24h: percentChange24h,
        symbol: q?.symbol ?? asset.symbol ?? "???",
        name: q?.name ?? asset.name ?? "Unknown",
        fullName: q?.name ?? asset.fullName ?? "Unknown Asset",
      };
    });

    // Calculate portfolio-level 24h% change (weighted average)
    const portfolioPercentChange24h = walletUSDBalance > 0
      ? (weightedPercentChangeSum / walletUSDBalance) * 100
      : 0;

    // The wallet's own proposals and transactions carry asset ids and token
    // amounts only; price them the same way, so Proposed, Available and the
    // Outgoing/In/Out columns are in dollars like everywhere else.
    const quote = (assetId: unknown) => (assetId != null ? findQuote(cryptocurrencies, assetId) : undefined);
    const proposals = ((wallet as any).proposals as any[] | undefined)?.map((p) => {
      const c = quote(p.outAssetId);
      return {
        ...p,
        outUSDPrice: p.outUSDPrice ?? (c?.price || undefined),
        outTokenSymbol: p.outTokenSymbol ?? c?.symbol,
      };
    });
    const transactions = ((wallet as any).transactions as any[] | undefined)?.map((t) => {
      const cin = quote(t.inAssetId);
      const cout = quote(t.outAssetId);
      return {
        ...t,
        inUSDPrice: t.inUSDPrice ?? (cin?.price || undefined),
        inTokenSymbol: t.inTokenSymbol ?? cin?.symbol,
        outUSDPrice: t.outUSDPrice ?? (cout?.price || undefined),
        outTokenSymbol: t.outTokenSymbol ?? cout?.symbol,
      };
    });

    return {
      ...wallet,
      ...(proposals && { proposals }),
      ...(transactions && { transactions }),
      balance: enrichedBalance,
      USDBalance: walletUSDBalance,
      totalBalance: walletUSDBalance,
      percent_change_24h: portfolioPercentChange24h,
    };
  });
}
