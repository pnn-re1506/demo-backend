import { memo, useState } from "react";
import { cn, formatMessageTime } from "@/lib/utils";
import { getDisplayName, getTooltipLabel } from "@/lib/chatUtils";
import { useAuthStore } from "@/stores/useAuthStore";
import type { Conversation, Message, Participant } from "@/types/chat";
import UserAvatar from "./UserAvatar";
import { Card } from "../ui/card";
import MessageActions from "./MessageActions";
import ReactionBar from "./ReactionBar";
import SeenAvatars from "./SeenAvatars";
import ImageLightbox from "./ImageLightbox";
import { Forward, Pin, FileText, Download, Archive, FileSpreadsheet, FileType2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const FileIcon = ({ mimeType }: { mimeType: string }) => {
  if (mimeType.includes("zip") || mimeType.includes("rar") || mimeType.includes("7z")) {
    return <Archive className="size-5 text-yellow-500" />;
  }
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType.includes("csv")) {
    return <FileSpreadsheet className="size-5 text-green-500" />;
  }
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) {
    return <FileType2 className="size-5 text-orange-500" />;
  }
  return <FileText className="size-5 text-blue-400" />;
};

interface MessageItemProps {
  message: Message;
  index: number;
  messages: Message[];
  selectedConvo: Conversation;
  seenUsers?: Participant[];
  onForward: (messageId: string) => void;
  onScrollToMessage?: (messageId: string) => void;
}

