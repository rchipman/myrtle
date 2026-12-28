import type { Metadata } from "next";
import { TestamentTestPage } from "@/components/progress/testament-test-page";

export const metadata: Metadata = {
  title: "The New Testament test",
  robots: { index: false },
};

export default function Page() {
  return <TestamentTestPage testament="NT" />;
}
