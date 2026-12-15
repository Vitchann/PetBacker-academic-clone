import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { requirePageUser } from "@/backend/auth";
import { listConversations } from "@/backend/services/messages";
import { ConversationList } from "@/frontend/components/messages";
import { EmptyState, PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const conversations = await listConversations(await requirePageUser("/messages"));
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title="Messages" />
      <div className={conversations.length ? "grid items-start gap-6 lg:grid-cols-[360px_1fr]" : ""}>
        <ConversationList conversations={conversations} />
        {conversations.length > 0 && (
          <div className="max-lg:hidden">
            <EmptyState icon={MessageCircle} title="Choose a conversation" />
          </div>
        )}
      </div>
    </div>
  );
}
