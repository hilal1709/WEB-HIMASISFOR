import { FaqWorkspace } from "@/components/faq-cms/workspace";

export const metadata = { title: "CMS FAQ", robots: { index: false, follow: false } };

export default function AdminFaqPage() {
  return <FaqWorkspace />;
}
