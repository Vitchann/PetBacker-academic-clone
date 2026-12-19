"use client";

import clsx from "clsx";
import { Camera, ChevronLeft, MessageCircle, SendHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ConversationDto, ThreadEntry } from "@/backend/services/messages";
import { api, useAction } from "@/frontend/lib/api";
import { usePolledData } from "@/frontend/lib/use-polled-data";
import { dayKey, formatDate, formatShort, formatTime } from "@/shared/dates";
import { UpdateDialog } from "./booking-actions";
import { Avatar, Button, EmptyState, LinkButton, Notice, StatusBadge } from "./ui";

export function ConversationList({ conversations: initial, activeId }: { conversations: ConversationDto[]; activeId?: string }) {
  const { data: conversations } = usePolledData(initial, "/conversations");
  if (!conversations.length) {
    return (
      <EmptyState icon={MessageCircle} title="No conversations yet" action={<LinkButton href="/services">Find a service</LinkButton>}>
        A conversation starts when you contact a Backer from a listing, or when a quotation is sent.
      </EmptyState>
    );
  }
  const today = dayKey(new Date());
  return (
    <ul className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      {conversations.map((c) => (
        <li key={c.id} className="border-b border-line last:border-0">
          <Link href={`/messages/${c.id}`} aria-current={c.id === activeId ? "page" : undefined} className={clsx("flex gap-3 p-4 hover:bg-lavender/60", c.id === activeId && "bg-lavender")}>
            <Avatar name={c.otherName} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{c.otherName}</span>
                <span className="shrink-0 text-xs text-muted">{dayKey(c.lastAt) === today ? formatTime(c.lastAt) : formatShort(c.lastAt)}</span>
              </span>
              <span className="block truncate text-sm text-muted">{c.preview ?? "No messages yet"}</span>
              <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <StatusBadge status={c.milestone} className="!text-[11px]" />
                {c.category}, {formatShort(c.startsAt)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** UC-13. New messages arrive by polling while the page is visible. */
export function Thread({ initial }: { initial: { conversation: ConversationDto; entries: ThreadEntry[] } }) {
  const { data: { conversation: c, entries }, refresh } = usePolledData(initial, `/conversations/${initial.conversation.id}/messages`);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const { run, pending, error } = useAction();
  const scroller = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  const draftRevision = useRef(0);
  const id = initial.conversation.id;

  const count = entries.length;
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [count]);

  function send() {
    if (!body.trim() || sending.current) return;
    sending.current = true;
    const sentRevision = draftRevision.current;
    void run(
      () => api("POST", `/conversations/${id}/messages`, { body }),
      () => {
        if (draftRevision.current === sentRevision) setBody("");
        void refresh();
      },
    ).finally(() => { sending.current = false; });
  }

  const isOwner = c.role === "owner";
  return (
    <section aria-label={`Conversation with ${c.otherName}`} className="flex h-[calc(100dvh-15.5rem)] min-h-[420px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card md:h-[calc(100dvh-13.5rem)]">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line p-3 sm:p-4">
        <Link href="/messages" aria-label="Back to all messages" className="-mr-1 grid size-11 place-items-center rounded-full hover:bg-lavender lg:hidden">
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <Avatar name={c.otherName} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg leading-tight">{c.otherName}</h1>
          <p className="truncate text-sm text-muted">
            {c.category}, {formatShort(c.startsAt)} to {formatShort(c.endsAt)}
          </p>
        </div>
        <StatusBadge status={c.milestone} />
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <LinkButton href={c.bookingId ? `/bookings/${c.bookingId}` : isOwner ? `/requests/${c.requestId}` : `/jobs/${c.requestId}`} size="sm" variant="outline">
            {c.bookingId ? "View booking" : isOwner ? "View request" : "View job"}
          </LinkButton>
          {isOwner && c.quotationId && c.requestStatus === "Submitted" && (
            <LinkButton href={`/quotations/${c.quotationId}/book`} size="sm">
              Book it
            </LinkButton>
          )}
          {c.canPostUpdate && c.bookingId && (
            <Button size="sm" onClick={() => setPosting(true)}>
              <Camera className="size-4" aria-hidden />
              Job update
            </Button>
          )}
        </div>
      </header>

      <div ref={scroller} className="flex-1 overflow-y-auto bg-canvas p-4" role="log" aria-live="polite" tabIndex={0} aria-label="Messages">
        {!entries.length && <p className="py-10 text-center text-muted">Say hello and discuss the details of the service.</p>}
        <ol className="space-y-2">
          {entries.map((e, n) => (
            <li key={e.id}>
              {(n === 0 || dayKey(entries[n - 1].at) !== dayKey(e.at)) && <p className="py-3 text-center text-xs font-semibold text-muted">{formatDate(e.at)}</p>}
              <div className={clsx("flex", e.mine ? "justify-end" : "justify-start")}>
                <div
                  className={clsx(
                    "max-w-[82%] rounded-2xl px-4 py-2.5 sm:max-w-[70%]",
                    e.kind === "update" ? "border border-success/30 bg-success-soft" : e.mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md border border-line bg-white",
                  )}
                >
                  {e.kind === "update" && <p className="mb-1 text-sm font-bold text-success">Job update</p>}
                  {e.mediaRef && <img src={e.mediaRef} alt="From the job update" className="mb-2 max-h-72 w-full rounded-xl object-cover" />}
                  <p className="break-words whitespace-pre-wrap">{e.body}</p>
                  <p className={clsx("mt-1 text-right text-[11px]", e.mine && e.kind === "message" ? "text-white/85" : "text-muted")}>{formatTime(e.at)}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <footer className="border-t border-line p-3">
        {error && <Notice tone="error" className="mb-3">{error}</Notice>}
        {c.canSend ? (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <textarea
              aria-label="Message"
              rows={1}
              maxLength={4000}
              value={body}
              onChange={(e) => { draftRevision.current++; setBody(e.target.value); }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={`Message ${c.otherName}`}
              className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none rounded-xl border border-line bg-white px-3.5 py-2.5"
            />
            <Button type="submit" pending={pending} disabled={!body.trim()} aria-label="Send" className="!px-4">
              {!pending && <SendHorizontal className="size-5" aria-hidden />}
            </Button>
          </form>
        ) : (
          <p className="py-2 text-center text-muted">This request was cancelled, so the conversation is closed.</p>
        )}
      </footer>
      {c.bookingId && <UpdateDialog bookingId={c.bookingId} ownerName={c.otherName} open={posting} onClose={() => setPosting(false)} onPosted={refresh} />}
    </section>
  );
}
