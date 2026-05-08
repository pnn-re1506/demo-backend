import { useAuthStore } from "@/stores/useAuthStore";
import type { Conversation } from "@/types/chat";
import { useState } from "react";
import { Button } from "../ui/button";
import { ImagePlus, Send, X, Reply } from "lucide-react";
import { Input } from "../ui/input";
import EmojiPicker from "./EmojiPicker";
import { useChatStore } from "@/stores/useChatStore";
import { toast } from "sonner";

const MessageInput = ({ selectedConvo }: { selectedConvo: Conversation }) => {
  const { user } = useAuthStore();
  const { sendDirectMessage, sendGroupMessage, replyingTo, setReplyingTo } = useChatStore();
  const [value, setValue] = useState("");

  if (!user) return;

  const sendMessage = async () => {
    if (!value.trim()) return;
    const currValue = value;
    const replyTo = replyingTo ? { messageId: replyingTo.messageId } : undefined;
    setValue("");

    try {
      if (selectedConvo.type === "direct") {
        const participants = selectedConvo.participants;
        const otherUser = participants.filter((p) => p._id !== user._id)[0];
        await sendDirectMessage(otherUser._id, currValue, undefined, replyTo);
      } else {
        await sendGroupMessage(selectedConvo._id, currValue, undefined, replyTo);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error when sending message. Please try again!");
    }
  };

  const hasText = value.trim().length > 0;
  const quickReactEmoji = selectedConvo.quickReactEmoji ?? "👍";

  const sendLike = async () => {
    try {
      if (selectedConvo.type === "direct") {
        const participants = selectedConvo.participants;
        const otherUser = participants.filter((p) => p._id !== user._id)[0];
        await sendDirectMessage(otherUser._id, quickReactEmoji);
      } else {
        await sendGroupMessage(selectedConvo._id, quickReactEmoji);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error when sending message. Please try again!");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  };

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

      <div className="flex items-center gap-2 p-3 min-h-[56px]">
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-primary/10 transition-smooth"
        >
          <ImagePlus className="size-4" />
        </Button>

        <div className="flex-1 relative">
          <Input
            onKeyPress={handleKeyPress}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Type a message..."
            className="pr-20 h-9 bg-white border-border/50 focus:border-primary/50 transition-smooth resize-none"
          ></Input>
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

        {hasText ? (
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