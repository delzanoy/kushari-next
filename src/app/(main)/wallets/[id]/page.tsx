import WalletDetailsPage from "./WalletDetailsPage";
import { demoWalletIds } from "@/lib/demo-static";

// Static export (the case-study build) pre-renders one page per demo wallet.
// The regular server build renders wallet pages on request, as before.
export function generateStaticParams() {
  return demoWalletIds();
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WalletDetailsPage id={id} />;
}