/** Format exact datetime as Month Day, HH:mm (e.g. March 25, 23:45) */
const formatExactTime = (date: Date) => {
  const datePart = date.toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${datePart}, ${time}`;
};

const hasForwardedFrom = (msg: Message) =>
  msg.forwardedFrom && msg.forwardedFrom.originalSenderId;

const hasReplyTo = (msg: Message) =>
  msg.replyTo && msg.replyTo.messageId;

const AttachmentRenderer = ({ message, onLightbox }: { message: Message; onLightbox: (url: string, name: string) => void }) => {
  const { attachment, imgUrl } = message;

  const imageUrl = imgUrl || (attachment?.mimeType?.startsWith("image/") ? attachment.url : null);
  const videoUrl = attachment?.mimeType?.startsWith("video/") ? attachment.url : null;
  const isFile = attachment && !attachment.mimeType.startsWith("image/") && !attachment.mimeType.startsWith("video/");

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt="image"
        className="max-w-[240px] rounded cursor-pointer hover:opacity-90 transition-opacity"
        onClick={() => onLightbox(imageUrl, attachment?.name ?? "image")}
        loading="lazy"
      />
    );
  }

  if (videoUrl) {
    return (
      <video
        src={videoUrl}
        controls
        className="max-w-[280px] max-h-[200px] rounded"
      />
    );
  }

  if (isFile) {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors min-w-[200px] max-w-[260px]"
      >
        <div className="shrink-0">
          <FileIcon mimeType={attachment.mimeType} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate" title={attachment.name}>{attachment.name}</p>
          <p className="text-[11px] text-muted-foreground">{formatFileSize(attachment.size)}</p>
        </div>
        <Download className="size-4 text-muted-foreground shrink-0" />
      </a>
    );
  }

  return null;
};

const MessageItem = memo(({
  message,
  index,
  messages,
  selectedConvo,
  seenUsers = [],
  onForward,
  onScrollToMessage,
}: MessageItemProps) => {
  const currentUserId = useAuthStore.getState().user?._id;
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);

  // In chronological order: prev message is the one before (index - 1)
  const prev = index > 0 ? messages[index - 1] : undefined;

  const curDate = new Date(message.createdAt);
  const prevDate = prev ? new Date(prev.createdAt) : null;

  const isDifferentDay =
    prevDate !== null &&
    (curDate.getFullYear() !== prevDate.getFullYear() ||
      curDate.getMonth() !== prevDate.getMonth() ||
      curDate.getDate() !== prevDate.getDate());

  const isShowTime =
    index === 0 ||
    isDifferentDay ||
    curDate.getTime() - (prevDate?.getTime() || 0) > 900000; // 15 min

  const isGroupBreak = isShowTime || message.senderId !== prev?.senderId || prev?.type === "system";

  const participant = selectedConvo.participants.find(
    (p: Participant) => p._id.toString() === message.senderId.toString()
  );
  const participantName = getDisplayName(message.senderId, selectedConvo, participant?.displayName);

  const isUnsent = !!message.deletedAt;
  const isForwarded = hasForwardedFrom(message);
  const isReply = hasReplyTo(message);

  const hoverTimestamp = (
    <span
      className="self-center text-[13px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-200 delay-150 select-none whitespace-nowrap"
    >
      {formatExactTime(new Date(message.createdAt))}
    </span>
  );

  // Bug 1: Forward label inside bubble — reflects who forwarded
  const forwardLabel = isForwarded && !isUnsent
    ? message.isOwn
      ? "You forwarded a message"
      : `${participantName} forwarded a message`
    : null;

  // Bug 2: "replied to" label — uses "you" when appropriate
  const replyLabel = isReply && !isUnsent
    ? (() => {
      const repliedToId = message.replyTo!.senderId;
      const repliedToName = repliedToId === currentUserId
        ? "you"
        : getDisplayName(repliedToId, selectedConvo, message.replyTo!.senderName || "someone");
      const senderName = message.isOwn
        ? "You"
        : participantName;
      return `${senderName} replied to ${repliedToName}`;
    })()
    : null;

  const isSystemMessage = message.type === "system";
  const isPinned = !isSystemMessage && (selectedConvo.pinnedMessages ?? []).includes(message._id);

  if (isSystemMessage) {
    return (
      <div className="flex justify-center my-0.5 px-4">
        <span className="text-[11px] text-muted-foreground italic">
          {message.isOwn ? "You" : participantName} {message.content}
        </span>
      </div>
    );
  }

  return (
    <>
      {/* Time divider — rendered BEFORE the message in chronological order */}
      {isShowTime && (
        <span className="flex justify-center text-xs text-muted-foreground px-1 py-1">
          {formatMessageTime(new Date(message.createdAt))}
        </span>
      )}

      <div
        id={`msg-${message._id}`}
        className={cn(
          "group flex gap-2 message-bounce mt-1 items-center",
          message.isOwn ? "justify-end" : "justify-start"
        )}
      >
        {/* avatar */}
        {!message.isOwn && (
          <div className="w-8 shrink-0">
            {isGroupBreak && (
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span>
                      <UserAvatar
                        type="chat"
                        name={participantName}
                        avatarUrl={participant?.avatarUrl ?? undefined}
                      />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="text-xs">
                    {getTooltipLabel(message.senderId, selectedConvo, participant?.displayName)}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        )}

        {/* hover time + actions — left side (for own messages) */}
        {message.isOwn && (
          <>
            {hoverTimestamp}
            <MessageActions
              message={message}
              selectedConvo={selectedConvo}
              onForward={() => onForward(message._id)}
            />
          </>
        )}

        {/* message column: labels above → bubble → reactions below */}
        <div
          className={cn(
            "max-w-xs lg:max-w-md flex flex-col",
            message.isOwn ? "items-end" : "items-start"
          )}
        >
          {/* Pinned indicator — above bubble */}
          {isPinned && (
            <div className={`flex items-center gap-1 text-[11px] text-destructive mb-0.5 ${message.isOwn ? "justify-end" : "justify-start"}`}>
              <Pin className="size-3 fill-destructive text-destructive" />
              <span>Pinned</span>
            </div>
          )}

          {/* Forward label — outside bubble */}
          {forwardLabel && (
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground mb-0.5">
              <Forward className="size-3" />
              <span>{forwardLabel}</span>
            </div>
          )}

          {/* Reply label — outside bubble */}
          {replyLabel && (
            <p className="text-[11px] text-muted-foreground mb-0.5">
              {replyLabel}
            </p>
          )}

          {/* Reply quoted block — outside bubble, above it */}
          {isReply && !isUnsent && (
            <button
              onClick={() => onScrollToMessage?.(message.replyTo!.messageId)}
              className="w-full text-left mb-0.5 px-2 py-1 rounded bg-muted/60 border-l-2 border-primary/50 cursor-pointer hover:bg-muted/80 transition-colors"
            >
              <p className="text-[11px] text-muted-foreground truncate">
                {message.replyTo!.content || "Message"}
              </p>
            </button>
          )}

          {/* Message content */}
          {isUnsent ? (
            <Card
              className={cn(
                "p-3",
                message.isOwn
                  ? "chat-bubble-sent border-0"
                  : "chat-bubble-received",
                "opacity-60 italic"
              )}
            >
              <p className="text-sm leading-relaxed text-muted-foreground">
                This message was unsent
              </p>
            </Card>
          ) : (
            <div className={cn("flex flex-col gap-1.5", message.isOwn ? "items-end" : "items-start")}>
              {message.content && (
                <Card
                  className={cn(
                    "p-3",
                    message.isOwn
                      ? "chat-bubble-sent border-0"
                      : "chat-bubble-received"
                  )}
                >
                  <p className="text-sm leading-relaxed break-words">
                    {message.content}
                  </p>
                </Card>
              )}
              
              {(message.imgUrl || message.attachment) && (
                <AttachmentRenderer
                  message={message}
                  onLightbox={(url, name) => setLightbox({ url, name })}
                />
              )}
            </div>
          )}

          {/* Reactions — always right-aligned */}
          {!isUnsent && (
            <ReactionBar
              messageId={message._id}
              reactions={message.reactions ?? []}
            />
          )}

          {/* Seen avatars — only show below own messages */}
          {message.isOwn && <SeenAvatars seenUsers={seenUsers} conversation={selectedConvo} />}
        </div>

        {/* hover actions + time — right side (for received messages) */}
        {!message.isOwn && (
          <>
            <MessageActions
              message={message}
              selectedConvo={selectedConvo}
              onForward={() => onForward(message._id)}
            />
            {hoverTimestamp}
          </>
        )}
      </div>
      {lightbox && (
        <ImageLightbox
          url={lightbox.url}
          name={lightbox.name}
          onClose={() => setLightbox(null)}
        />
      )}
    </>
  );
});

MessageItem.displayName = "MessageItem";

export default MessageItem;
