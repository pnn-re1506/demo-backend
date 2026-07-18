import { useEffect, useState } from "react";
import { X, ExternalLink } from "lucide-react";
import { getDisplayName } from "@/lib/chatUtils";
import { chatService } from "@/services/chatService";
import { useChatStore } from "@/stores/useChatStore";
import type { Conversation, PinnedMessage } from "@/types/chat";
import UserAvatar from "./UserAvatar";

interface ChatInfoSectionProps {
  chat: Conversation;
}

const ChatInfoSection = ({ chat }: ChatInfoSectionProps) => {
  const [pinned, setPinned] = useState<PinnedMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const { unpinMessage, jumpToMessage } = useChatStore();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    chatService
      .getPinnedMessages(chat._id)
      .then((msgs) => {
        if (!cancelled) setPinned(msgs);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [chat._id, chat.pinnedMessages]);

  const handleUnpin = async (messageId: string) => {
    await unpinMessage(chat._id, messageId);
    setPinned((prev) => prev.filter((m) => m._id !== messageId));
  };

  const handleOpenInChat = (messageId: string) => {
    jumpToMessage(chat._id, messageId);
  };

  if (loading) {
    return (
      <div className="py-4 text-center text-xs text-muted-foreground">
        Loading pinned messages...
      </div>
    );
  }

  if (pinned.length === 0) {
    return (
      <div className="py-4 text-center text-xs text-muted-foreground">
        No pinned messages
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {pinned.map((msg) => {
        const name = getDisplayName(msg.senderId, chat, msg.senderName);
        const date = new Date(msg.createdAt).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
        return (
          <div
            key={msg._id}
            className="group flex items-start gap-2.5 rounded-lg p-2 hover:bg-muted/60 transition-colors"
          >
            <div className="shrink-0 mt-0.5">
              <UserAvatar
                type="chat"
                name={name}
                avatarUrl={msg.senderAvatar ?? undefined}
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-medium text-foreground truncate">{name}</span>
                <span className="text-[10px] text-muted-foreground shrink-0">{date}</span>
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {msg.content || (msg.imgUrl ? "📷 Image" : "Empty message")}
              </p>
            </div>
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <button
                onClick={() => handleOpenInChat(msg._id)}
                className="p-1 rounded hover:bg-muted transition-colors"
                aria-label="Open in chat"
                title="Open in chat"
              >
                <ExternalLink size={13} className="text-muted-foreground" />
              </button>
              <button
                onClick={() => handleUnpin(msg._id)}
                className="p-1 rounded hover:bg-muted transition-colors"
                aria-label="Unpin message"
                title="Unpin"
              >
                <X size={13} className="text-muted-foreground" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ChatInfoSection;
