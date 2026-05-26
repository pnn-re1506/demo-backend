import { useAuthStore } from "@/stores/useAuthStore";
import type { Attachment, Conversation } from "@/types/chat";
import { useRef, useState } from "react";
import { Button } from "../ui/button";
import { ImagePlus, Send, X, Reply, FileText, Loader2 } from "lucide-react";
import { Input } from "../ui/input";
import EmojiPicker from "./EmojiPicker";
import { useChatStore } from "@/stores/useChatStore";
import { chatService } from "@/services/chatService";
import { toast } from "sonner";

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

interface PendingAttachment {
  file: File;
  previewUrl?: string;
}

const MessageInput = ({ selectedConvo }: { selectedConvo: Conversation }) => {
  const { user } = useAuthStore();
  const { sendDirectMessage, sendGroupMessage, replyingTo, setReplyingTo } = useChatStore();
  const [value, setValue] = useState("");
  const [pending, setPending] = useState<PendingAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!user) return null;

  const attachFile = (file: File) => {
    if (file.size > MAX_FILE_SIZE) {
      toast.error("File too large. Maximum size is 25MB.");
      return;
    }
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    const previewUrl = (isImage || isVideo) ? URL.createObjectURL(file) : undefined;
    setPending({ file, previewUrl });
  };

  const clearAttachment = () => {
    if (pending?.previewUrl) URL.revokeObjectURL(pending.previewUrl);
    setPending(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const sendMessage = async () => {
    if (!value.trim() && !pending) return;
    const currValue = value;
    const currPending = pending;
    const replyTo = replyingTo ? { messageId: replyingTo.messageId } : undefined;
    setValue("");
    setPending(null);
    if (currPending?.previewUrl) URL.revokeObjectURL(currPending.previewUrl);

    let attachment: Attachment | undefined;
    if (currPending) {
      setUploading(true);
      try {
        attachment = await chatService.uploadAttachment(currPending.file);
      } catch {
        toast.error("Failed to upload file. Please try again.");
        setPending(currPending);
        setValue(currValue);
        setUploading(false);
        return;
      } finally {
        setUploading(false);
      }
    }

    try {
      if (selectedConvo.type === "direct") {
        const otherUser = selectedConvo.participants.filter((p) => p._id !== user._id)[0];
        await sendDirectMessage(otherUser._id, currValue, replyTo, undefined, attachment);
      } else {
        await sendGroupMessage(selectedConvo._id, currValue, replyTo, undefined, attachment);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error when sending message. Please try again!");
    }
  };

  const sendLike = async () => {
    const quickReactEmoji = selectedConvo.quickReactEmoji ?? "👍";
    try {
      if (selectedConvo.type === "direct") {
        const otherUser = selectedConvo.participants.filter((p) => p._id !== user._id)[0];
        await sendDirectMessage(otherUser._id, quickReactEmoji);
      } else {
        await sendGroupMessage(selectedConvo._id, quickReactEmoji);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error when sending message. Please try again!");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items);
    const imageItem = items.find((i) => i.type.startsWith("image/"));
    if (imageItem) {
      const file = imageItem.getAsFile();
      if (file) {
        e.preventDefault();
        attachFile(file);
      }
    }
  };

  const hasContent = value.trim().length > 0 || !!pending;
  const quickReactEmoji = selectedConvo.quickReactEmoji ?? "👍";
  const isImage = pending?.file.type.startsWith("image/");
  const isVideo = pending?.file.type.startsWith("video/");

  return (
    <div className="bg-background">
      {/* Reply preview bar */}
      {replyingTo && (
        <div className="flex items-center gap-2 px-3 pt-2 pb-1 border-b border-border/30">
          <Reply className="size-3.5 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-primary truncate">
              Replying to {replyingTo.senderName}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {replyingTo.content || "Message"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-6 shrink-0 hover:bg-muted"
            onClick={() => setReplyingTo(null)}
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      {/* Attachment preview bar */}
      {pending && (
        <div className="flex items-center gap-2 px-3 pt-2 pb-1 border-b border-border/30">
          {(isImage || isVideo) && pending.previewUrl ? (
            <div className="relative shrink-0">
              {isImage ? (
                <img
                  src={pending.previewUrl}
                  alt="preview"
                  className="h-14 w-14 rounded object-cover"
                />
              ) : (
                <video
                  src={pending.previewUrl}
                  className="h-14 w-14 rounded object-cover"
                />
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-1 min-w-0 bg-muted/60 rounded-lg px-3 py-2">
              <FileText className="size-4 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium truncate">{pending.file.name}</p>
                <p className="text-[11px] text-muted-foreground">{formatFileSize(pending.file.size)}</p>
              </div>
            </div>
          )}
          {(isImage || isVideo) && (
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{pending.file.name}</p>
              <p className="text-[11px] text-muted-foreground">{formatFileSize(pending.file.size)}</p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-6 shrink-0 hover:bg-muted ml-auto"
            onClick={clearAttachment}
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      <div className="flex items-center gap-2 p-3 min-h-[56px]">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z,.txt,.csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) attachFile(file);
          }}
        />
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-primary/10 transition-smooth"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          <ImagePlus className="size-4" />
        </Button>

        <div className="flex-1 relative">
          <Input
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Type a message..."
            className="pr-20 h-9 bg-white border-border/50 focus:border-primary/50 transition-smooth resize-none"
            disabled={uploading}
          />
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="size-8 hover:bg-primary/10 transition-smooth"
            >
              <div>
                <EmojiPicker
                  onChange={(emoji: string) => setValue(`${value}${emoji}`)}
                />
              </div>
            </Button>
          </div>
        </div>

        {uploading ? (
          <Button disabled className="bg-gradient-chat opacity-70">
            <Loader2 className="size-4 text-white animate-spin" />
          </Button>
        ) : hasContent ? (
          <Button
            onClick={sendMessage}
            className="bg-gradient-chat hover:shadow-glow transition-smooth hover:scale-105"
          >
            <Send className="size-4 text-white" />
          </Button>
        ) : (
          <Button
            onClick={sendLike}
            variant="ghost"
            size="icon"
            className="text-primary hover:bg-primary/10 transition-smooth hover:scale-105"
          >
            <span className="text-lg leading-none">{quickReactEmoji}</span>
          </Button>
        )}
      </div>
    </div>
  );
};

export default MessageInput;