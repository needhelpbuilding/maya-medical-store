import type { Metadata } from "next";
import CounterQr from "@/components/site/CounterQr";

export const metadata: Metadata = {
  title: "Counter QR — Maya Medical Store",
  robots: { index: false },
};

export default function QrPage() {
  return <CounterQr />;
}
