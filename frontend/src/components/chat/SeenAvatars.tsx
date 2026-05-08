import { cn } from "@/lib/utils";
import { getTooltipLabel } from "@/lib/chatUtils";
import type { Conversation, Participant } from "@/types/chat";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

interface SeenAvatarsProps {
  seenUsers: Participant[];
  conversation: Conversation;
}

const SeenAvatars = ({ seenUsers, conversation }: SeenAvatarsProps) => {
  if (!seenUsers || seenUsers.length === 0) return null;

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex items-center justify-end -space-x-1.5 mt-0.5">
        {seenUsers.slice(0, 5).map((u) => {
          const name = conversation.nicknames?.[u._id] ?? u.displayName;
          const tooltipText = getTooltipLabel(u._id, conversation, u.displayName);
          return (
            <Tooltip key={u._id}>
              <TooltipTrigger asChild>
                <Avatar
                  className={cn(
                    "size-4 border border-background ring-0 cursor-default"
                  )}
                >
                  {u.avatarUrl && <AvatarImage src={u.avatarUrl} alt={name} />}
                  <AvatarFallback className="text-[8px] bg-primary/20 text-primary">
                    {name?.charAt(0)?.toUpperCase() ?? "?"}
                  </AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                {tooltipText}
              </TooltipContent>
            </Tooltip>
          );
        })}
        {seenUsers.length > 5 && (
          <span className="text-[9px] text-muted-foreground ml-1">
            +{seenUsers.length - 5}
          </span>
        )}
      </div>
    </TooltipProvider>
  );
};

export default SeenAvatars;
