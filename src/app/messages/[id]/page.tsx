import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { getThread, listConversations } from "@/backend/services/messages";
import { ConversationList, Thread } from "@/frontend/components/messages";
import { loadOr404 } from "../../_lib/page";

export const metadata: Metadata = { title: "Conversation" };

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/messages/${id}`);
  const [thread, conversations] = await Promise.all([loadOr404(id, () => getThread(user, id)), listConversations(user)]);
  return (
    <div className="shell py-4 md:py-7">
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="max-h-[calc(100dvh-13.5rem)] overflow-y-auto max-lg:hidden">
          <ConversationList conversations={conversations} activeId={id} />
        </div>
        <Thread key={id} initial={thread} />
      </div>
    </div>
  );
}
